/**
 * Run: node --experimental-strip-types src/utils/hours.test.ts
 *
 * The site states its hours in the schema, on the homepage, on /book/ and on
 * the after-hours page. They once drifted from the Google profile (the site
 * said 5:00 AM to 11:30 PM seven days while the profile closed Fridays at
 * 5:30 PM). This keeps every statement on `src/data/hours.ts`.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  DAYS,
  clockParts,
  dayExceptionNote,
  formatClock,
  hoursFor,
  hoursSentence,
  openUntilLine,
  openingHoursSpecification,
  standardHoursRange,
} from '../data/hours.ts';

// Clock formatting.
assert.equal(formatClock('05:30'), '5:30 AM');
assert.equal(formatClock('23:30'), '11:30 PM');
assert.equal(formatClock('17:30'), '5:30 PM');
assert.equal(formatClock('00:00'), '12:00 AM');
assert.equal(formatClock('12:00'), '12:00 PM');
assert.deepEqual(clockParts('05:30'), { time: '5:30', period: 'AM' });

// The hours the Google profile showed on 2026-12-03.
assert.deepEqual(hoursFor('Monday'), { opens: '05:30', closes: '23:30' });
assert.deepEqual(hoursFor('Friday'), { opens: '05:30', closes: '17:30' });
assert.equal(standardHoursRange(), '5:30 AM to 11:30 PM');
assert.equal(dayExceptionNote(), 'Fridays until 5:30 PM');
assert.equal(hoursSentence(), '5:30 AM to 11:30 PM (Fridays until 5:30 PM)');
assert.equal(openUntilLine(), 'open until 11:30 PM, Fridays until 5:30 PM');

// The schema covers each day exactly once, with that day's hours.
const spec = openingHoursSpecification();
const covered = spec.flatMap((s) => s.dayOfWeek);
assert.deepEqual([...covered].sort(), [...DAYS].sort());
for (const s of spec) {
  for (const day of s.dayOfWeek) {
    assert.deepEqual({ opens: s.opens, closes: s.closes }, hoursFor(day));
  }
}
assert.equal(spec.length, 2);

// No hand-typed hours that disagree with the source.
const SRC = join(import.meta.dirname, '..');
const SELF = new Set(['data/hours.ts', 'utils/hours.test.ts']);
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.(astro|md|mdx|ts|json|ya?ml)$/.test(name) ? [path] : [];
  });
}
const stale = [
  { re: /5:00 ?AM/i, why: 'the old 5:00 AM opening time' },
  { re: /\b5 ?AM\b/i, why: 'the old 5 AM opening time' },
  { re: /11:30 ?PM,? (seven|7) days/i, why: '"until 11:30 PM, seven days" (Friday closes earlier)' },
  { re: /11:30 ?PM,? seven days a week/i, why: '"11:30 PM, seven days a week" (Friday closes earlier)' },
];
const offenders: string[] = [];
for (const path of walk(SRC)) {
  const rel = relative(SRC, path);
  if (SELF.has(rel)) continue;
  const text = readFileSync(path, 'utf8');
  for (const { re, why } of stale) {
    if (re.test(text)) offenders.push(`${rel}: ${why}`);
  }
}
assert.deepEqual(offenders, [], `hours that disagree with src/data/hours.ts:\n${offenders.join('\n')}`);

// The after-hours page is Markdown, so its hours are typed by hand: they must be these.
const afterHours = readFileSync(join(SRC, 'content/services/after-hours-repairs.md'), 'utf8');
assert.ok(afterHours.includes(standardHoursRange()), 'after-hours page states the standard hours');
assert.ok(afterHours.includes(dayExceptionNote()), 'after-hours page states the Friday close');

console.log('hours.test.ts: all assertions passed');
