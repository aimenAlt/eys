#!/usr/bin/env node
/**
 * GSC indexing-request tracking log.
 *
 * Keeps docs/gsc-indexing-log.json in sync with the site's actual live pages
 * (read from dist/sitemap-0.xml, i.e. the last build) and tracks which URLs
 * have already been submitted to Google Search Console's "Request Indexing"
 * tool, so the daily indexing-request automation (see
 * docs/gsc-indexing-automation.md) always knows what's left to do without
 * needing to be re-briefed each run.
 *
 * Policy: the daily automation works through the full backlog of known
 * pages (priority: service-areas > services > pricing/reviews > our-work >
 * everything else) before it starts requesting indexing for newly
 * discovered pages. `sync` still records new URLs immediately (so nothing
 * is lost) — it just marks them pending like everything else; `next` won't
 * surface them ahead of older pending pages unless the backlog is clear.
 *
 * Content-change re-requeue: `sync` also hashes the words, links and pictures
 * in <main id="main-content"> of each already-requested page's built HTML
 * (dist/<path>index.html; script names and shared blocks do not count)
 * and compares it to the hash captured when that page was last marked
 * requested. If the content has genuinely changed AND it's been at least
 * COOLDOWN_DAYS since the last request, the page is requeued to 'pending'
 * so it gets re-submitted. If it's changed but still within the cooldown
 * window, it's left alone and reported as "cooling down" — it'll get
 * picked up on a later sync once the cooldown clears. Hashing is scoped to
 * <main> specifically so that shared header/footer/nav template edits don't
 * falsely mark every page on the site as "changed."
 *
 * Cooldown rule: a page is never surfaced by `next` (or auto-requeued) if
 * it was last requested less than COOLDOWN_DAYS ago, regardless of content
 * changes.
 *
 * Usage:
 *   node scripts/gsc-indexing-log.mjs sync          # add new sitemap URLs as pending; requeue changed pages past cooldown
 *   node scripts/gsc-indexing-log.mjs next [N]      # next N pending URLs in priority order (default 10)
 *   node scripts/gsc-indexing-log.mjs mark <url>    # mark a URL as requested (updates timestamps/count/content baseline)
 *   node scripts/gsc-indexing-log.mjs status        # summary counts
 */
import { readFile, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { HASH_VERSION, contentKey, extractMain, shortHash } from './lib/page-content.mjs';

const ROOT = join(import.meta.dirname, '..');
const LOG_PATH = join(ROOT, 'docs/gsc-indexing-log.json');
const SITEMAP_PATH = join(ROOT, 'dist/sitemap-0.xml');
const COOLDOWN_DAYS = 7;
const LIVE_MANIFEST = 'https://www.eyshandyman.com/indexnow-manifest.json';

function priorityTier(pathname) {
  if (pathname.startsWith('/service-areas/')) return 1;
  /*
   * /services/outdoor-carpentry/ is deliberately NOT special-cased down to tier 5.
   * It was, briefly, on the reasoning that the service has revenue but no search
   * demand. That reasoning was wrong, and the mistake is worth recording because
   * it is easy to repeat: Search Console cannot show demand for a page that does
   * not exist. It only reports queries the site already surfaced for, and EYS had
   * never had an outdoor page, so a zero there meant INVISIBLE, not ABSENT.
   *
   * The contrast is a page like a new-home-finishing landing: its near-zero
   * numbers were measured against community and service pages that DO exist and
   * DO cover move-in and punch-list intent, so that zero is a real reading. Same
   * number, opposite meaning. Do not demote a page on GSC silence unless
   * something comparable was already competing for the query.
   *
   * Outdoor is 38% of won revenue at a 31% win rate, so it takes the default
   * tier 2 from the /services/ line below.
   */
  if (pathname.startsWith('/services/')) return 2;
  if (pathname.startsWith('/guides/')) return 2;
  if (pathname === '/pricing/' || pathname === '/reviews/') return 3;
  if (pathname.startsWith('/our-work/') || pathname.startsWith('/projects/')) return 4;
  return 5;
}

async function loadSitemapPaths() {
  await access(SITEMAP_PATH);
  const xml = await readFile(SITEMAP_PATH, 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1].trim()).pathname);
}

async function loadLog() {
  try {
    return JSON.parse(await readFile(LOG_PATH, 'utf8'));
  } catch {
    return { note: 'Tracks GSC "Request Indexing" submissions for eyshandyman.com. See docs/gsc-indexing-automation.md.', pages: [] };
  }
}

async function saveLog(log) {
  log.updated_at = new Date().toISOString();
  await writeFile(LOG_PATH, JSON.stringify(log, null, 2) + '\n');
}

/** Hash of a built page's own content (contentKey), so shared header, footer and
 * nav edits, script names and shared blocks don't count as a content change for
 * every page. `legacy` is the raw <main> hash used before HASH_VERSION 2. Returns
 * null if the file doesn't exist (page removed) or has no <main> tag. */
async function hashPageContent(pathname) {
  const filePath = join(ROOT, 'dist', pathname, 'index.html');
  let html;
  try {
    html = await readFile(filePath, 'utf8');
  } catch {
    return null;
  }
  const main = extractMain(html);
  return main === null ? null : { hash: shortHash(contentKey(html)), legacy: shortHash(main) };
}

function daysSince(dateStr) {
  if (!dateStr) return Infinity;
  const then = new Date(dateStr + 'T00:00:00Z').getTime();
  const now = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z').getTime();
  return Math.floor((now - then) / 86400000);
}

function cooldownOk(entry) {
  return entry.last_requested_at == null || daysSince(entry.last_requested_at) >= COOLDOWN_DAYS;
}

/**
 * path -> the day the live page's own content last changed (scripts/indexnow.mjs keeps these).
 * Only for baselines taken by an older hash rule, which cannot be compared with this build.
 * null when the manifest is unreachable or older than the current rule.
 */
async function livePageDates() {
  try {
    const local = process.env.INDEXNOW_PREVIOUS_MANIFEST; // tests and dry runs only
    const manifest = local
      ? JSON.parse(await readFile(local, 'utf8'))
      : await (await fetch(LIVE_MANIFEST, { signal: AbortSignal.timeout(10_000) })).json();
    if (manifest.hashVersion !== HASH_VERSION) return null;
    return new Map(Object.entries(manifest.urls).map(([url, page]) => [new URL(url).pathname, page.lastmod.slice(0, 10)]));
  } catch {
    return null;
  }
}

async function cmdSync() {
  const paths = await loadSitemapPaths();
  const log = await loadLog();
  const known = new Set(log.pages.map((p) => p.path));
  const newOnes = paths.filter((p) => !known.has(p));
  for (const p of newOnes) {
    log.pages.push({
      path: p,
      status: 'pending',
      priority_tier: priorityTier(p),
      first_seen_at: new Date().toISOString().slice(0, 10),
      first_requested_at: null,
      last_requested_at: null,
      times_requested: 0,
      content_hash: null,
    });
  }

  /*
   * Retire anything that has left the sitemap. Without this, a page that is
   * unpublished or redirected stays `pending` for ever and the daily task keeps
   * submitting it — and a URL that now 301s is exactly what must never reach the
   * indexing queue. Found live: /blog/hoa-patio-updates-bridgeland/ and
   * /services/smart-home-installation/ were both still queued after being
   * retired. Entries are kept rather than deleted so the history survives.
   */
  // Re-derive tiers on every sync. Without this, priority_tier is frozen at
  // whatever priorityTier() returned the day a URL was first seen, so editing the
  // policy above silently does nothing to pages already tracked.
  const retiered = [];
  for (const entry of log.pages) {
    const tier = priorityTier(entry.path);
    if (entry.priority_tier !== tier) {
      retiered.push(`${entry.path} ${entry.priority_tier}->${tier}`);
      entry.priority_tier = tier;
    }
  }

  const live = new Set(paths);
  const retired = [];
  for (const entry of log.pages) {
    if (!live.has(entry.path) && entry.status !== 'retired') {
      entry.status = 'retired';
      entry.retired_at = new Date().toISOString().slice(0, 10);
      retired.push(entry.path);
    }
  }

  const requeued = [];
  const coolingDown = [];
  const baselined = [];
  const isOlder = (entry) => entry.content_hash != null && entry.content_hash_version !== HASH_VERSION;
  const liveDates = log.pages.some((entry) => entry.status === 'requested' && isOlder(entry)) ? await livePageDates() : null;
  for (const entry of log.pages) {
    if (entry.status !== 'requested') continue;
    const current = await hashPageContent(entry.path);
    if (current === null) continue; // page missing from this build; leave as-is
    const olderBaseline = isOlder(entry);
    const unchangedLive = liveDates?.get(entry.path) < entry.last_requested_at;
    if (entry.content_hash == null || (olderBaseline && (entry.content_hash === current.legacy || unchangedLive))) {
      // No prior baseline, or one taken by the older rule for a page that has not changed since. Capture it by the current rule.
      entry.content_hash = current.hash;
      entry.content_hash_version = HASH_VERSION;
      baselined.push(entry.path);
      continue;
    }
    if (olderBaseline || current.hash !== entry.content_hash) {
      if (cooldownOk(entry)) {
        entry.status = 'pending';
        entry.last_content_change_detected_at = new Date().toISOString().slice(0, 10);
        requeued.push(entry.path);
      } else {
        const daysLeft = COOLDOWN_DAYS - daysSince(entry.last_requested_at);
        coolingDown.push(`${entry.path} (${daysLeft}d left)`);
      }
    }
  }

  await saveLog(log);
  console.log(`Synced. ${newOnes.length} new URL(s) added from sitemap. Total tracked: ${log.pages.length}.`);
  if (newOnes.length > 0) console.log('New URLs:', newOnes.join(', '));
  if (retiered.length > 0) console.log('Priority tier updated:', retiered.join(', '));
  if (retired.length > 0) console.log('Retired (left the sitemap, will not be submitted):', retired.join(', '));
  if (requeued.length > 0) console.log('Requeued (content changed, cooldown clear):', requeued.join(', '));
  if (coolingDown.length > 0) console.log('Content changed but still in cooldown (will requeue automatically once clear):', coolingDown.join(', '));
  if (baselined.length > 0) console.log(`Captured content baseline for ${baselined.length} already-requested page(s) (none on record, or taken by an older rule and unchanged since).`);
}

async function cmdNext(limit) {
  const log = await loadLog();
  const pending = log.pages
    .filter((p) => p.status === 'pending' && cooldownOk(p))
    .sort((a, b) => a.priority_tier - b.priority_tier || a.path.localeCompare(b.path));
  const heldByCooldown = log.pages.filter((p) => p.status === 'pending' && !cooldownOk(p));
  console.log(JSON.stringify({
    all_existing_pages_done: pending.length === 0,
    next: pending.slice(0, limit).map((p) => ({
      path: p.path,
      reason: p.times_requested > 0 ? 'content changed since last request' : 'never requested',
    })),
    held_by_cooldown: heldByCooldown.map((p) => p.path),
  }, null, 2));
}

async function cmdMark(url) {
  const log = await loadLog();
  const path = url.startsWith('http') ? new URL(url).pathname : url;
  const entry = log.pages.find((p) => p.path === path);
  if (!entry) {
    console.error(`Not tracked: ${path}. Run "sync" first if this is a real site URL.`);
    process.exit(1);
  }
  const today = new Date().toISOString().slice(0, 10);
  entry.status = 'requested';
  entry.first_requested_at ??= today;
  entry.last_requested_at = today;
  entry.times_requested = (entry.times_requested ?? 0) + 1;
  entry.content_hash = (await hashPageContent(path))?.hash ?? null; // baseline as of this request
  entry.content_hash_version = HASH_VERSION;
  delete entry.last_content_change_detected_at;
  await saveLog(log);
  console.log(`Marked requested: ${path} (${entry.times_requested}x)`);
}

async function cmdStatus() {
  const log = await loadLog();
  const total = log.pages.length;
  const requested = log.pages.filter((p) => p.status === 'requested').length;
  const pendingCooldown = log.pages.filter((p) => p.status === 'pending' && !cooldownOk(p)).length;
  console.log(JSON.stringify({ total, requested, pending: total - requested, pending_in_cooldown: pendingCooldown }, null, 2));
}

const [, , cmd, arg] = process.argv;
if (cmd === 'sync') await cmdSync();
else if (cmd === 'next') await cmdNext(arg ? Number(arg) : 10);
else if (cmd === 'mark') await cmdMark(arg);
else if (cmd === 'status') await cmdStatus();
else {
  console.log('Usage: node scripts/gsc-indexing-log.mjs <sync|next [N]|mark <url>|status>');
  process.exit(1);
}
