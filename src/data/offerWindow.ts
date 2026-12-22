/**
 * When a dated offer is live.
 *
 * An offer's own dates decide, not a flag someone has to remember to flip:
 * both September 2026 offers stayed on the site for 52 days past "valid through
 * October 31, 2026" because `active: true` was typed by hand.
 *
 * Dates are calendar days in Houston. The site is static, so an offer appears
 * and disappears with the first build on or after that day.
 * `scripts/check-seo.mjs` fails the build if an expired one gets through.
 */
export type OfferWindow = {
  /** First day, YYYY-MM-DD. */
  startDate: string;
  /** Last day, YYYY-MM-DD, included. */
  endDate: string;
};

/** Calendar date in Houston, as YYYY-MM-DD. */
export function houstonDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** True from the first day through the last day, both included. */
export function isOfferLive(window: OfferWindow, today: string = houstonDate()): boolean {
  return window.startDate <= today && today <= window.endDate;
}
