import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  formatTypicalItem,
  pricesAsOf,
  typicalPriceFaq,
  typicalPrices,
  typicalPricesFor,
} from '../data/pricing/typicalPrices.ts';

const servicesDir = join(import.meta.dirname, '..', 'content', 'services');
const published = new Set(
  readdirSync(servicesDir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, '')),
);

// Every slug in the map is a real published service; every amount is positive.
for (const [slug, entry] of Object.entries(typicalPrices)) {
  assert.ok(published.has(slug), `${slug} is not a published service`);
  assert.ok(entry.basis.length > 0, `${slug} has no basis`);
  assert.ok(entry.faqSubject.length > 0, `${slug} has no faqSubject`);
  for (const item of entry.items) {
    assert.ok(item.amount > 0, `${slug}: ${item.label} amount must be positive`);
  }
}

// Formatter, one item per unit and the from flag.
assert.equal(formatTypicalItem({ label: 'x', amount: 150 }), '$150');
assert.equal(formatTypicalItem({ label: 'x', amount: 275, from: true }), 'from $275');
assert.equal(formatTypicalItem({ label: 'x', amount: 55, unit: 'each' }), '$55 each');
assert.equal(formatTypicalItem({ label: 'x', amount: 6, unit: 'per sq ft' }), '$6 per sq ft');
assert.equal(formatTypicalItem({ label: 'x', amount: 7.5, unit: 'per linear ft' }), '$7.50 per linear ft');
assert.equal(formatTypicalItem({ label: 'x', amount: 600, unit: 'per room' }), '$600 per room');
assert.equal(formatTypicalItem({ label: 'x', amount: 1000, unit: 'per wall' }), '$1,000 per wall');

// The FAQ carries every item's formatted price and nothing broken.
for (const slug of Object.keys(typicalPrices)) {
  const faq = typicalPriceFaq(slug);
  assert.ok(faq, `${slug} has no FAQ`);
  assert.ok(faq.question.endsWith('cost in Katy and Fulshear?'), faq.question);
  const items = typicalPricesFor(slug)?.items ?? [];
  assert.ok(items.length > 0, `${slug} has no items`);
  for (const item of items) {
    assert.ok(faq.answer.includes(formatTypicalItem(item)), `${slug}: FAQ misses ${item.label}`);
  }
  assert.ok(!/undefined|NaN/.test(faq.question + faq.answer), `${slug}: broken FAQ text`);
  assert.ok(faq.answer.includes(pricesAsOf), `${slug}: FAQ says when the prices were confirmed`);
}

// Every service explains its own price. All 13 pages once shared one stock
// sentence ("Height, wall type, access and repairs move them"), furniture
// assembly included.
{
  const notes = Object.values(typicalPrices).map((entry) => entry.priceNote);
  assert.equal(new Set(notes).size, notes.length, 'two services share a price note');
}

// Grammar: a plural subject takes "do".
assert.equal(
  typicalPriceFaq('picture-hanging-floating-shelves')?.question,
  'How much do picture hanging and floating shelves cost in Katy and Fulshear?',
);
assert.equal(typicalPriceFaq('tv-mounting')?.question, 'How much does TV mounting cost in Katy and Fulshear?');

// General handyman reads the To-Do List Visit blocks, not a typed list.
{
  const general = typicalPricesFor('general-handyman-services');
  assert.equal(general?.items.length, 3);
  assert.ok(typicalPriceFaq('general-handyman-services'));
}

// No prices, no section, no FAQ.
assert.equal(typicalPricesFor('after-hours-repairs'), null);
assert.equal(typicalPriceFaq('after-hours-repairs'), null);

console.log('typicalPrices.test.ts: ok');
