/**
 * Shared helpers for reading a built page's own content, used by
 * scripts/gsc-indexing-log.mjs and scripts/indexnow.mjs. Node built-ins only.
 *
 * The <main id="main-content"> region is the page's own content: shared
 * header, footer and nav edits live outside it, so they never count as a
 * content change for every page. contentKey() goes further and keeps only what
 * a reader or a search engine gets from it.
 */
import { createHash } from 'node:crypto';

/** Inner HTML of the first <main> element, or null when the page has none. */
export function extractMain(html) {
  const start = html.indexOf('<main');
  const openEnd = start === -1 ? -1 : html.indexOf('>', start);
  const closeTag = openEnd === -1 ? -1 : html.indexOf('</main>', openEnd);
  if (start === -1 || openEnd === -1 || closeTag === -1) return null;
  return html.slice(openEnd + 1, closeTag);
}

/** Bump when contentKey() reads something different, so old and new hashes are never compared. */
export const HASH_VERSION = 2;

/** Drops every element marked `data-shared`: blocks many pages repeat, such as the rating strip. */
export function removeShared(html) {
  let out = html;
  for (;;) {
    const open = /<([a-z][a-z0-9]*)\b[^>]*\sdata-shared(?=[\s=>/])[^>]*>/i.exec(out);
    if (!open) return out;
    const tags = new RegExp(`<(/?)${open[1]}\\b[^>]*>`, 'gi');
    tags.lastIndex = open.index;
    let depth = 0;
    let end = out.length;
    for (let tag = tags.exec(out); tag; tag = tags.exec(out)) {
      depth += tag[1] ? -1 : 1;
      if (depth === 0) {
        end = tags.lastIndex;
        break;
      }
    }
    out = `${out.slice(0, open.index)} ${out.slice(end)}`;
  }
}

/**
 * The page's own words, link targets and pictures, as one string to hash. Null
 * when the page has no <main>.
 *
 * Left out on purpose, because each one told Google that unedited pages had
 * changed: script file names (27 pages on 11 Nov 2026) and the shared rating
 * strip (about 57 pages on 2 Dec 2026). Google uses <lastmod> only while it is
 * accurate, and counts changes to the main content and its links.
 *
 * `keepShared` keeps the shared blocks, to compare with a page built before
 * they were marked.
 */
export function contentKey(html, { keepShared = false } = {}) {
  const main = extractMain(html);
  if (main === null) return null;
  const own = (keepShared ? main : removeShared(main))
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|svg|template|noscript)\b[\s\S]*?<\/\1>/gi, ' ');
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? '';
  const links = (own.match(/<a\b[^>]*>/gi) ?? []).map((tag) => attr(tag, 'href'));
  const media = (own.match(/<(?:img|video|source|iframe)\b[^>]*>/gi) ?? []).map(
    (tag) => `${attr(tag, 'src')} ${attr(tag, 'alt')}`,
  );
  const text = own.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return [text, links.join(' '), media.join('\n')].join('\n');
}

/** First 16 hex characters of a SHA-256 digest. */
export function shortHash(text) {
  return createHash('sha256').update(text).digest('hex').slice(0, 16);
}
