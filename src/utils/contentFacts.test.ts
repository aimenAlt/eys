/**
 * Run: node --experimental-strip-types src/utils/contentFacts.test.ts
 *
 * Facts typed by hand in Markdown that must agree with the data files, and
 * mistakes that reached the live site once (found December 22, 2026).
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { formatUsd, smallRepairPricing } from '../data/pricing/todoList.ts';

const CONTENT = join(import.meta.dirname, '..', 'content');

function markdown(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return markdown(path);
    return name.endsWith('.md') ? [path] : [];
  });
}
const files = markdown(CONTENT).map((path) => ({
  name: relative(CONTENT, path),
  text: readFileSync(path, 'utf8'),
}));
assert.ok(files.length > 50, 'content files found');

// A "How" or "What" question cannot be answered "Yes". The Katy page asked
// "How should I prepare for exterior patio or trim work?" and answered "Yes."
const mismatched: string[] = [];
for (const { name, text } of files) {
  for (const [, question, answer] of text.matchAll(/- question: "(.*?)"\n\s+answer: "(.*?)"/g)) {
    if (/^(How|What|When|Which|Why|Who|Where)\b/.test(question) && /^(Yes|No|Absolutely)\b/.test(answer)) {
      mismatched.push(`${name}: "${question}" is answered "${answer.slice(0, 40)}..."`);
    }
  }
}
assert.deepEqual(mismatched, [], `FAQ answers that do not answer the question:\n${mismatched.join('\n')}`);

// The general handyman page names the smallest booking; the price has one source.
const general = files.find((f) => f.name === 'services/general-handyman-services.md');
assert.ok(general, 'general handyman page exists');
assert.ok(
  general.text.includes(`one-hour Handyman To-Do List Visit at ${formatUsd(smallRepairPricing.oneHour)}`),
  'general handyman FAQ states the current one-hour price from todoList.ts',
);

// A review shows only on service pages that exist.
for (const { name, text } of files.filter((f) => f.name.startsWith('reviews/'))) {
  const list = text.match(/^serviceSlugs:\n((?:\s+- .*\n)+)/m)?.[1] ?? '';
  for (const [, slug] of list.matchAll(/- "?([a-z0-9-]+)"?/g)) {
    assert.ok(files.some((f) => f.name === `services/${slug}.md`), `${name}: no service page called ${slug}`);
  }
}

// Nothing we cannot back up. In July and December 2026 AI-written copy put "one
// of our most requested services", named packages that did not exist, HEPA
// equipment and "damage-free" promises on live pages. The business's own records
// supported none of them. Say what we do, not how popular it is.
const unprovable: [string, RegExp][] = [
  ['a demand claim', /most[- ](?:requested|popular)|highly (?:requested|sought)|incredibly popular|one of our most|one of the most common ways people book|(?:common|typical) EYS projects|common requests?\b|frequent(?:ly)? (?:request|book)|often request|we (?:frequently|routinely|regularly) (?:work|install|mount)\b/i],
  ['a promise we cannot keep', /\bHEPA\b|damage-free|zero (?:splinter|debris|damage)|complete satisfaction|(?:strictly|exactly) on (?:time|schedule)/i],
  ['a package that does not exist', /\\"[^"\\]*(?:Package|Upgrade)\.?\\"/],
];
const live = files.filter((f) => /^(communities|service-areas|services|blog|projects)\//.test(f.name) && /^published: true$/m.test(f.text));
const claims = live.flatMap(({ name, text }) =>
  unprovable.flatMap(([kind, pattern]) => {
    const hit = text.match(pattern);
    return hit ? [`${name}: ${kind}, "${hit[0]}"`] : [];
  }),
);
assert.ok(live.length > 40, 'live content pages found');
assert.deepEqual(claims, [], `Claims nothing in our records supports:\n${claims.join('\n')}`);

// One job, one project page. Two kitchens and two chandeliers were the same photos twice.
const leads = files
  .filter((f) => f.name.startsWith('projects/') && /^published: true$/m.test(f.text))
  .map((f) => ({ name: f.name, id: f.text.match(/^leadImage: ".*?-(p\d+)-\d+\./m)?.[1] ?? f.name }));
assert.equal(new Set(leads.map((l) => l.id)).size, leads.length, 'two project pages lead with photos of the same job');

console.log('contentFacts.test.ts: ok');
