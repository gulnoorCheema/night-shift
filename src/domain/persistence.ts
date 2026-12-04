/**
 * persistence.ts — versioned localStorage schema (zod), load/save.
 *
 * Key: "nightshift:v1"
 * On validation failure returns defaults and never throws.
 * localStorage access is wrapped in try/catch.
 */

import { z } from "zod";
import { INITIAL_TIMER_STATE, type TimerState, type SessionRecord } from "./timer";

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const SessionRecordSchema = z.object({
  task: z.string(),
  plannedMinutes: z.number().finite(),
  focusedMinutes: z.number().finite(),
  ghosts: z.number().int().min(0),
  startedAt: z.number().finite(),
  endedAt: z.number().finite(),
  abandoned: z.boolean(),
});

const PhaseSchema = z.enum(["idle", "focus", "paused", "break", "breakPaused"]);

const TimerStateSchema = z.object({
  phase: PhaseSchema,
  durationMs: z.number().positive(),
  endsAt: z.number().nullable(),
  remainingMs: z.number().min(0),
  ghosts: z.number().int().min(0),
  hiddenSince: z.number().nullable(),
  startedAt: z.number().nullable(),
  task: z.string(),
});

const SettingsSchema = z.object({
  dailyGoal: z.number().int().min(1).max(12).default(4),
  focusDurations: z.array(z.number().finite().positive()).default([25, 50]),
  customDurationMin: z.number().finite().min(5).max(120).default(25),
  masterMuted: z.boolean().default(false),
  rainLevel: z.number().finite().min(0).max(1).default(0.6),
  windLevel: z.number().finite().min(0).max(1).default(0.4),
  crackleLevel: z.number().finite().min(0).max(1).default(0.5),
});

const PersistenceSchema = z.object({
  version: z.literal(1),
  settings: SettingsSchema,
  history: z.array(SessionRecordSchema),
  active: TimerStateSchema.nullable(),
  introSeenOn: z.string().nullable(),
});

// ---------------------------------------------------------------------------
// Derived types
// ---------------------------------------------------------------------------

export type Settings = z.infer<typeof SettingsSchema>;
export type PersistedState = z.infer<typeof PersistenceSchema>;

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

export const DEFAULT_SETTINGS: Settings = {
  dailyGoal: 4,
  focusDurations: [25, 50],
  customDurationMin: 25,
  masterMuted: false,
  rainLevel: 0.6,
  windLevel: 0.4,
  crackleLevel: 0.5,
};

export const DEFAULT_STATE: PersistedState = {
  version: 1,
  settings: DEFAULT_SETTINGS,
  history: [],
  active: null,
  introSeenOn: null,
};

// ---------------------------------------------------------------------------
// Storage key
// ---------------------------------------------------------------------------

export const STORAGE_KEY = "nightshift:v1";

// ---------------------------------------------------------------------------
// save
// ---------------------------------------------------------------------------

export function save(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode, quota exceeded, etc.) — run in memory silently
  }
}

// ---------------------------------------------------------------------------
// load
// ---------------------------------------------------------------------------

/**
 * Loads and validates persisted state from localStorage.
 * Returns `DEFAULT_STATE` on any error (missing key, JSON parse error,
 * schema validation failure) without throwing.
 */
export function load(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed: unknown = JSON.parse(raw);
    const result = PersistenceSchema.safeParse(parsed);
    if (!result.success) return DEFAULT_STATE;
    return result.data;
  } catch {
    return DEFAULT_STATE;
  }
}

// ---------------------------------------------------------------------------
// Helpers for the store
// ---------------------------------------------------------------------------

/**
 * Reconstructs the active timer state at the time of reload.
 *
 * If the session already ended (now >= endsAt), returns `null`
 * and a SESSION_COMPLETED effect must be fired by the store.
 */
export function rehydrateActive(
  active: TimerState | null,
  now: number
): { state: TimerState; alreadyCompleted: boolean } {
  if (!active) {
    return { state: INITIAL_TIMER_STATE, alreadyCompleted: false };
  }

  // If a focus session was running and already expired, complete it
  if (active.phase === "focus" && active.endsAt !== null && now >= active.endsAt) {
    return { state: INITIAL_TIMER_STATE, alreadyCompleted: true };
  }

  // If a break was running and already expired, reset to idle
  if (active.phase === "break" && active.endsAt !== null && now >= active.endsAt) {
    return { state: INITIAL_TIMER_STATE, alreadyCompleted: false };
  }

  return { state: active, alreadyCompleted: false };
}

// Re-export for convenience in the store
export type { SessionRecord, TimerState };
