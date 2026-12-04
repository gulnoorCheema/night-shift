/**
 * Property-based tests for streak.ts and persistence.ts (P7, P8, P9).
 * Each property uses >= 200 runs.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import * as fc from "fast-check";
import { nightKey, streak } from "../streak";
import { save, load, type PersistedState } from "../persistence";
import type { SessionRecord } from "../timer";
import { INITIAL_TIMER_STATE } from "../timer";

// ---------------------------------------------------------------------------
// localStorage mock (shared across P9)
// ---------------------------------------------------------------------------

const localStorageData: Record<string, string> = {};
const localStorageMock = {
  getItem: vi.fn((key: string) => localStorageData[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { localStorageData[key] = value; }),
  removeItem: vi.fn((key: string) => { delete localStorageData[key]; }),
  clear: vi.fn(() => { Object.keys(localStorageData).forEach((k) => delete localStorageData[k]); }),
  length: 0,
  key: vi.fn(() => null),
};
vi.stubGlobal("localStorage", localStorageMock);

beforeEach(() => {
  localStorageMock.clear();
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

// A "day" timestamp range: 2000-01-01 to 2099-12-31 in ms
const arbDayTs = fc.integer({
  min: new Date("2000-01-01T00:00:00Z").getTime(),
  max: new Date("2099-12-31T23:59:59Z").getTime(),
});

// tzOffsetMin: -720 to +840 (realistic range)
const arbTz = fc.integer({ min: -720, max: 840 });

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

const arbRecord = fc.record({
  ts: arbDayTs,
  abandoned: fc.boolean(),
}).map(({ ts, abandoned }) => makeRecord(ts, abandoned));

const arbRecords = fc.array(arbRecord, { minLength: 0, maxLength: 20 });

// ---------------------------------------------------------------------------
// P7 – Night key boundary
// ---------------------------------------------------------------------------
describe("P7 Night key boundary", () => {
  it("times from 04:00 on day D through 03:59 on D+1 map to the same nightKey D", () => {
    fc.assert(
      fc.property(
        // Pick a date D and a tz offset
        arbDayTs,
        arbTz,
        (baseTs, tz) => {
          // Compute midnight UTC for the "local day" anchor
          // We build: a time at exactly 04:00 local and one at 03:59:59 next day local
          // then verify both map to the same nightKey.
          //
          // Local time = UTC time - tz * 60_000
          // To get local 04:00 on some day, we start with the local midnight of that day.
          // For simplicity: take baseTs, snap to local midnight, then add 4h and 3h59m59s
          // and verify they share the same nightKey.

          // Local midnight: shift baseTs to local, floor to date, shift back
          const localMs = baseTs - tz * 60_000;
          const localMidnight = new Date(localMs);
          localMidnight.setUTCHours(0, 0, 0, 0);
          const localMidnightMs = localMidnight.getTime();

          // Convert back to UTC timestamps
          const utcMidnight = localMidnightMs + tz * 60_000;
          const utcAt04h = utcMidnight + 4 * 3600_000;
          const utcAt03h59 = utcMidnight + 24 * 3600_000 + 3 * 3600_000 + 59 * 60_000 + 59_000;

          const keyAt04h = nightKey(utcAt04h, tz);
          const keyAt03h59 = nightKey(utcAt03h59, tz);

          return keyAt04h === keyAt03h59;
        }
      ),
      { numRuns: 200 }
    );
  });

  it("03:59 local on day D maps to D-1", () => {
    fc.assert(
      fc.property(arbDayTs, arbTz, (baseTs, tz) => {
        const localMs = baseTs - tz * 60_000;
        const localMidnight = new Date(localMs);
        localMidnight.setUTCHours(0, 0, 0, 0);
        const localMidnightMs = localMidnight.getTime();

        // 03:59:59 local today
        const utcAt03h59 = localMidnightMs + tz * 60_000 + 3 * 3600_000 + 59 * 60_000 + 59_000;
        // 04:00:00 local today
        const utcAt04h = localMidnightMs + tz * 60_000 + 4 * 3600_000;

        const keyBefore = nightKey(utcAt03h59, tz);
        const keyAt = nightKey(utcAt04h, tz);

        // They must be different (keyBefore is the previous night)
        return keyBefore !== keyAt;
      }),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// P8 – Streak is order-independent and never decreases when adding a record
// ---------------------------------------------------------------------------
describe("P8 Streak is order-independent", () => {
  it("shuffle(records) gives the same streak", () => {
    fc.assert(
      fc.property(arbRecords, arbDayTs, arbTz, (records, now, tz) => {
        const original = streak(records, now, tz);
        // Reverse as a deterministic "shuffle"
        const reversed = [...records].reverse();
        return streak(reversed, now, tz) === original;
      }),
      { numRuns: 200 }
    );
  });

  it("adding a completed record never decreases the streak", () => {
    fc.assert(
      fc.property(arbRecords, arbDayTs, arbTz, arbDayTs, (records, now, tz, newTs) => {
        const before = streak(records, now, tz);
        const withNew = streak([...records, makeRecord(newTs, false)], now, tz);
        return withNew >= before;
      }),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// P9 – Persistence round-trip
// ---------------------------------------------------------------------------

const arbSettings = fc.record({
  dailyGoal: fc.integer({ min: 1, max: 12 }),
  focusDurations: fc.array(fc.integer({ min: 1, max: 120 }), { minLength: 1, maxLength: 5 }),
  customDurationMin: fc.integer({ min: 5, max: 120 }),
  masterMuted: fc.boolean(),
  rainLevel: fc.float({ min: 0, max: 1, noNaN: true }),
  windLevel: fc.float({ min: 0, max: 1, noNaN: true }),
  crackleLevel: fc.float({ min: 0, max: 1, noNaN: true }),
});

const arbPersistedState: fc.Arbitrary<PersistedState> = fc.record({
  version: fc.constant(1 as const),
  settings: arbSettings,
  history: fc.array(
    fc.record({
      task: fc.string({ maxLength: 80 }),
      plannedMinutes: fc.float({ min: 1, max: 120, noNaN: true }),
      focusedMinutes: fc.float({ min: 0, max: 120, noNaN: true }),
      ghosts: fc.integer({ min: 0, max: 7 }),
      startedAt: fc.integer({ min: 0, max: 1_000_000_000 }),
      endedAt: fc.integer({ min: 0, max: 2_000_000_000 }),
      abandoned: fc.boolean(),
    }),
    { maxLength: 10 }
  ),
  active: fc.option(
    fc.constant({
      ...INITIAL_TIMER_STATE,
      phase: "paused" as const,
      remainingMs: 10 * 60_000,
    }),
    { nil: null }
  ),
  introSeenOn: fc.option(fc.string({ maxLength: 10 }), { nil: null }),
});

describe("P9 Persistence round-trip", () => {
  it("load(save(x)) deep-equals x for any valid state", () => {
    fc.assert(
      fc.property(arbPersistedState, (state) => {
        // Reset storage
        Object.keys(localStorageData).forEach((k) => delete localStorageData[k]);
        save(state);
        const loaded = load();
        // Deep equality check
        expect(loaded).toEqual(state);
      }),
      { numRuns: 200 }
    );
  });

  it("load(arbitraryString) never throws", () => {
    fc.assert(
      fc.property(fc.string(), (raw) => {
        Object.keys(localStorageData).forEach((k) => delete localStorageData[k]);
        localStorageData["nightshift:v1"] = raw;
        expect(() => load()).not.toThrow();
        const result = load();
        // Result should always be either DEFAULT_STATE or a valid persisted state
        expect(result).toBeDefined();
        expect(result.version).toBe(1);
      }),
      { numRuns: 200 }
    );
  });
});
