/**
 * Opening hours: the one source for the schema and for every sentence that
 * states them. Read from the live Google Business Profile on 2026-12-03:
 * 5:30 AM to 11:30 PM, except Friday, which closes at 5:30 PM. The site shows
 * what the profile shows; when the profile changes, change this file, then
 * the hand-typed hours in `src/content/services/after-hours-repairs.md`
 * (`src/utils/hours.test.ts` fails until both agree).
 *
 * Pure: no `astro:content` import, so it runs under plain node (and tests).
 */

export const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type Day = (typeof DAYS)[number];

/** 24-hour "HH:MM", as schema.org wants it. */
export type DayHours = { opens: string; closes: string };

const standardHours: DayHours = { opens: '05:30', closes: '23:30' };

const dayExceptions: Partial<Record<Day, DayHours>> = {
  Friday: { opens: '05:30', closes: '17:30' },
};

export function hoursFor(day: Day): DayHours {
  return dayExceptions[day] ?? standardHours;
}

/** "05:30" -> { time: "5:30", period: "AM" } */
export function clockParts(time: string): { time: string; period: 'AM' | 'PM' } {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { time: `${hour12}:${String(m).padStart(2, '0')}`, period };
}

/** "05:30" -> "5:30 AM" */
export function formatClock(time: string): string {
  const { time: t, period } = clockParts(time);
  return `${t} ${period}`;
}

/** schema.org OpeningHoursSpecification; days that share hours are grouped. */
export function openingHoursSpecification() {
  const groups = new Map<string, Day[]>();
  for (const day of DAYS) {
    const { opens, closes } = hoursFor(day);
    const key = `${opens}|${closes}`;
    groups.set(key, [...(groups.get(key) ?? []), day]);
  }
  return [...groups.entries()].map(([key, days]) => {
    const [opens, closes] = key.split('|');
    return {
      '@type': 'OpeningHoursSpecification' as const,
      dayOfWeek: days,
      opens,
      closes,
    };
  });
}

/** The hours of most days: "5:30 AM to 11:30 PM". */
export function standardHoursRange(): string {
  return `${formatClock(standardHours.opens)} to ${formatClock(standardHours.closes)}`;
}

/** The latest closing time of the week: "11:30 PM". */
export function latestClose(): string {
  return formatClock(standardHours.closes);
}

/**
 * The days that differ: "Fridays until 5:30 PM". Empty when every day is the
 * same. A day that also opens at a different time reads "Fridays 9:00 AM to 5:30 PM".
 */
export function dayExceptionNote(): string {
  return DAYS.filter((day) => dayExceptions[day])
    .map((day) => {
      const h = hoursFor(day);
      return h.opens === standardHours.opens
        ? `${day}s until ${formatClock(h.closes)}`
        : `${day}s ${formatClock(h.opens)} to ${formatClock(h.closes)}`;
    })
    .join(', ');
}

/** "5:30 AM to 11:30 PM (Fridays until 5:30 PM)" */
export function hoursSentence(): string {
  const note = dayExceptionNote();
  return note ? `${standardHoursRange()} (${note})` : standardHoursRange();
}

/** "open until 11:30 PM, Fridays until 5:30 PM" */
export function openUntilLine(): string {
  const note = dayExceptionNote();
  return note ? `open until ${latestClose()}, ${note}` : `open until ${latestClose()}, 7 days`;
}
