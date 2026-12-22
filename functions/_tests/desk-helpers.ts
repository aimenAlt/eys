/**
 * Test doubles for the Quote Desk: a fake Jobber that answers the desk's
 * introspection from a trimmed copy of Jobber's real schema
 * (fixtures/jobber-quote-schema.json) and its queries and mutations from
 * in-memory quotes, plus a fake Quo.
 */
import { readFileSync } from 'node:fs';
import type { Env, PagesContext, PagesFunction } from '../_lib/types.ts';
import { JOBBER_GRAPHQL_URL, saveConnection, type FieldInfo, type JobberDeps } from '../_lib/jobber.ts';
import { ensureSchema } from '../_lib/db.ts';
import { ensureDeskSchema } from '../_lib/desk-db.ts';
import { issueSession, DESK_COOKIE } from '../_lib/desk-auth.ts';
import { ADMIN_KEY, Clock, createTestD1, testEnv, type TestD1 } from './helpers.ts';

export const BASE = 'https://www.eyshandyman.com';
export const PINS = 'Essa:4826,Aimen:7391';

interface Fixture {
  queryFields: FieldInfo[];
  mutationFields: FieldInfo[];
  types: { name: string }[];
}

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/jobber-quote-schema.json', import.meta.url), 'utf8'),
) as Fixture;

export interface FakeQuote {
  id: string;
  quoteNumber: string;
  title: string | null;
  quoteStatus: string;
  createdAt: string;
  clientHubUri: string | null;
  clientHubViewedAt?: string | null;
  jobberWebUri: string;
  amounts: { subtotal: number; total: number; taxAmount: number; discountAmount: number; depositAmount: number };
  client: {
    id: string;
    firstName: string;
    lastName: string;
    name: string;
    phones: { number: string; primary: boolean; smsAllowed: boolean; smsStopped?: boolean }[];
    emails?: { address: string; primary?: boolean }[];
    billingAddress?: { city: string };
  };
  message?: string | null;
  lineItems: { nodes: Record<string, unknown>[] };
  notes: { nodes: Record<string, unknown>[] };
  request: { id: string } | null;
  lastTransitioned?: { approvedAt: string | null };
}

export class FakeDeskJobber {
  quotesScope = true;
  /** Mutation names the token can see. */
  visibleMutations = new Set(['quotesMarkAwaitingResponse', 'quoteCreateNote', 'quoteEdit', 'quoteEditLineItems', 'quoteArchive', 'requestCreate', 'clientCreate', 'propertyCreate', 'clientEdit', 'requestArchive', 'requestCreateNote']);
  quotes = new Map<string, FakeQuote>();
  requests = new Map<string, Record<string, unknown>>();
  /** Requests a client has in Jobber besides the ones quotes link to (client id -> request ids). */
  clientRequests = new Map<string, string[]>();
  /** When false, the one-call quote bundle is refused (as Jobber does over its query cost budget). */
  bundleAllowed = true;
  operations: string[] = [];
  mutationCalls: { name: string; variables: Record<string, unknown> }[] = [];
  notesAdded: { quoteId: string; message: string; pinned: boolean }[] = [];
  /** When false, quotesMarkAwaitingResponse is accepted but the quote stays a draft. */
  statusMoveSticks = true;
  /** Runs right after a status-moving mutation lands (e.g. to deliver Jobber's webhook mid-archive). */
  onStatusMoved: ((quoteId: string) => Promise<void>) | null = null;
  /** When set, quoteCreateNote from the routine's note route answers with this user error. */
  rejectNoteMessage: string | null = null;
  /** When true, quotesMarkAwaitingResponse succeeds but the status only flips on the next poll. */
  delayStatusFlip = false;
  pendingFlips: string[] = [];
  /** Current client names by client id (clientEdit changes them; requests read them back). */
  clientNames = new Map<string, { name: string; firstName: string; lastName: string }>();

  addQuote(overrides: Partial<FakeQuote> & { id: string }): FakeQuote {
    const n = this.quotes.size + 1;
    const quote: FakeQuote = {
      quoteNumber: String(300 + n),
      title: 'TV Mounting',
      quoteStatus: 'draft',
      // Two days ago, never a typed date: the desk folds drafts older than 30
      // days, so a fixed one passes for a month and then blocks every deploy.
      createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
      clientHubUri: `https://hub.getjobber.com/client_hubs/hub-${n}/quotes/${n}`,
      jobberWebUri: `https://secure.getjobber.com/quotes/${n}`,
      amounts: { subtotal: 400, total: 412, taxAmount: 0, discountAmount: 0, depositAmount: 0 },
      client: {
        id: `client-${n}`,
        firstName: 'jennifer',
        lastName: 'Lopez',
        name: 'Jennifer Lopez',
        phones: [{ number: '(281) 555-0142', primary: true, smsAllowed: true }],
        billingAddress: { city: 'Katy' },
      },
      lineItems: {
        nodes: [
          { id: `line-${n}-1`, name: 'TV mounting', description: 'Mount a 65 inch TV on drywall', quantity: 1, unitPrice: 400, totalPrice: 400, textOnly: false, optional: false, sortOrder: 1 },
          { id: `line-${n}-2`, name: 'Card Fee', description: '3%', quantity: 1, unitPrice: 12, totalPrice: 12, textOnly: false, optional: false, sortOrder: 2 },
        ],
      },
      notes: { nodes: [{ __typename: 'QuoteNote', id: 'note-1', message: 'Margin note: 2 hrs labor', createdAt: '2026-11-10T15:00:00Z' }] },
      request: { id: `request-${n}` },
      ...overrides,
    };
    this.quotes.set(quote.id, quote);
    return quote;
  }

  /** requestCreateNote answers with this user error. */
  rejectRequestNote: string | null = null;
  /** requestArchive answers with this user error. */
  rejectRequestArchive: string | null = null;
  /** When false, files attached by URL to a request note are not downloaded yet (see landFiles). */
  filesLand = true;
  pendingFiles = new Map<string, Record<string, unknown>[]>();

  /** Jobber finishes downloading the attached files: every pending note now holds its files. */
  landFiles(): void {
    for (const r of this.requests.values()) {
      for (const n of ((r.notes as { nodes?: Record<string, unknown>[] } | undefined)?.nodes ?? [])) {
        const pending = this.pendingFiles.get(String(n.id));
        if (pending) (n.fileAttachments as { nodes: unknown[] }).nodes = pending;
      }
    }
    this.pendingFiles.clear();
  }

  /** When set, quoteEdit answers with this user error. */
  rejectDeposit: string | null = null;

  /** When set, clientEdit answers with this user error. */
  rejectClientEdit: string | null = null;

  private withClientName(r: Record<string, unknown>): Record<string, unknown> {
    const client = r.client as { id: string } | null | undefined;
    return client ? { ...r, client: { ...client, ...(this.clientNames.get(client.id) ?? {}) } } : r;
  }

  private hidden(): Response {
    return Response.json({ data: null, errors: [{ message: 'The field quotes on an object of type Query was hidden due to permissions' }] });
  }

  fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    // A customer's photo on Quo's file host (request photos check the link before attaching it).
    if (url.startsWith('https://share.quo.com/')) return new Response('', { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
    if (url !== JOBBER_GRAPHQL_URL) throw new Error(`unexpected fetch ${url}`);
    const body = JSON.parse(String(init?.body ?? '{}')) as { query: string; variables: Record<string, unknown> };
    const operation = /^(?:query|mutation)\s+(\w+)/.exec(body.query.trim())?.[1] ?? 'anonymous';
    this.operations.push(operation);
    const v = body.variables ?? {};
    switch (operation) {
      case 'EysDeskSchemaRoots':
        return Response.json({
          data: {
            __schema: {
              queryType: {
                fields: fixture.queryFields.filter((f) => this.quotesScope || !/^quotes?$/.test(f.name)),
              },
              mutationType: { fields: fixture.mutationFields.filter((f) => this.visibleMutations.has(f.name)) },
            },
          },
        });
      case 'EysSchemaTypes': {
        const data: Record<string, unknown> = {};
        for (const m of body.query.matchAll(/(t\d+): __type\(name: "(\w+)"\)/g)) {
          data[m[1]] = fixture.types.find((t) => t.name === m[2]) ?? null;
        }
        return Response.json({ data });
      }
      case 'EysDeskDrafts': {
        if (!this.quotesScope) return this.hidden();
        const filtered = /status: draft/.test(body.query);
        const nodes = [...this.quotes.values()].filter((q) => !filtered || q.quoteStatus === 'draft');
        return Response.json({ data: { quotes: { nodes, pageInfo: { hasNextPage: false, endCursor: null } } } });
      }
      case 'EysDeskQuote':
        if (!this.quotesScope) return this.hidden();
        return Response.json({ data: { quote: this.quotes.get(String(v.id)) ?? null } });
      case 'EysDeskQuoteBundle': {
        if (!this.quotesScope) return this.hidden();
        if (!this.bundleAllowed) return Response.json({ data: null, errors: [{ message: 'Query cost exceeds the maximum allowed' }] });
        const q = this.quotes.get(String(v.id));
        if (!q) return Response.json({ data: { quote: null } });
        const clientQuotes = [...this.quotes.values()]
          .filter((other) => other.client.id === q.client.id)
          .map((other) => ({ id: other.id, title: other.title, quoteStatus: other.quoteStatus, amounts: { total: other.amounts.total } }));
        const requestIds = [...(this.clientRequests.get(q.client.id) ?? []), ...(q.request ? [q.request.id] : [])];
        return Response.json({
          data: {
            quote: {
              ...q,
              request: q.request ? (this.requests.get(q.request.id) ?? { id: q.request.id }) : null,
              client: {
                ...q.client,
                quotes: { nodes: clientQuotes },
                requests: { nodes: requestIds.map((id) => ({ id, createdAt: (this.requests.get(id)?.createdAt as string | undefined) ?? null })) },
                jobs: { nodes: [] },
              },
            },
          },
        });
      }
      case 'EysCustomerQuote':
        if (!this.quotesScope) return this.hidden();
        return Response.json({ data: { quote: this.quotes.get(String(v.id)) ?? null } });
      case 'EysDeskRequest':
        return Response.json({ data: { request: this.requests.get(String(v.id)) ?? null } });
      case 'EysDeskHistory':
        if (/jobs/.test(body.query)) {
          return Response.json({ data: null, errors: [{ message: 'The field jobs on an object of type Client was hidden due to permissions' }] });
        }
        return Response.json({
          data: {
            client: {
              quotes: { nodes: [...this.quotes.values()].filter((q) => q.client.id === v.id).map((q) => ({ id: q.id, title: q.title, quoteStatus: q.quoteStatus, amounts: { total: q.amounts.total } })) },
              requests: { nodes: [] },
            },
          },
        });
      case 'EysDeskStatuses': {
        if (!this.quotesScope) return this.hidden();
        for (const id of this.pendingFlips.splice(0)) {
          const q = this.quotes.get(id);
          if (q) q.quoteStatus = 'awaiting_response';
        }
        const data: Record<string, unknown> = {};
        for (const m of body.query.matchAll(/(q\d+): quote\(id: \$(id\d+)\)/g)) {
          data[m[1]] = this.quotes.get(String(v[m[2]])) ?? null;
        }
        return Response.json({ data });
      }
      case 'EysDeskMarkAwaiting': {
        this.mutationCalls.push({ name: 'quotesMarkAwaitingResponse', variables: v });
        const ids = (Object.values(v)[0] as string[]) ?? [];
        for (const id of ids) {
          if (!this.statusMoveSticks) continue;
          if (this.delayStatusFlip) this.pendingFlips.push(id);
          else {
            const q = this.quotes.get(id);
            if (q) q.quoteStatus = 'awaiting_response';
          }
        }
        for (const id of ids) await this.onStatusMoved?.(id);
        return Response.json({ data: { quotesMarkAwaitingResponse: { userErrors: [] } } });
      }
      case 'EysDeskLines': {
        const q = this.quotes.get(String(v.id));
        return Response.json({ data: { quote: q ? { quoteStatus: q.quoteStatus, lineItems: q.lineItems } : null } });
      }
      case 'EysDeskEditLines': {
        this.mutationCalls.push({ name: 'quoteEditLineItems', variables: v });
        const q = this.quotes.get(String(v.quote));
        for (const edit of (v.lines as Record<string, unknown>[]) ?? []) {
          const line = q?.lineItems.nodes.find((l) => l.id === edit.lineItemId);
          if (!line) return Response.json({ data: { quoteEditLineItems: { userErrors: [{ message: 'Line item not found' }] } } });
          Object.assign(line, edit);
        }
        return Response.json({ data: { quoteEditLineItems: { userErrors: [] } } });
      }
      case 'EysDeskArchive': {
        this.mutationCalls.push({ name: 'quoteArchive', variables: v });
        const q = this.quotes.get(String(v.id));
        // Live Jobber, 2026-11-19: a draft can't be archived.
        if (q?.quoteStatus === 'draft') return Response.json({ data: { quoteArchive: { userErrors: [{ message: 'This quote cannot be archived' }] } } });
        if (q) q.quoteStatus = 'archived';
        return Response.json({ data: { quoteArchive: { userErrors: [] } } });
      }
      case 'EysDeskEditDeposit': {
        this.mutationCalls.push({ name: 'quoteEdit', variables: v });
        if (this.rejectDeposit) return Response.json({ data: { quoteEdit: { userErrors: [{ message: this.rejectDeposit }] } } });
        const q = this.quotes.get(String(v.quote));
        const deposit = ((v.attributes ?? {}) as { deposit?: { rate: number; type: string } }).deposit;
        if (q && deposit) q.amounts.depositAmount = deposit.type === 'Percent' ? Math.round(q.amounts.total * deposit.rate) / 100 : deposit.rate;
        return Response.json({ data: { quoteEdit: { userErrors: [] } } });
      }
      case 'EysDeskAddNote': {
        this.mutationCalls.push({ name: 'quoteCreateNote', variables: v });
        const input = (v.input ?? {}) as { message?: string; pinned?: boolean };
        this.notesAdded.push({ quoteId: String(v.id), message: String(input.message ?? ''), pinned: input.pinned === true });
        return Response.json({ data: { quoteCreateNote: { userErrors: [] } } });
      }
      case 'EysRoutineQuoteNote': {
        this.mutationCalls.push({ name: 'quoteCreateNote', variables: v });
        if (this.rejectNoteMessage) {
          return Response.json({ data: { quoteCreateNote: { quoteNote: null, userErrors: [{ message: this.rejectNoteMessage }] } } });
        }
        const input = (v.input ?? {}) as { message?: string };
        const q = this.quotes.get(String(v.id));
        const note = { __typename: 'QuoteNote', id: `note-r${this.mutationCalls.length}`, message: String(input.message ?? ''), createdAt: '2026-11-12T20:00:00Z', pinned: false };
        if (q) q.notes.nodes.unshift(note);
        return Response.json({ data: { quoteCreateNote: { quoteNote: { id: note.id }, userErrors: [] } } });
      }
      case 'EysClientNameRequest': {
        const r = this.requests.get(String(v.id));
        return Response.json({ data: { request: r ? this.withClientName(r) : null } });
      }
      case 'EysClientNameSweep': {
        const nodes = [...this.requests.values()].filter((r) => 'contactName' in r).map((r) => this.withClientName(r));
        return Response.json({ data: { requests: { nodes } } });
      }
      case 'EysClientRename': {
        this.mutationCalls.push({ name: 'clientEdit', variables: v });
        if (this.rejectClientEdit) return Response.json({ data: { clientEdit: { userErrors: [{ message: this.rejectClientEdit }] } } });
        const input = (v.input ?? {}) as { firstName?: string; lastName?: string };
        const first = input.firstName ?? '';
        const last = input.lastName ?? '';
        this.clientNames.set(String(v.clientId), { firstName: first, lastName: last, name: `${first} ${last}`.trim() });
        return Response.json({ data: { clientEdit: { userErrors: [] } } });
      }
      case 'EysDedupeSweep': {
        const nodes = [...this.requests.values()].filter((r) => 'requestStatus' in r);
        return Response.json({ data: { requests: { nodes } } });
      }
      case 'EysDedupeRead':
        return Response.json({ data: { request: this.requests.get(String(v.id)) ?? null } });
      case 'EysDedupeAddNote': {
        this.mutationCalls.push({ name: 'requestCreateNote', variables: v });
        if (this.rejectRequestNote) return Response.json({ data: { requestCreateNote: { requestNote: null, userErrors: [{ message: this.rejectRequestNote }] } } });
        const r = this.requests.get(String(v.id)) as { notes: { nodes: Record<string, unknown>[] } } | undefined;
        if (!r) return Response.json({ data: { requestCreateNote: { requestNote: null, userErrors: [{ message: 'Request not found' }] } } });
        const input = (v.input ?? {}) as { message?: string; attachments?: { url: string }[] };
        const files = (input.attachments ?? []).map((a, i) => ({ id: `file-${this.mutationCalls.length}-${i}`, url: a.url, fileName: `photo-${i}.jpg`, contentType: 'image/jpeg' }));
        const note = { __typename: 'RequestNote', id: `rnote-${this.mutationCalls.length}`, message: String(input.message ?? ''), createdAt: '2026-11-20T17:00:00Z', fileAttachments: { nodes: this.filesLand ? files : [] } };
        if (!this.filesLand) this.pendingFiles.set(note.id, files);
        r.notes.nodes.push(note);
        return Response.json({ data: { requestCreateNote: { requestNote: { id: note.id }, userErrors: [] } } });
      }
      case 'EysInfoAskSweep': {
        const nodes = [...this.requests.values()].filter((r) => 'requestStatus' in r).map((r) => this.withClientName(r));
        return Response.json({ data: { requests: { nodes } } });
      }
      case 'EysInfoAskRequest':
      case 'EysInfoAskPreview': {
        const r = this.requests.get(String(v.id));
        return Response.json({ data: { request: r ? this.withClientName(r) : null } });
      }
      case 'EysPhotoNotes': {
        const r = this.requests.get(String(v.id)) as { id: string; notes?: { nodes: Record<string, unknown>[] } } | undefined;
        if (!r) return Response.json({ data: { request: null } });
        const nodes = (r.notes?.nodes ?? []).map((n) => ({
          __typename: 'RequestNote',
          id: n.id,
          message: n.message,
          fileAttachments: { nodes: ((n.fileAttachments as { nodes?: { id: string }[] } | undefined)?.nodes ?? []).map((f) => ({ id: f.id, status: 'READY' })) },
        }));
        const all = nodes.flatMap((n) => n.fileAttachments.nodes);
        return Response.json({ data: { request: { id: r.id, notes: { nodes }, noteAttachments: { nodes: all.map((f) => ({ id: f.id })) } } } });
      }
      case 'EysAddRequestPhotos': {
        this.mutationCalls.push({ name: 'requestCreateNote', variables: v });
        const r = this.requests.get(String(v.id)) as { notes: { nodes: Record<string, unknown>[] } } | undefined;
        if (!r) return Response.json({ data: { requestCreateNote: { requestNote: null, userErrors: [{ message: 'Request not found' }] } } });
        const input = (v.input ?? {}) as { message?: string; attachments?: { url: string }[] };
        const files = (input.attachments ?? []).map((a, i) => ({ id: `pfile-${this.mutationCalls.length}-${i}`, url: a.url, status: 'READY' }));
        const note = { __typename: 'RequestNote', id: `pnote-${this.mutationCalls.length}`, message: String(input.message ?? ''), createdAt: '2026-11-20T17:00:00Z', fileAttachments: { nodes: files } };
        r.notes.nodes.push(note);
        return Response.json({ data: { requestCreateNote: { requestNote: { id: note.id, fileAttachments: { nodes: files } }, userErrors: [] } } });
      }
      case 'EysDedupeArchive': {
        this.mutationCalls.push({ name: 'requestArchive', variables: v });
        if (this.rejectRequestArchive) return Response.json({ data: { requestArchive: { userErrors: [{ message: this.rejectRequestArchive }] } } });
        const r = this.requests.get(String(v.id));
        if (r) r.requestStatus = 'archived';
        return Response.json({ data: { requestArchive: { userErrors: [] } } });
      }
      default:
        return Response.json({ errors: [{ message: `unknown operation ${operation}` }] });
    }
  };
}

export interface DeskHarness {
  db: TestD1;
  jobber: FakeDeskJobber;
  clock: Clock;
  env: Env;
  fetchCalls: string[];
  deps(): JobberDeps;
  cookie(name?: string): Promise<string>;
  call(fn: PagesFunction<Env>, path: string, init?: RequestInit & { cookie?: string; ip?: string; params?: Record<string, string | string[]> }): Promise<Response>;
}

/** A connected desk: fresh Jobber tokens in D1, DESK_PINS set, global fetch pointed at the fakes. */
export async function deskHarness(envOverrides: Partial<Env> = {}, accessToken = 'access-1'): Promise<DeskHarness> {
  const db = createTestD1();
  const jobber = new FakeDeskJobber();
  const clock = new Clock(Date.UTC(2026, 10, 11, 18, 0, 0));
  const env = testEnv(db, { DESK_PINS: PINS, ...envOverrides });
  await ensureSchema(db);
  await ensureDeskSchema(db);
  const h: DeskHarness = {
    db,
    jobber,
    clock,
    env,
    fetchCalls: [],
    deps() {
      return { env, db, adminKey: ADMIN_KEY, fetch: jobber.fetch, now: clock.now, sleep: async () => {} };
    },
    async cookie(name = 'Essa') {
      const pin = name === 'Essa' ? '4826' : '7391';
      return `${DESK_COOKIE}=${await issueSession(env, { name, pin }, Date.now())}`;
    },
    async call(fn, path, init = {}) {
      const headers = new Headers(init.headers);
      headers.set('CF-Connecting-IP', init.ip ?? '203.0.113.20');
      if (init.cookie) headers.set('Cookie', init.cookie);
      if (init.method === 'POST' && !headers.has('Origin')) headers.set('Origin', BASE);
      const request = new Request(`${BASE}${path}`, { ...init, headers });
      const context: PagesContext<Env> = {
        request,
        env,
        params: init.params ?? {},
        data: {},
        waitUntil: () => {},
        next: async () => new Response('next', { status: 404 }),
      };
      return fn(context);
    },
  };
  await saveConnection(h.deps(), { access: accessToken, refresh: 'refresh-1', expiresAt: Date.now() + 3_600_000 }, {
    id: 'account-1',
    name: 'Elevate Your Space Handyman',
  });
  return h;
}

/**
 * Routes build their Jobber deps on the global fetch; point it at the fakes
 * for the length of `fn`.
 */
export async function withFetch<T>(handler: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>, fn: () => Promise<T>): Promise<T> {
  const original = globalThis.fetch;
  globalThis.fetch = handler as typeof fetch;
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

export function jwt(payload: Record<string, unknown>): string {
  const b64 = (s: string) => Buffer.from(s).toString('base64url');
  return `${b64('{"alg":"none"}')}.${b64(JSON.stringify(payload))}.sig`;
}

/**
 * A fake Quo for the Ready-for-Mark task: POST /tasks, and GET /conversations
 * (the customer's conversation, found by scanning the inbox's conversations).
 */
export class FakeQuoTasks {
  tasks: { title: string; description: string; conversationId?: string; phoneNumberId?: string }[] = [];
  /** 'ok' or an HTTP status to refuse /tasks with (a 5xx or 4xx). */
  taskStatus: 'ok' | number = 'ok';
  conversations: { id: string; participants: string[] }[] = [];
  conversationsOk = true;
  calls: string[] = [];
  fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    if (url.origin !== 'https://api.quo.com') throw new Error(`unexpected fetch ${url}`);
    const headers = new Headers(init?.headers);
    if (headers.get('Authorization') !== 'quo-test-key') throw new Error('bare key expected');
    if (headers.get('Quo-Api-Version') !== '2026-03-30') throw new Error('Quo-Api-Version expected');
    this.calls.push(`${init?.method ?? 'GET'} ${url.pathname}${url.search}`);
    if (url.pathname === '/tasks' && init?.method === 'POST') {
      this.tasks.push(JSON.parse(String(init.body)));
      if (this.taskStatus !== 'ok') return Response.json({ title: 'Nope', message: 'refused' }, { status: this.taskStatus });
      return Response.json({ data: { taskId: `TK${this.tasks.length}`, revision: 1 } }, { status: 201 });
    }
    if (url.pathname === '/conversations') {
      if (!this.conversationsOk) return Response.json({ title: 'Internal' }, { status: 500 });
      return Response.json({ data: this.conversations, nextCursor: null });
    }
    return Response.json({ title: 'Not found' }, { status: 404 });
  };
}
