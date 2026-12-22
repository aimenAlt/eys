/**
 * Run: node --experimental-strip-types src/utils/offerWindow.test.ts
 *
 * Both September 2026 offers said "valid through October 31, 2026" and were
 * still on the homepage, the curtain page and the To-Do List page on
 * December 22, because `active: true` was typed by hand. The end date now
 * decides.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { houstonDate, isOfferLive } from '../data/offerWindow.ts';

const window = { startDate: '2026-09-13', endDate: '2026-10-31' };

// Both ends of the window count; the days on either side do not.
assert.equal(isOfferLive(window, '2026-09-12'), false);
assert.equal(isOfferLive(window, '2026-09-13'), true);
assert.equal(isOfferLive(window, '2026-10-31'), true);
assert.equal(isOfferLive(window, '2026-11-01'), false);
assert.equal(isOfferLive(window, '2026-12-22'), false);

// The day is Houston's, not UTC's: 9 PM on October 31 is already November 1 in UTC.
assert.equal(houstonDate(new Date('2026-11-01T02:00:00Z')), '2026-10-31');
assert.equal(isOfferLive(window, houstonDate(new Date('2026-11-01T02:00:00Z'))), true);
// Daylight saving ends that night, so midnight in Houston is 05:00 UTC.
assert.equal(houstonDate(new Date('2026-11-01T05:00:00Z')), '2026-11-01');
assert.equal(isOfferLive(window, houstonDate(new Date('2026-11-01T05:00:00Z'))), false);
assert.match(houstonDate(), /^\d{4}-\d{2}-\d{2}$/);

// No offer may be switched on by hand again.
const source = readFileSync(join(import.meta.dirname, '..', 'data', 'offers.ts'), 'utf8');
const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/active:\s*true/.test(code), 'offers.ts: `active` must come from isOfferLive(), never a typed true');

console.log('offerWindow.test.ts: ok');
