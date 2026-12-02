/**
 * Typical prices by service: EYS's standard 2026 quoting prices for a typical
 * job, published 2026-12-02. This file is the single source for these figures.
 * Change a price here and every service page, FAQ and llms.txt follows; never
 * type one of these figures anywhere else. (The To-Do List Visit blocks for
 * General Handyman Services are read from `todoList.ts`, not retyped.)
 *
 * Free of `astro:content` on purpose so node can run its unit test.
 */
import { formatUsd, smallRepairPricing } from './todoList.ts';

export type TypicalPriceUnit = 'each' | 'per sq ft' | 'per linear ft' | 'per room' | 'per wall';

export type TypicalPriceItem = {
  label: string;
  /** Dollars, whole or decimal. */
  amount: number;
  unit?: TypicalPriceUnit;
  /** Show as "from $N". */
  from?: true;
};

export type TypicalPrices = {
  /** Service name for lists such as llms.txt. */
  name: string;
  /** One sentence on what the price covers. */
  basis: string;
  /** Subject of the FAQ question: "How much does <faqSubject> cost in Katy and Fulshear?" */
  faqSubject: string;
  items: TypicalPriceItem[];
};

export const typicalPrices: Record<string, TypicalPrices> = {
  'tv-mounting': {
    name: 'TV Mounting',
    basis: 'Labor to mount a TV you supply the mount for.',
    faqSubject: 'TV mounting',
    items: [
      { label: 'TV 55 to 65 inches on drywall', amount: 150 },
      { label: 'TV 75 to 85 inches on drywall', amount: 195 },
      { label: 'TV above a fireplace', amount: 275, from: true },
      { label: 'Hiding signal cables in the wall or a cord cover', amount: 110, from: true },
    ],
  },
  'ceiling-fan-installation': {
    name: 'Ceiling Fan Installation',
    basis: 'Labor to replace a fan on existing wiring; you supply the fan.',
    faqSubject: 'a ceiling fan installation',
    items: [
      { label: 'Ceiling fan swap, standard ceiling', amount: 185 },
      { label: 'Ceiling fan on a high ceiling', amount: 300 },
    ],
  },
  'electrical-services': {
    name: 'Electrical Services',
    basis: 'Labor to replace a fixture on existing wiring; you supply the fixture.',
    faqSubject: 'a light fixture installation',
    items: [
      { label: 'Light fixture swap', amount: 150 },
      { label: 'Pendant light', amount: 175 },
      { label: 'Chandelier', amount: 225 },
      { label: 'Chandelier on a high ceiling', amount: 400 },
    ],
  },
  'furniture-assembly': {
    name: 'Furniture Assembly',
    basis: 'Labor to assemble furniture you have on site.',
    faqSubject: 'furniture assembly',
    items: [
      { label: 'Small item, such as a nightstand or chair', amount: 85 },
      { label: 'Large item, such as a bed, dresser or desk', amount: 175 },
      { label: 'Pergola kit', amount: 950 },
      { label: 'Gazebo kit', amount: 1200 },
    ],
  },
  'picture-hanging-floating-shelves': {
    name: 'Picture Hanging & Floating Shelves',
    basis: 'Labor to hang pieces you supply.',
    faqSubject: 'picture hanging and floating shelves',
    items: [
      { label: 'Picture or framed art', amount: 55, unit: 'each' },
      { label: 'Heavy mirror', amount: 160 },
      { label: 'Floating shelf', amount: 110, from: true },
    ],
  },
  'door-repair-installation': {
    name: 'Door Repair & Installation',
    basis: 'Labor; you supply the door or hardware.',
    faqSubject: 'door repair and installation',
    items: [
      { label: 'Interior pre-hung door installed', amount: 325 },
      { label: 'Door knob or lock swap', amount: 75 },
    ],
  },
  'drywall-repair': {
    name: 'Drywall Repair',
    basis: 'Patched, textured and painted to blend.',
    faqSubject: 'drywall repair',
    items: [
      { label: 'Small patch', amount: 200 },
      { label: 'Medium patch', amount: 325 },
      { label: 'Larger repair, about 4 square feet', amount: 425 },
    ],
  },
  painting: {
    name: 'Painting',
    basis: 'Interior painting with paint supplied; you choose the color.',
    faqSubject: 'interior painting',
    items: [
      { label: 'Room about 12 by 12 feet, walls only', amount: 600, unit: 'per room' },
      { label: 'Same room with ceiling and trim', amount: 1200, unit: 'per room' },
      { label: 'Larger areas, by wall area', amount: 2.4, unit: 'per sq ft' },
    ],
  },
  'flooring-and-decor': {
    name: 'Flooring, Trim & Molding',
    basis:
      'Flooring is labor with planks you supply; trim and molding are installed with material.',
    faqSubject: 'flooring and trim work',
    items: [
      { label: 'Vinyl plank floor replaced, old floor removed', amount: 6, unit: 'per sq ft' },
      { label: 'Baseboard installed', amount: 7.5, unit: 'per linear ft' },
      { label: 'Crown molding installed', amount: 12, unit: 'per linear ft' },
      { label: 'Board and batten wall, installed and painted', amount: 12.5, unit: 'per sq ft' },
      { label: 'Picture-frame molding wall', amount: 1000, unit: 'per wall' },
    ],
  },
  'tile-installation': {
    name: 'Tile Installation',
    basis: 'Tile labor; tile is yours or covered by an allowance in the estimate.',
    faqSubject: 'tile installation',
    items: [
      { label: 'Floor tile', amount: 8, unit: 'per sq ft' },
      { label: 'Wall or shower tile', amount: 13.5, unit: 'per sq ft' },
      { label: 'Removing old tile', amount: 3.75, unit: 'per sq ft' },
      { label: 'Regrouting a tub or shower surround', amount: 875 },
    ],
  },
  'closet-shelving-organization': {
    name: 'Closet Shelving & Organization',
    basis: 'Built in place and painted.',
    faqSubject: 'custom closet shelving',
    items: [{ label: 'Custom painted closet system', amount: 225, unit: 'per linear ft' }],
  },
  'custom-carpentry': {
    name: 'Custom Carpentry',
    basis: 'Built in place and painted; the length of the wall sets the price.',
    faqSubject: 'custom carpentry',
    items: [{ label: 'Built-ins', amount: 600, unit: 'per linear ft' }],
  },
  // No fixed list: the To-Do List Visit blocks, read from the pricing source.
  'general-handyman-services': {
    name: 'General Handyman Services',
    basis: 'A booked block of time for a list of small jobs; materials are extra.',
    faqSubject: 'a handyman visit',
    items: [
      { label: 'To-Do List Visit, 1 hour', amount: smallRepairPricing.oneHour },
      { label: 'To-Do List Visit, 2 hours', amount: smallRepairPricing.twoHours },
      { label: 'To-Do List Visit, 3 hours', amount: smallRepairPricing.threeHours },
    ],
  },
};

export function typicalPricesFor(slug: string): TypicalPrices | null {
  return typicalPrices[slug] ?? null;
}

/** "$150", "from $275", "$6 per sq ft", "$55 each". */
export function formatTypicalItem(item: TypicalPriceItem): string {
  return `${item.from ? 'from ' : ''}${formatUsd(item.amount)}${item.unit ? ` ${item.unit}` : ''}`;
}

/** The "how much does it cost" FAQ, built only from the data above. */
export function typicalPriceFaq(slug: string): { question: string; answer: string } | null {
  const entry = typicalPricesFor(slug);
  if (!entry) return null;
  const list = entry.items.map((i) => `${i.label}: ${formatTypicalItem(i)}`).join('; ');
  return {
    question: `How much does ${entry.faqSubject} cost in Katy and Fulshear?`,
    answer: `Typical 2026 prices: ${list}. ${entry.basis} Height, wall type, access and repairs move the price, and your estimate is confirmed from photos.`,
  };
}
