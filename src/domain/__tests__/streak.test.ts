import { describe, it, expect } from "vitest";
import { nightKey, streak, weekly, todayCount } from "../streak";
import type { SessionRecord } from "../timer";

// All tests inject tzOffsetMin = 0 (UTC) for predictability.
const TZ = 0;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** ts from date string "YYYY-MM-DDTHH:mm:ss" interpreted as UTC */
function utc(str: string): number {
  return new Date(str + "Z").getTime();
}

function makeRecord(startedAt: number, abandoned = false): SessionRecord {
  return {
    task: "Study",
    plannedMinutes: 25,
    focusedMinutes: 24,
    ghosts: 0,
    startedAt,
    endedAt: startedAt + 24 * 60_000,
    abandoned,
  };
}

// ---------------------------------------------------------------------------
// nightKey
// ---------------------------------------------------------------------------
describe("nightKey", () => {
  it("04:00 belongs to the same date", () => {
    // 04:00 UTC on 2024-01-10 → night key 2024-01-10
    expect(nightKey(utc("2024-01-10T04:00:00"), TZ)).toBe("2024-01-10");
  });

  it("03:59 belongs to the previous date", () => {
    // 03:59 UTC on 2024-01-10 → night key 2024-01-09
    expect(nightKey(utc("2024-01-10T03:59:59"), TZ)).toBe("2024-01-09");
  });

  it("midnight (00:00) belongs to the previous date", () => {
    // Midnight on 2024-01-10 → night key 2024-01-09
    expect(nightKey(utc("2024-01-10T00:00:00"), TZ)).toBe("2024-01-09");
  });

  it("23:00 belongs to the same date", () => {
    // 23:00 on 2024-01-10 → night key 2024-01-10
    expect(nightKey(utc("2024-01-10T23:00:00"), TZ)).toBe("2024-01-10");
  });

  it("exactly at boundary: 04:00:00 on the same day", () => {
    expect(nightKey(utc("2024-06-15T04:00:00"), TZ)).toBe("2024-06-15");
  });

  it("one second before boundary: 03:59:59 on previous night", () => {
    expect(nightKey(utc("2024-06-16T03:59:59"), TZ)).toBe("2024-06-15");
  });
});

// ---------------------------------------------------------------------------
// streak
// ---------------------------------------------------------------------------
describe("streak", () => {
  it("returns 0 when no completed records", () => {
    const now = utc("2024-01-15T10:00:00");
    expect(streak([], now, TZ)).toBe(0);
  });

  it("returns 0 when only abandoned records", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [makeRecord(utc("2024-01-15T05:00:00"), true)];
    expect(streak(records, now, TZ)).toBe(0);
  });

  it("returns 1 for a single completed session today", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [makeRecord(utc("2024-01-15T05:00:00"))];
    expect(streak(records, now, TZ)).toBe(1);
  });

  it("counts consecutive nights", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [
      makeRecord(utc("2024-01-13T05:00:00")),
      makeRecord(utc("2024-01-14T05:00:00")),
      makeRecord(utc("2024-01-15T05:00:00")),
    ];
    expect(streak(records, now, TZ)).toBe(3);
  });

  it("stops at a gap", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [
      makeRecord(utc("2024-01-13T05:00:00")), // gap on the 14th
      makeRecord(utc("2024-01-15T05:00:00")),
    ];
    expect(streak(records, now, TZ)).toBe(1);
  });

  it("counts from yesterday when today has no sessions yet", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [
      makeRecord(utc("2024-01-13T05:00:00")),
      makeRecord(utc("2024-01-14T05:00:00")),
      // no session on 2024-01-15 yet
    ];
    expect(streak(records, now, TZ)).toBe(2);
  });

  it("is order-independent", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [
      makeRecord(utc("2024-01-13T05:00:00")),
      makeRecord(utc("2024-01-14T05:00:00")),
      makeRecord(utc("2024-01-15T05:00:00")),
    ];
    const shuffled = [records[2], records[0], records[1]];
    expect(streak(shuffled, now, TZ)).toBe(streak(records, now, TZ));
  });

  it("late-night sessions (before 04:00) count toward the night they started", () => {
    // 01:00 on 2024-01-15 belongs to night 2024-01-14
    const now = utc("2024-01-15T10:00:00");
    const records = [
      makeRecord(utc("2024-01-15T01:00:00")), // night 2024-01-14
      makeRecord(utc("2024-01-15T05:00:00")), // night 2024-01-15
    ];
    expect(streak(records, now, TZ)).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// weekly
// ---------------------------------------------------------------------------
describe("weekly", () => {
  it("returns 7 entries", () => {
    const now = utc("2024-01-15T10:00:00");
    expect(weekly([], now, TZ)).toHaveLength(7);
  });

  it("zero-fills nights with no sessions", () => {
    const now = utc("2024-01-15T10:00:00");
    const result = weekly([], now, TZ);
    expect(result.every((r) => r.minutes === 0)).toBe(true);
  });

  it("sums focused minutes for each night", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [
      { ...makeRecord(utc("2024-01-15T05:00:00")), focusedMinutes: 24 },
      { ...makeRecord(utc("2024-01-15T06:00:00")), focusedMinutes: 48 },
    ];
    const result = weekly(records, now, TZ);
    const today = result.find((r) => r.key === "2024-01-15");
    expect(today?.minutes).toBeCloseTo(72);
  });

  it("excludes abandoned sessions", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [
      { ...makeRecord(utc("2024-01-15T05:00:00"), true), focusedMinutes: 24 },
    ];
    const result = weekly(records, now, TZ);
    const today = result.find((r) => r.key === "2024-01-15");
    expect(today?.minutes).toBe(0);
  });

  it("last entry is today, first is 6 nights ago", () => {
    const now = utc("2024-01-15T10:00:00");
    const result = weekly([], now, TZ);
    expect(result[6].key).toBe("2024-01-15");
    expect(result[0].key).toBe("2024-01-09");
  });
});

// ---------------------------------------------------------------------------
// todayCount
// ---------------------------------------------------------------------------
describe("todayCount", () => {
  it("counts only today's completed sessions", () => {
    const now = utc("2024-01-15T10:00:00");
    const records = [
      makeRecord(utc("2024-01-14T05:00:00")), // yesterday
      makeRecord(utc("2024-01-15T05:00:00")), // today
      makeRecord(utc("2024-01-15T06:00:00")), // today
      makeRecord(utc("2024-01-15T07:00:00"), true), // abandoned — not counted
    ];
    expect(todayCount(records, now, TZ)).toBe(2);
  });
});
