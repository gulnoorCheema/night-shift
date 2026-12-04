import { describe, it, expect } from "vitest";
import {
  reduce,
  remaining,
  progress,
  INITIAL_TIMER_STATE,
  type TimerState,
} from "../timer";

const T = 1_000_000; // arbitrary base "now" ms
const DUR = 25 * 60 * 1000; // 25 min in ms
const BREAK_DUR = 5 * 60 * 1000;

function startFocus(now = T, dur = DUR, task = "Study"): TimerState {
  return reduce(INITIAL_TIMER_STATE, { type: "START", now, durationMs: dur, task }).state;
}

// ---------------------------------------------------------------------------
// START
// ---------------------------------------------------------------------------
describe("START", () => {
  it("transitions idle -> focus", () => {
    const { state, effects } = reduce(INITIAL_TIMER_STATE, {
      type: "START",
      now: T,
      durationMs: DUR,
      task: "Study",
    });
    expect(state.phase).toBe("focus");
    expect(state.endsAt).toBe(T + DUR);
    expect(state.startedAt).toBe(T);
    expect(state.ghosts).toBe(0);
    expect(effects).toHaveLength(0);
  });

  it("is a no-op during focus", () => {
    const s = startFocus();
    const { state } = reduce(s, { type: "START", now: T + 100, durationMs: DUR, task: "X" });
    expect(state.phase).toBe("focus");
    expect(state.startedAt).toBe(T); // unchanged
  });

  it("is a no-op during paused", () => {
    const s = startFocus();
    const paused = reduce(s, { type: "PAUSE", now: T + 100 }).state;
    const { state } = reduce(paused, { type: "START", now: T + 200, durationMs: DUR, task: "X" });
    expect(state.phase).toBe("paused");
  });
});

// ---------------------------------------------------------------------------
// PAUSE
// ---------------------------------------------------------------------------
describe("PAUSE", () => {
  it("focus -> paused, freezes remaining", () => {
    const s = startFocus();
    const halfway = T + DUR / 2;
    const { state } = reduce(s, { type: "PAUSE", now: halfway });
    expect(state.phase).toBe("paused");
    expect(state.endsAt).toBeNull();
    expect(state.remainingMs).toBe(DUR / 2);
  });

  it("break -> breakPaused", () => {
    const breakState = reduce(INITIAL_TIMER_STATE, {
      type: "START_BREAK",
      now: T,
      durationMs: BREAK_DUR,
    }).state;
    const { state } = reduce(breakState, { type: "PAUSE", now: T + 60_000 });
    expect(state.phase).toBe("breakPaused");
    expect(state.remainingMs).toBe(BREAK_DUR - 60_000);
  });

  it("is a no-op while idle", () => {
    const { state } = reduce(INITIAL_TIMER_STATE, { type: "PAUSE", now: T });
    expect(state.phase).toBe("idle");
  });

  it("is a no-op while already paused", () => {
    const s = startFocus();
    const paused = reduce(s, { type: "PAUSE", now: T + 1000 }).state;
    const { state } = reduce(paused, { type: "PAUSE", now: T + 2000 });
    expect(state.remainingMs).toBe(paused.remainingMs); // unchanged
  });
});

// ---------------------------------------------------------------------------
// RESUME
// ---------------------------------------------------------------------------
describe("RESUME", () => {
  it("paused -> focus, recalculates endsAt", () => {
    const s = startFocus();
    const paused = reduce(s, { type: "PAUSE", now: T + 1000 }).state;
    const resumed = reduce(paused, { type: "RESUME", now: T + 5000 }).state;
    expect(resumed.phase).toBe("focus");
    expect(resumed.endsAt).toBe(T + 5000 + paused.remainingMs);
  });

  it("breakPaused -> break", () => {
    const br = reduce(INITIAL_TIMER_STATE, {
      type: "START_BREAK",
      now: T,
      durationMs: BREAK_DUR,
    }).state;
    const bp = reduce(br, { type: "PAUSE", now: T + 60_000 }).state;
    const resumed = reduce(bp, { type: "RESUME", now: T + 90_000 }).state;
    expect(resumed.phase).toBe("break");
    expect(resumed.endsAt).toBe(T + 90_000 + bp.remainingMs);
  });

  it("is a no-op while already running", () => {
    const s = startFocus();
    const { state } = reduce(s, { type: "RESUME", now: T + 100 });
    expect(state.phase).toBe("focus");
    expect(state.endsAt).toBe(s.endsAt);
  });
});

// ---------------------------------------------------------------------------
// TICK — focus
// ---------------------------------------------------------------------------
describe("TICK in focus", () => {
  it("before endsAt: no-op", () => {
    const s = startFocus();
    const { state, effects } = reduce(s, { type: "TICK", now: T + 1000 });
    expect(state.phase).toBe("focus");
    expect(effects).toHaveLength(0);
  });

  it("at endsAt: SESSION_COMPLETED and resets to idle", () => {
    const s = startFocus();
    const { state, effects } = reduce(s, { type: "TICK", now: T + DUR });
    expect(state.phase).toBe("idle");
    expect(effects).toHaveLength(1);
    expect(effects[0].type).toBe("SESSION_COMPLETED");
  });

  it("after endsAt: same completion", () => {
    const s = startFocus();
    const { effects } = reduce(s, { type: "TICK", now: T + DUR + 5000 });
    expect(effects[0].type).toBe("SESSION_COMPLETED");
  });

  it("completed record has correct fields", () => {
    const s = startFocus(T, DUR, "Essay");
    const { effects } = reduce(s, { type: "TICK", now: T + DUR });
    expect(effects[0].type).toBe("SESSION_COMPLETED");
    if (effects[0].type === "SESSION_COMPLETED") {
      const rec = effects[0].record;
      expect(rec.task).toBe("Essay");
      expect(rec.abandoned).toBe(false);
      expect(rec.ghosts).toBe(0);
      expect(rec.plannedMinutes).toBeCloseTo(25);
    }
  });
});

// ---------------------------------------------------------------------------
// TICK — break
// ---------------------------------------------------------------------------
describe("TICK in break", () => {
  it("before endsAt: no-op", () => {
    const br = reduce(INITIAL_TIMER_STATE, {
      type: "START_BREAK",
      now: T,
      durationMs: BREAK_DUR,
    }).state;
    const { state, effects } = reduce(br, { type: "TICK", now: T + 1000 });
    expect(state.phase).toBe("break");
    expect(effects).toHaveLength(0);
  });

  it("at endsAt: BREAK_ENDED and resets to idle", () => {
    const br = reduce(INITIAL_TIMER_STATE, {
      type: "START_BREAK",
      now: T,
      durationMs: BREAK_DUR,
    }).state;
    const { state, effects } = reduce(br, { type: "TICK", now: T + BREAK_DUR });
    expect(state.phase).toBe("idle");
    expect(effects).toHaveLength(1);
    expect(effects[0].type).toBe("BREAK_ENDED");
  });
});

// ---------------------------------------------------------------------------
// HIDDEN / VISIBLE
// ---------------------------------------------------------------------------
describe("HIDDEN / VISIBLE", () => {
  it("HIDDEN during focus sets hiddenSince", () => {
    const s = startFocus();
    const { state } = reduce(s, { type: "HIDDEN", now: T + 1000 });
    expect(state.hiddenSince).toBe(T + 1000);
  });

  it("VISIBLE after > 5000ms adds a ghost", () => {
    const s = startFocus();
    const hidden = reduce(s, { type: "HIDDEN", now: T }).state;
    const { state, effects } = reduce(hidden, { type: "VISIBLE", now: T + 6000 });
    expect(state.ghosts).toBe(1);
    expect(effects[0].type).toBe("GHOST_ARRIVED");
  });

  it("VISIBLE after <= 5000ms does not add a ghost", () => {
    const s = startFocus();
    const hidden = reduce(s, { type: "HIDDEN", now: T }).state;
    const { state, effects } = reduce(hidden, { type: "VISIBLE", now: T + 5000 });
    expect(state.ghosts).toBe(0);
    expect(effects).toHaveLength(0);
  });

  it("HIDDEN is no-op while paused", () => {
    const s = startFocus();
    const paused = reduce(s, { type: "PAUSE", now: T + 100 }).state;
    const { state } = reduce(paused, { type: "HIDDEN", now: T + 200 });
    expect(state.hiddenSince).toBeNull();
  });

  it("VISIBLE is no-op while paused", () => {
    const s = startFocus();
    const paused = reduce(s, { type: "PAUSE", now: T + 100 }).state;
    const { state, effects } = reduce(paused, { type: "VISIBLE", now: T + 200 });
    expect(state.ghosts).toBe(0);
    expect(effects).toHaveLength(0);
  });

  it("ghosts accumulate across multiple hide/show cycles", () => {
    let s = startFocus();
    for (let i = 0; i < 3; i++) {
      s = reduce(s, { type: "HIDDEN", now: T + i * 10_000 }).state;
      s = reduce(s, { type: "VISIBLE", now: T + i * 10_000 + 6000 }).state;
    }
    expect(s.ghosts).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// START_BREAK
// ---------------------------------------------------------------------------
describe("START_BREAK", () => {
  it("idle -> break", () => {
    const { state } = reduce(INITIAL_TIMER_STATE, {
      type: "START_BREAK",
      now: T,
      durationMs: BREAK_DUR,
    });
    expect(state.phase).toBe("break");
    expect(state.endsAt).toBe(T + BREAK_DUR);
  });

  it("is a no-op while in focus", () => {
    const s = startFocus();
    const { state } = reduce(s, { type: "START_BREAK", now: T + 100, durationMs: BREAK_DUR });
    expect(state.phase).toBe("focus");
  });
});

// ---------------------------------------------------------------------------
// ABANDON
// ---------------------------------------------------------------------------
describe("ABANDON", () => {
  it("focus -> idle with SESSION_ABANDONED effect", () => {
    const s = startFocus();
    const { state, effects } = reduce(s, { type: "ABANDON", now: T + 60_000 });
    expect(state.phase).toBe("idle");
    expect(effects[0].type).toBe("SESSION_ABANDONED");
    if (effects[0].type === "SESSION_ABANDONED") {
      expect(effects[0].record.abandoned).toBe(true);
    }
  });

  it("paused -> idle with SESSION_ABANDONED effect", () => {
    const s = startFocus();
    const paused = reduce(s, { type: "PAUSE", now: T + 1000 }).state;
    const { state, effects } = reduce(paused, { type: "ABANDON", now: T + 2000 });
    expect(state.phase).toBe("idle");
    expect(effects[0].type).toBe("SESSION_ABANDONED");
  });

  it("is a no-op while idle", () => {
    const { state, effects } = reduce(INITIAL_TIMER_STATE, { type: "ABANDON", now: T });
    expect(state.phase).toBe("idle");
    expect(effects).toHaveLength(0);
  });

  it("is a no-op while in break", () => {
    const br = reduce(INITIAL_TIMER_STATE, {
      type: "START_BREAK",
      now: T,
      durationMs: BREAK_DUR,
    }).state;
    const { state, effects } = reduce(br, { type: "ABANDON", now: T + 1000 });
    expect(state.phase).toBe("break");
    expect(effects).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// remaining() and progress() selectors
// ---------------------------------------------------------------------------
describe("remaining()", () => {
  it("while running returns endsAt - now", () => {
    const s = startFocus(T, DUR);
    expect(remaining(s, T + 60_000)).toBe(DUR - 60_000);
  });

  it("while paused returns remainingMs", () => {
    const s = startFocus(T, DUR);
    const paused = reduce(s, { type: "PAUSE", now: T + 60_000 }).state;
    expect(remaining(paused, T + 999_999)).toBe(DUR - 60_000);
  });

  it("clamps to 0 past endsAt", () => {
    const s = startFocus(T, DUR);
    expect(remaining(s, T + DUR + 10_000)).toBe(0);
  });
});

describe("progress()", () => {
  it("is 0 at start", () => {
    const s = startFocus(T, DUR);
    expect(progress(s, T)).toBe(0);
  });

  it("is 0.5 halfway through", () => {
    const s = startFocus(T, DUR);
    expect(progress(s, T + DUR / 2)).toBeCloseTo(0.5);
  });

  it("is 1 at or after endsAt", () => {
    const s = startFocus(T, DUR);
    expect(progress(s, T + DUR)).toBe(1);
    expect(progress(s, T + DUR + 10_000)).toBe(1);
  });

  it("returns 0 when durationMs is 0", () => {
    const s = { ...INITIAL_TIMER_STATE, durationMs: 0 };
    expect(progress(s, T)).toBe(0);
  });
});
