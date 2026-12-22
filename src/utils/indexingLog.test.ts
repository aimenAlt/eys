/**
 * Run: node --experimental-strip-types src/utils/indexingLog.test.ts
 *
 * The daily indexing routine must re-request a page only when that page
 * changed. Its stored fingerprints from before December 22, 2026 use an older
 * rule, so for those the live site's page dates decide.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const repo = join(import.meta.dirname, '../..');
const site = 'https://www.eyshandyman.com';

/** Runs `sync` on a two-page site whose log was written by the older rule; returns path -> status. */
function syncStatuses(manifest: object | null) {
  const root = mkdtempSync(join(tmpdir(), 'eys-indexing-log-'));
  try {
    for (const dir of ['scripts/lib', 'docs', 'dist/same', 'dist/edited']) mkdirSync(join(root, dir), { recursive: true });
    for (const file of ['scripts/gsc-indexing-log.mjs', 'scripts/lib/page-content.mjs']) cpSync(join(repo, file), join(root, file));
    const paths = ['/same/', '/edited/'];
    for (const path of paths) writeFileSync(join(root, 'dist', path, 'index.html'), `<main id="main-content"><p>${path}</p></main>`);
    writeFileSync(join(root, 'dist/sitemap-0.xml'), paths.map((path) => `<url><loc>${site}${path}</loc></url>`).join(''));
    const pages = paths.map((path) => ({ path, status: 'requested', priority_tier: 5, last_requested_at: '2026-12-10', times_requested: 1, content_hash: 'older-rule' }));
    writeFileSync(join(root, 'docs/gsc-indexing-log.json'), JSON.stringify({ pages }));
    const manifestPath = join(root, 'manifest.json');
    if (manifest) writeFileSync(manifestPath, JSON.stringify(manifest));
    const env = { ...process.env, INDEXNOW_PREVIOUS_MANIFEST: manifestPath };
    execFileSync(process.execPath, [join(root, 'scripts/gsc-indexing-log.mjs'), 'sync'], { env, stdio: 'pipe' });
    const log = JSON.parse(readFileSync(join(root, 'docs/gsc-indexing-log.json'), 'utf8'));
    return Object.fromEntries(log.pages.map((page: { path: string; status: string }) => [page.path, page.status]));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const urls = {
  [`${site}/same/`]: { hash: 'x', lastmod: '2026-12-02T21:53:11.879Z' },
  [`${site}/edited/`]: { hash: 'y', lastmod: '2026-12-22T20:00:00.000Z' },
};
assert.deepEqual(syncStatuses({ hashVersion: 2, urls }), { '/same/': 'requested', '/edited/': 'pending' }, 'only the page edited since its last request');
// Without dates it can trust, it must not lose a change: both are requested again.
assert.deepEqual(syncStatuses({ urls }), { '/same/': 'pending', '/edited/': 'pending' }, 'live dates from the older rule');
assert.deepEqual(syncStatuses(null), { '/same/': 'pending', '/edited/': 'pending' }, 'live dates unreachable');

console.log('indexingLog: all assertions passed');
