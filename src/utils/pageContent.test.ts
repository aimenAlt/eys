/**
 * Run: node --experimental-strip-types src/utils/pageContent.test.ts
 *
 * What counts as "this page changed" for the sitemap's <lastmod> and the
 * indexing log (scripts/lib/page-content.mjs). Each case below once re-dated
 * pages nobody had edited, or is a real edit that must be noticed.
 */
import assert from 'node:assert/strict';
import { contentKey, removeShared } from '../../scripts/lib/page-content.mjs';

const page = (main: string, chrome = 'Header') =>
  `<html><body><header>${chrome}</header><main id="main-content">${main}</main><footer>${chrome}</footer></body></html>`;

const strip = (rating: string) =>
  `<div data-shared class="a"><div><svg><path d="M1"/></svg><a href="https://maps.example/x">${rating} ★ Google reviews</a></div></div>`;
const body = `${strip('5.0')}<h1 class="x">Door repair</h1><p>Sticking doors.</p><a href="/pricing/">Prices</a><img src="/images/door.jpg" alt="A door"><script src="/_astro/page.o9I2MgnS.js"></script>`;
const before = contentKey(page(body));

// Not a change: a renamed script (November 11, 2026: 27 pages), a new rating
// in the shared strip (December 2, 2026: about 57 pages), restyling, the footer.
assert.equal(contentKey(page(body.replace('o9I2MgnS', 'CRHkDPxU'))), before, 'script file name');
assert.equal(contentKey(page(body.replace('5.0', '4.9'))), before, 'rating in the shared strip');
assert.equal(contentKey(page(body.replace('class="x"', 'class="y z"'))), before, 'class names');
assert.equal(contentKey(page(body, 'New footer')), before, 'header and footer');

// A change: words, a link target, a picture, its alt text.
assert.notEqual(contentKey(page(body.replace('Sticking', 'Dragging'))), before, 'words');
assert.notEqual(contentKey(page(body.replace('/pricing/', '/book/'))), before, 'link target');
assert.notEqual(contentKey(page(body.replace('door.jpg', 'gate.jpg'))), before, 'picture');
assert.notEqual(contentKey(page(body.replace('A door', 'A gate'))), before, 'alt text');

// keepShared compares with a page built before the blocks were marked.
const unmarked = body.replace(' data-shared', '');
assert.equal(contentKey(page(body), { keepShared: true }), contentKey(page(unmarked), { keepShared: true }));
assert.notEqual(contentKey(page(body)), contentKey(page(unmarked)));

// Nested tags of the same name are removed whole, and nothing after them is.
assert.equal(removeShared('<div>a</div><div data-shared><div>b</div><div>c</div></div><div>d</div>').replace(/\s/g, ''), '<div>a</div><div>d</div>');
assert.equal(contentKey('<html><body>No main</body></html>'), null);

console.log('pageContent.test.ts: ok');
