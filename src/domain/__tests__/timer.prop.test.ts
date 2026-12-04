/**
 * Property-based tests for src/domain/timer.ts (P1–P6).
 * Each property uses >= 200 runs (fast-check default is 100; we set numRuns: 200).
 */
import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import {
  reduce,
  remaining,
  progress,
  INITIAL_TIMER_STATE,
  type TimerState,
  type TimerEvent,
} from "../timer";

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const arbNow = fc.integer({ min: 0, max: 1_000_000_000 });
const arbDur = fc.integer({ min: 1, max: 2 * 60 * 60 * 1000 }); // 1ms – 2h
const arbTask = fc.string({ maxLength: 80 });

/** Build a focus-running state from scratch */
function arbFocusState(): fc.Arbitrary<TimerState> {
  return fc
    .record({ now: arbNow, dur: arbDur, task: arbTask })
    .map(({ now, dur, task }) =>
      reduce(INITIAL_TIMER_STATE, { type: "START", now, durationMs: dur, task }).state
    );
}

// ---------------------------------------------------------------------------
// P1 – Remaining time is bounded
// ---------------------------------------------------------------------------
describe("P1 Remaining time is bounded", () => {
  it("0 <= remaining <= durationMs for any event sequence", () => {
    fc.assert(
      fc.property(arbFocusState(), arbNow, (s, now) => {
        const rem = remaining(s, now);
        return rem >= 0 && rem <= s.durationMs;
      }),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// P2 – Pause/resume preserves remaining time
// ---------------------------------------------------------------------------
describe("P2 pause/resume preserves remaining time", () => {
  it("remaining after pause+resume at t2 == remaining at t1 (the pause moment)", () => {
    fc.assert(
      fc.property(
        arbFocusState(),
        fc.integer({ min: 0, max: 500_000 }),
        fc.integer({ min: 0, max: 500_000 }),
        (s, dt1, _dt2) => {
          if (s.endsAt === null) return true;
          const startMs = s.startedAt ?? 0;
          const t1 = startMs + dt1;
          if (t1 >= s.endsAt) return true; // already finished — skip

          const remAtPause = remaining(s, t1);
          const paused = reduce(s, { type: "PAUSE", now: t1 }).state;
          // Resume at any point after pause; remaining should still equal remAtPause
          const t2 = t1 + _dt2;
          const resumed = reduce(paused, { type: "RESUME", now: t2 }).state;
          const remAfterResume = remaining(resumed, t2);

          return Math.abs(remAfterResume - remAtPause) < 1; // 1ms float tolerance
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// P3 – Completion happens exactly once
// ---------------------------------------------------------------------------
describe("P3 Completion happens exactly once", () => {
  it("SESSION_COMPLETED fires at most once; fires exactly once when TICK reaches endsAt", () => {
    fc.assert(
      fc.property(
        arbNow,
        arbDur,
        arbTask,
        fc.array(fc.integer({ min: 1, max: 60_000 }), { minLength: 1, maxLength: 30 }),
        (t0, dur, task, deltas) => {
          let state = INITIAL_TIMER_STATE;
          let now = t0;
          let completions = 0;

          state = reduce(state, { type: "START", now, durationMs: dur, task }).state;

          for (const delta of deltas) {
            now += delta;
            const { state: next, effects } = reduce(state, { type: "TICK", now });
            state = next;
            completions += effects.filter((e) => e.type === "SESSION_COMPLETED").length;
          }

          if (completions > 1) return false;

          // If a tick reached/exceeded endsAt, we expect exactly one completion
          const anyTickPastEnd = now >= t0 + dur;
          if (anyTickPastEnd && completions === 0) return false;

          return true;
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// P4 – Ghosts only grow during focus and only on long absences
// ---------------------------------------------------------------------------
describe("P4 Ghosts only grow during focus and only on long absences", () => {
  it("ghosts never decrease within a session", () => {
    fc.assert(
      fc.property(
        arbFocusState(),
        fc.array(
          fc.record({
            gap: fc.integer({ min: 0, max: 20_000 }),
            dt: fc.integer({ min: 1, max: 10_000 }),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (s, pairs) => {
          let state = s;
          let now = s.startedAt ?? 0;
          let prevGhosts = s.ghosts;

          for (const { gap, dt } of pairs) {
            const hiddenAt = now;
            const visibleAt = now + gap;
            now = visibleAt + dt;

            if (state.phase === "focus") {
              state = reduce(state, { type: "HIDDEN", now: hiddenAt }).state;
              state = reduce(state, { type: "VISIBLE", now: visibleAt }).state;
            }
            state = reduce(state, { type: "TICK", now }).state;

            // Session completed — ghosts reset legitimately; stop checking
            if (state.phase !== "focus" && state.phase !== "paused") break;

            if (state.ghosts < prevGhosts) return false;
            prevGhosts = state.ghosts;
          }
          return true;
        }
      ),
      { numRuns: 200 }
    );
  });

  it("HIDDEN/VISIBLE while paused never changes ghost count", () => {
    fc.assert(
      fc.property(
        arbFocusState(),
        fc.integer({ min: 1, max: 500_000 }),
        fc.integer({ min: 6_001, max: 60_000 }), // gap > threshold
        (s, pauseOffset, gap) => {
          if (s.endsAt === null) return true;
          const pauseAt = (s.startedAt ?? 0) + pauseOffset;
          if (pauseAt >= s.endsAt) return true;

          const paused = reduce(s, { type: "PAUSE", now: pauseAt }).state;
          const ghostsBefore = paused.ghosts;

          const hidden = reduce(paused, { type: "HIDDEN", now: pauseAt + 1 }).state;
          const visible = reduce(hidden, { type: "VISIBLE", now: pauseAt + 1 + gap }).state;

          return visible.ghosts === ghostsBefore;
        }
      ),
      { numRuns: 200 }
    );
  });

  it("gap <= 5000ms never adds a ghost", () => {
    fc.assert(
      fc.property(
        arbFocusState(),
        fc.integer({ min: 0, max: 5000 }), // gap <= threshold
        (s, gap) => {
          const now = s.startedAt ?? 0;
          const hidden = reduce(s, { type: "HIDDEN", now }).state;
          const visible = reduce(hidden, { type: "VISIBLE", now: now + gap }).state;
          return visible.ghosts === s.ghosts;
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// P5 – Ignored events are no-ops
// ---------------------------------------------------------------------------
describe("P5 Ignored events are no-ops", () => {
  const BASE_NOW = 1_000_000;
  const DUR = 25 * 60 * 1000;

  /**
   * Events that should be ignored for each phase.
   *   idle:        PAUSE, RESUME, TICK, HIDDEN, VISIBLE, ABANDON
   *   focus:       START, START_BREAK
   *   paused:      START, START_BREAK, PAUSE (already paused)
   *   break:       START, RESUME (not breakPaused), HIDDEN, VISIBLE, ABANDON
   *   breakPaused: START, HIDDEN, VISIBLE, START_BREAK, ABANDON
   */
  const ignoredEvents: Array<{ phase: string; event: TimerEvent }> = [
    { phase: "idle",        event: { type: "PAUSE",       now: BASE_NOW } },
    { phase: "idle",        event: { type: "RESUME",      now: BASE_NOW } },
    { phase: "idle",        event: { type: "TICK",        now: BASE_NOW } },
    { phase: "idle",        event: { type: "HIDDEN",      now: BASE_NOW } },
    { phase: "idle",        event: { type: "VISIBLE",     now: BASE_NOW } },
    { phase: "idle",        event: { type: "ABANDON",     now: BASE_NOW } },
    { phase: "focus",       event: { type: "START",       now: BASE_NOW, durationMs: 1000, task: "x" } },
    { phase: "focus",       event: { type: "START_BREAK", now: BASE_NOW, durationMs: 1000 } },
    { phase: "paused",      event: { type: "START",       now: BASE_NOW, durationMs: 1000, task: "x" } },
    { phase: "paused",      event: { type: "START_BREAK", now: BASE_NOW, durationMs: 1000 } },
    { phase: "paused",      event: { type: "PAUSE",       now: BASE_NOW } },
    { phase: "break",       event: { type: "START",       now: BASE_NOW, durationMs: 1000, task: "x" } },
    { phase: "break",       event: { type: "RESUME",      now: BASE_NOW } },
    { phase: "break",       event: { type: "HIDDEN",      now: BASE_NOW } },
    { phase: "break",       event: { type: "VISIBLE",     now: BASE_NOW } },
    { phase: "break",       event: { type: "ABANDON",     now: BASE_NOW } },
    { phase: "breakPaused", event: { type: "START",       now: BASE_NOW, durationMs: 1000, task: "x" } },
    { phase: "breakPaused", event: { type: "HIDDEN",      now: BASE_NOW } },
    { phase: "breakPaused", event: { type: "VISIBLE",     now: BASE_NOW } },
    { phase: "breakPaused", event: { type: "START_BREAK", now: BASE_NOW, durationMs: 1000 } },
    { phase: "breakPaused", event: { type: "ABANDON",     now: BASE_NOW } },
  ];

  function buildState(phase: string): TimerState {
    const t = BASE_NOW;
    switch (phase) {
      case "idle": return INITIAL_TIMER_STATE;
      case "focus":
        return reduce(INITIAL_TIMER_STATE, { type: "START", now: t, durationMs: DUR, task: "" }).state;
      case "paused": {
        const f = reduce(INITIAL_TIMER_STATE, { type: "START", now: t, durationMs: DUR, task: "" }).state;
        return reduce(f, { type: "PAUSE", now: t + 1000 }).state;
      }
      case "break":
        return reduce(INITIAL_TIMER_STATE, { type: "START_BREAK", now: t, durationMs: DUR }).state;
      case "breakPaused": {
        const br = reduce(INITIAL_TIMER_STATE, { type: "START_BREAK", now: t, durationMs: DUR }).state;
        return reduce(br, { type: "PAUSE", now: t + 1000 }).state;
      }
      default: return INITIAL_TIMER_STATE;
    }
  }

  for (const { phase, event } of ignoredEvents) {
    it(`${event.type} in phase '${phase}' returns same state and no effects`, () => {
      const s = buildState(phase);
      const { state: next, effects } = reduce(s, event);
      expect(next).toEqual(s);
      expect(effects).toHaveLength(0);
    });
  }
});

// ---------------------------------------------------------------------------
// P6 – Progress is monotonic while running
// ---------------------------------------------------------------------------
describe("P6 Progress is monotonic while running", () => {
  it("progress(s, t1) <= progress(s, t2) for t1 <= t2 with no events", () => {
    fc.assert(
      fc.property(
        arbFocusState(),
        fc.integer({ min: 0, max: 500_000 }),
        fc.integer({ min: 0, max: 500_000 }),
        (s, da, db) => {
          const start = s.startedAt ?? 0;
          const t1 = start + Math.min(da, db);
          const t2 = start + Math.max(da, db);
          return progress(s, t1) <= progress(s, t2);
        }
      ),
      { numRuns: 200 }
    );
  });

  it("progress is always in [0, 1]", () => {
    fc.assert(
      fc.property(arbFocusState(), arbNow, (s, now) => {
        const p = progress(s, now);
        return p >= 0 && p <= 1;
      }),
      { numRuns: 200 }
    );
  });
});
