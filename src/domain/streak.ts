/**
 * streak.ts — night-key computation, streak counting, weekly stats.
 *
 * Pure TypeScript; no React, no three, no GSAP.
 * "Night" runs from 04:00 AM local to 03:59 AM the next day (R6.5).
 */

import type { SessionRecord } from "./timer";

// ---------------------------------------------------------------------------
// nightKey
// ---------------------------------------------------------------------------

/**
 * Returns the YYYY-MM-DD string for the "night" that contains `ts`.
 *
 * A night starts at 04:00 AM local time on day D and ends at 03:59 AM on D+1.
 * So a timestamp at 01:00 AM on day D+1 belongs to night D.
 *
 * Implementation: subtract 4 hours, then format the resulting local date.
 *
 * @param ts           Timestamp in ms (e.g. Date.now())
 * @param tzOffsetMin  Minutes west of UTC (e.g. new Date().getTimezoneOffset()).
 *                     Positive = behind UTC, negative = ahead.
 *                     Defaults to the runtime timezone when called without it,
 *                     but callers should always inject it for determinism.
 */
export function nightKey(ts: number, tzOffsetMin: number = new Date().getTimezoneOffset()): string {
  // Shift to local time: subtract offset minutes (positive = behind UTC)
  const localMs = ts - tzOffsetMin * 60_000;
  // Subtract 4 hours so the "day boundary" moves to 04:00
  const shiftedMs = localMs - 4 * 60 * 60 * 1000;
  const d = new Date(shiftedMs);
  // d is now a UTC date representing the local shifted time
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// ---------------------------------------------------------------------------
// streak
// ---------------------------------------------------------------------------

/**
 * Consecutive nights ending at today (or yesterday if today has no completed
 * sessions yet) that contain at least one completed session.
 *
 * Order of `records` does not matter.
 */
export function streak(records: SessionRecord[], now: number, tzOffsetMin?: number): number {
  const completed = records.filter((r) => !r.abandoned);
  if (completed.length === 0) return 0;

  // Build set of nights with >= 1 completed session
  const nights = new Set(completed.map((r) => nightKey(r.startedAt, tzOffsetMin)));

  const todayKey = nightKey(now, tzOffsetMin);
  const hasToday = nights.has(todayKey);

  // Start counting from today (if it has a session) or yesterday
  const startKey = hasToday ? todayKey : prevNight(todayKey);
  if (!nights.has(startKey)) return 0;

  let count = 0;
  let key = startKey;
  while (nights.has(key)) {
    count++;
    key = prevNight(key);
  }
  return count;
}

/** Returns the YYYY-MM-DD key for the night before `key`. */
function prevNight(key: string): string {
  const d = new Date(key + "T12:00:00Z"); // noon UTC to avoid DST edges
  d.setUTCDate(d.getUTCDate() - 1);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// ---------------------------------------------------------------------------
// weekly
// ---------------------------------------------------------------------------

/**
 * Returns focused minutes (sum of `focusedMinutes`) per nightKey for the
 * last 7 nights ending at today, zero-filled.
 *
 * Result is an array of `{ key: string; minutes: number }` in chronological
 * order, length 7.
 */
export function weekly(
  records: SessionRecord[],
  now: number,
  tzOffsetMin?: number
): Array<{ key: string; minutes: number }> {
  const todayKey = nightKey(now, tzOffsetMin);

  // Build the 7-night window
  const keys: string[] = [todayKey];
  for (let i = 1; i < 7; i++) {
    keys.unshift(prevNight(keys[0]));
  }

  // Sum focused minutes per night key (non-abandoned sessions only)
  const minutesByKey = new Map<string, number>();
  for (const r of records) {
    if (r.abandoned) continue;
    const k = nightKey(r.startedAt, tzOffsetMin);
    minutesByKey.set(k, (minutesByKey.get(k) ?? 0) + r.focusedMinutes);
  }

  return keys.map((key) => ({ key, minutes: minutesByKey.get(key) ?? 0 }));
}

// ---------------------------------------------------------------------------
// todayCount
// ---------------------------------------------------------------------------

/** Number of completed (non-abandoned) sessions in the current night. */
export function todayCount(records: SessionRecord[], now: number, tzOffsetMin?: number): number {
  const key = nightKey(now, tzOffsetMin);
  return records.filter((r) => !r.abandoned && nightKey(r.startedAt, tzOffsetMin) === key).length;
}
