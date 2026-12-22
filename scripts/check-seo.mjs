/**
 * Post-build SEO guard. Runs as npm "postbuild", so `npm run build` (locally
 * and in CI) fails when an indexable page regresses on something Bing
 * Webmaster Tools reports:
 *
 * - meta description missing, or shorter than 50 / longer than 160 characters
 *   (measured after decoding HTML entities, the way search engines count it);
 * - any <img> with a missing or empty alt (Bing counts alt="" as missing);
 * - an offer whose last day has passed: a `validThrough` in the structured data
 *   or a "through <date>" in the page text (two offers that ended October 31,
 *   2026 stayed on three pages until December 22).
 *
 * Pages whose meta robots contains "noindex" are skipped, except by the offer
 * check: customers read those pages too. Node built-ins only.
 *
 * Usage: node scripts/check-seo.mjs [distDir]   (default: dist)
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const DIST = join(ROOT, process.argv[2] ?? 'dist');

const DESCRIPTION_MIN = 50;
const DESCRIPTION_MAX = 160;

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

/** Attribute value from a single tag string, or undefined when absent. */
export function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  if (!m) return undefined;
  return m[1] ?? m[2] ?? m[3] ?? '';
}

function metaContent(html, name) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if ((attr(tag, 'name') ?? '').toLowerCase() === name) return attr(tag, 'content');
  }
  return undefined;
}

/** Calendar date in Houston, as YYYY-MM-DD. */
function houstonToday() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Every offer end date on the page that is before `today` (YYYY-MM-DD). */
export function expiredOffers(html, today) {
  const found = new Set();
  for (const [, date] of html.matchAll(/"(?:validThrough|priceValidUntil)"\s*:\s*"(\d{4}-\d{2}-\d{2})/g)) {
    if (date < today) found.add(`structured data says it is valid through ${date}`);
  }
  const text = decodeEntities(
    html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');
  for (const [phrase, month, day, year] of text.matchAll(
    /\b(?:through|booked by) ([A-Z][a-z]{2})[a-z]* (\d{1,2}), (\d{4})/g,
  )) {
    const m = MONTHS.indexOf(month.toLowerCase()) + 1;
    if (m === 0) continue;
    const date = `${year}-${String(m).padStart(2, '0')}-${day.padStart(2, '0')}`;
    if (date < today) found.add(`the page says "${phrase}"`);
  }
  return [...found];
}

/** Owner's standing rule since September 13, 2026 (docs/claude-code-backlog/README.md, rule 6): never mention HOAs. */
export function mentionsHoa(html) {
  const words = html
    .replace(/<script\b(?![^>]*ld\+json)[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, ' ');
  return /\bHOAs?\b|\bhomeowners?\W{0,8} association|\bassociation (?:approval|rules|guidelines)|\barchitectural (?:guidelines|review|committee)/i.test(words);
}

/**
 * Words that run together around a link ("Or emailcontact@..."): a line break
 * before an inline tag is dropped at build time, so it needs an explicit space.
 * Four pages had one on December 22, 2026.
 */
export function gluedWords(html) {
  const body = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  const found = [];
  for (const [, before, after] of body.matchAll(/([A-Za-z]{2,}[:,]?)<(?:a|strong|em)\b[^>]*>([A-Za-z]{2,})/g)) found.push(`${before}${after}`);
  for (const [, before, after] of body.matchAll(/([A-Za-z]{2,})<\/(?:a|strong|em)>([A-Za-z]{2,})/g)) found.push(`${before}${after}`);
  return found;
}

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(full)));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const problems = [];
let checked = 0;
const today = houstonToday();

for (const file of await htmlFiles(DIST)) {
  const html = await readFile(file, 'utf8');
  const page = '/' + relative(DIST, file).replace(/index\.html$/, '');
  for (const problem of expiredOffers(html, today)) problems.push(`${page}: expired offer, ${problem}`);
  if (mentionsHoa(html)) problems.push(`${page}: mentions an HOA (the owner's rule is never to)`);

  const robots = (metaContent(html, 'robots') ?? '').toLowerCase();
  if (robots.includes('noindex')) continue;
  checked += 1;
  for (const words of gluedWords(html)) problems.push(`${page}: words run together, "${words}"`);

  const raw = metaContent(html, 'description');
  if (raw === undefined || raw.trim() === '') {
    problems.push(`${page}: no meta description`);
  } else {
    const length = decodeEntities(raw).trim().length;
    if (length < DESCRIPTION_MIN || length > DESCRIPTION_MAX) {
      problems.push(`${page}: meta description is ${length} characters (allowed ${DESCRIPTION_MIN}–${DESCRIPTION_MAX})`);
    }
  }

  for (const tag of html.match(/<img\b[^>]*>/gi) ?? []) {
    const alt = attr(tag, 'alt');
    if (alt === undefined || decodeEntities(alt).trim() === '') {
      problems.push(`${page}: <img src="${attr(tag, 'src') ?? '?'}"> has ${alt === undefined ? 'no' : 'an empty'} alt`);
    }
  }
}

if (problems.length) {
  console.error(`\ncheck-seo: ${problems.length} problem(s) on ${checked} indexable pages:\n`);
  for (const p of problems) console.error(`  - ${p}`);
  console.error('');
  process.exit(1);
}
console.log(`check-seo: ${checked} indexable pages OK`);
