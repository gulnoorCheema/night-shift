/**
 * timer.ts — focus/break state machine
 *
 * Pure TypeScript; no React, no three, no GSAP.
 * Time is always injected via `now: number` (ms since epoch).
 * The timer is driven by timestamps, not intervals.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Phase = "idle" | "focus" | "paused" | "break" | "breakPaused";

export interface TimerState {
  phase: Phase;
  durationMs: number;
  endsAt: number | null;
  remainingMs: number;
  ghosts: number;
  hiddenSince: number | null;
  startedAt: number | null;
  task: string;
}

export type TimerEvent =
  | { type: "START"; now: number; durationMs: number; task: string }
  | { type: "PAUSE"; now: number }
  | { type: "RESUME"; now: number }
  | { type: "TICK"; now: number }
  | { type: "HIDDEN"; now: number }
  | { type: "VISIBLE"; now: number }
  | { type: "START_BREAK"; now: number; durationMs: number }
  | { type: "ABANDON"; now: number };

export interface SessionRecord {
  task: string;
  plannedMinutes: number;
  focusedMinutes: number;
  ghosts: number;
  startedAt: number;
  endedAt: number;
  abandoned: boolean;
}

export type Effect =
  | { type: "SESSION_COMPLETED"; record: SessionRecord }
  | { type: "SESSION_ABANDONED"; record: SessionRecord }
  | { type: "GHOST_ARRIVED"; count: number }
  | { type: "BREAK_ENDED" };

export interface ReduceResult {
  state: TimerState;
  effects: Effect[];
}

// ---------------------------------------------------------------------------
// Initial state
// ---------------------------------------------------------------------------

export const INITIAL_TIMER_STATE: TimerState = {
  phase: "idle",
  durationMs: 25 * 60 * 1000,
  endsAt: null,
  remainingMs: 25 * 60 * 1000,
  ghosts: 0,
  hiddenSince: null,
  startedAt: null,
  task: "",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const GHOST_THRESHOLD_MS = 5000;

function noop(state: TimerState): ReduceResult {
  return { state, effects: [] };
}

function buildRecord(
  state: TimerState,
  now: number,
  abandoned: boolean
): SessionRecord {
  const startedAt = state.startedAt ?? now;
  return {
    task: state.task || "Untitled study",
    plannedMinutes: state.durationMs / 60000,
    focusedMinutes: (now - startedAt) / 60000,
    ghosts: state.ghosts,
    startedAt,
    endedAt: now,
    abandoned,
  };
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

export function reduce(s: TimerState, e: TimerEvent): ReduceResult {
  switch (e.type) {
    // ------------------------------------------------------------------ START
    case "START": {
      if (s.phase !== "idle") return noop(s);
      const state: TimerState = {
        ...s,
        phase: "focus",
        durationMs: e.durationMs,
        endsAt: e.now + e.durationMs,
        remainingMs: e.durationMs,
        ghosts: 0,
        hiddenSince: null,
        startedAt: e.now,
        task: e.task,
      };
      return { state, effects: [] };
    }

    // ----------------------------------------------------------------- PAUSE
    case "PAUSE": {
      if (s.phase === "focus") {
        const rem = Math.max(0, (s.endsAt ?? e.now) - e.now);
        const state: TimerState = {
          ...s,
          phase: "paused",
          endsAt: null,
          remainingMs: rem,
        };
        return { state, effects: [] };
      }
      if (s.phase === "break") {
        const rem = Math.max(0, (s.endsAt ?? e.now) - e.now);
        const state: TimerState = {
          ...s,
          phase: "breakPaused",
          endsAt: null,
          remainingMs: rem,
        };
        return { state, effects: [] };
      }
      return noop(s);
    }

    // ---------------------------------------------------------------- RESUME
    case "RESUME": {
      if (s.phase === "paused") {
        const state: TimerState = {
          ...s,
          phase: "focus",
          endsAt: e.now + s.remainingMs,
        };
        return { state, effects: [] };
      }
      if (s.phase === "breakPaused") {
        const state: TimerState = {
          ...s,
          phase: "break",
          endsAt: e.now + s.remainingMs,
        };
        return { state, effects: [] };
      }
      return noop(s);
    }

    // ------------------------------------------------------------------ TICK
    case "TICK": {
      if (s.phase === "focus") {
        if (s.endsAt !== null && e.now >= s.endsAt) {
          const record = buildRecord(s, e.now, false);
          const state: TimerState = {
            ...INITIAL_TIMER_STATE,
            durationMs: s.durationMs,
            task: s.task,
          };
          return {
            state,
            effects: [{ type: "SESSION_COMPLETED", record }],
          };
        }
        return noop(s);
      }
      if (s.phase === "break") {
        if (s.endsAt !== null && e.now >= s.endsAt) {
          const state: TimerState = {
            ...INITIAL_TIMER_STATE,
            durationMs: s.durationMs,
            task: s.task,
          };
          return { state, effects: [{ type: "BREAK_ENDED" }] };
        }
        return noop(s);
      }
      return noop(s);
    }

    // --------------------------------------------------------------- HIDDEN
    case "HIDDEN": {
      if (s.phase !== "focus") return noop(s);
      const state: TimerState = { ...s, hiddenSince: e.now };
      return { state, effects: [] };
    }

    // -------------------------------------------------------------- VISIBLE
    case "VISIBLE": {
      if (s.phase !== "focus") return noop(s);
      if (s.hiddenSince === null) return noop(s);
      const gap = e.now - s.hiddenSince;
      const state: TimerState = { ...s, hiddenSince: null };
      if (gap > GHOST_THRESHOLD_MS) {
        const newGhosts = s.ghosts + 1;
        return {
          state: { ...state, ghosts: newGhosts },
          effects: [{ type: "GHOST_ARRIVED", count: newGhosts }],
        };
      }
      return { state, effects: [] };
    }

    // ----------------------------------------------------------- START_BREAK
    case "START_BREAK": {
      if (s.phase !== "idle") return noop(s);
      const state: TimerState = {
        ...s,
        phase: "break",
        durationMs: e.durationMs,
        endsAt: e.now + e.durationMs,
        remainingMs: e.durationMs,
      };
      return { state, effects: [] };
    }

    // ---------------------------------------------------------------- ABANDON
    case "ABANDON": {
      if (s.phase === "idle" || s.phase === "break" || s.phase === "breakPaused") {
        return noop(s);
      }
      const record = buildRecord(s, e.now, true);
      const state: TimerState = {
        ...INITIAL_TIMER_STATE,
        durationMs: s.durationMs,
        task: s.task,
      };
      return {
        state,
        effects: [{ type: "SESSION_ABANDONED", record }],
      };
    }

    default: {
      const _exhaustive: never = e;
      return { state: s, effects: [] };
      // The _exhaustive variable is used only to trigger an exhaustiveness error
      // at compile time; this silences the unused-var lint rule at runtime.
      void _exhaustive;
    }
  }
}

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

/** Remaining ms: endsAt - now while running, else remainingMs; clamped to [0, durationMs] */
export function remaining(s: TimerState, now: number): number {
  const raw = s.endsAt !== null ? s.endsAt - now : s.remainingMs;
  return Math.min(s.durationMs, Math.max(0, raw));
}

/** Progress: 1 - remaining/duration, in [0, 1] */
export function progress(s: TimerState, now: number): number {
  if (s.durationMs <= 0) return 0;
  const rem = remaining(s, now);
  const p = 1 - rem / s.durationMs;
  return Math.min(1, Math.max(0, p));
}
