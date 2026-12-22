/**
 * Run: node --experimental-strip-types src/utils/redirects.test.ts
 *
 * public/_redirects: every old address works with and without the trailing
 * slash. Until December 22, 2026, 22 of them returned "not found" when typed
 * without it (eyshandyman.com/tv-mounting, /about-us, /painting ...).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const text = readFileSync(join(import.meta.dirname, '..', '..', 'public', '_redirects'), 'utf8');
const rules = text
  .split('\n')
  .filter((line) => line.startsWith('/'))
  .map((line) => {
    const [from, to, status] = line.trim().split(/\s+/);
    return { from, to, status };
  });
assert.ok(rules.length > 80, 'redirect rules found');

const target = new Map<string, string>();
for (const { from, to, status } of rules) {
  assert.ok(!target.has(from), `${from} has two rules; Cloudflare uses only the first`);
  assert.equal(status, '301', `${from} is a permanent move`);
  target.set(from, to);
}

for (const { from, to } of rules) {
  // The slash-only rules (/about -> /about/) land on a real page already.
  if (`${from}/` === to) continue;
  const twin = from.endsWith('/') ? from.slice(0, -1) : `${from}/`;
  assert.equal(target.get(twin), to, `${twin} should go to ${to}, like ${from}`);
  // One hop: a redirect never points at another old address.
  assert.ok(!target.has(to), `${from} goes to ${to}, which redirects again`);
}

console.log('redirects.test.ts: ok');
