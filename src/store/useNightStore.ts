/**
 * useNightStore — Zustand store wiring domain reducers, effects, and persistence.
 *
 * One store, accessed with selectors: useNightStore(s => s.timer.phase)
 * Persistence is debounced (500ms) to avoid hammering localStorage on every frame.
 */

import { todayCount } from "../domain/streak";
import { create } from "zustand";
import { reduce, type TimerState, type TimerEvent } from "../domain/timer";
import {
  load,
  save,
  rehydrateActive,
  type Settings,
  type PersistedState,
} from "../domain/persistence";
import type { SessionRecord } from "../domain/timer";

// ---------------------------------------------------------------------------
// Store shape
// ---------------------------------------------------------------------------

export interface HoveredTome {
  record: SessionRecord;
  /** Viewport x in px (from pointer clientX) */
  screenX: number;
  /** Viewport y in px (from pointer clientY) */
  screenY: number;
}

export interface NightStore {
  // ---- state slices --------------------------------------------------------
  timer: TimerState;
  history: SessionRecord[];
  settings: Settings;
  introSeenOn: string | null;
  /** Aria-live announcement text; cleared after a render cycle */
  announcement: string;
  /** Bookshelf tome currently hovered — null when nothing is hovered */
  hoveredTome: HoveredTome | null;
  /** What the next session will be: shared by the HUD button, the candle and Space */
  draft: { task: string; durationMin: number };
  /** Which side panel is open */
  panel: "none" | "ledger" | "settings";

  // ---- actions -------------------------------------------------------------
  /** Dispatch a timer event from outside the rAF loop (UI buttons, keyboard). */
  dispatch(event: TimerEvent): void;
  /** Called every animation frame by the rAF host. */
  tick(now: number): void;
  /** Mark intro as seen on `nightKey` */
  markIntroSeen(key: string): void;
  updateSettings(partial: Partial<Settings>): void;
  clearAnnouncement(): void;
  clearHistory(): void;
  setHoveredTome(tome: HoveredTome | null): void;
  setDraft(partial: Partial<{ task: string; durationMin: number }>): void;
  /** Start a focus session from the current draft */
  startFocus(now: number): void;
  /** Open a panel, or close it if it is already open */
  togglePanel(p: "ledger" | "settings"): void;
  closePanel(): void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let _saveTimer: ReturnType<typeof setTimeout> | null = null;

function debouncedSave(state: PersistedState) {
  if (_saveTimer !== null) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    save(state);
    _saveTimer = null;
  }, 500);
}

function persist(get: () => NightStore) {
  const s = get();
  debouncedSave({
    version: 1,
    settings: s.settings,
    history: s.history,
    active: s.timer,
    introSeenOn: s.introSeenOn,
  });
}

function announcementFor(effectType: string, count?: number): string {
  switch (effectType) {
    case "SESSION_COMPLETED": return "Session complete. Great work!";
    case "SESSION_ABANDONED": return "Session ended.";
    case "GHOST_ARRIVED": return `A ghost slipped in while you were away. ${count ? `${count} ghost${count > 1 ? "s" : ""} in the room.` : ""}`;
    case "BREAK_ENDED": return "Break over. Ready to light the candle again?";
    default: return "";
  }
}

// ---------------------------------------------------------------------------
// Rehydrate from localStorage
// ---------------------------------------------------------------------------

const persisted = load();
const now = Date.now();
const { state: rehydratedTimer, alreadyCompleted } = rehydrateActive(persisted.active, now);

// If a session already completed while the tab was away, we'll handle it
// via the first tick after store creation.
const _pendingCompletion = alreadyCompleted;

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useNightStore = create<NightStore>((set, get) => ({
  timer: rehydratedTimer,
  history: persisted.history,
  settings: persisted.settings,
  introSeenOn: persisted.introSeenOn,
  announcement: _pendingCompletion
    ? "Session complete. Great work!"
    : "",
  hoveredTome: null,
  draft: { task: rehydratedTimer.task || "", durationMin: 25 },
  panel: "none",

  dispatch(event: TimerEvent) {
    const s = get();
    const { state: nextTimer, effects } = reduce(s.timer, event);

    // Build a new announcement from effects (last one wins)
    let announcement = s.announcement;
    const historyAdditions: SessionRecord[] = [];

    for (const effect of effects) {
      if (effect.type === "SESSION_COMPLETED") {
        historyAdditions.push(effect.record);
        announcement = announcementFor(effect.type);
      } else if (effect.type === "SESSION_ABANDONED") {
        historyAdditions.push(effect.record);
        announcement = announcementFor(effect.type);
      } else if (effect.type === "GHOST_ARRIVED") {
        announcement = announcementFor(effect.type, effect.count);
      } else if (effect.type === "BREAK_ENDED") {
        announcement = announcementFor(effect.type);
      }
    }

    const newHistory = historyAdditions.length > 0
      ? [...s.history, ...historyAdditions]
      : s.history;
    // R6.3: reaching tonight's goal brings dawn and opens the ledger
    const reachedGoal = historyAdditions.some((r) => !r.abandoned) &&
      todayCount(s.history.filter((r) => !r.abandoned), Date.now()) < s.settings.dailyGoal &&
      todayCount(newHistory.filter((r) => !r.abandoned), Date.now()) >= s.settings.dailyGoal;
    if (reachedGoal) set({ panel: "ledger" });

    set({ timer: nextTimer, history: newHistory, announcement });
    persist(get);
  },

  tick(now: number) {
    const s = get();
    // Only TICK events advance the timer state machine.
    // We call reduce directly to avoid triggering effects through dispatch
    // (which would re-announce on every frame).
    const { state: nextTimer, effects } = reduce(s.timer, { type: "TICK", now });

    if (effects.length === 0 && nextTimer === s.timer) return; // no change

    let announcement = s.announcement;
    const historyAdditions: SessionRecord[] = [];

    for (const effect of effects) {
      if (effect.type === "SESSION_COMPLETED") {
        historyAdditions.push(effect.record);
        announcement = announcementFor(effect.type);
      } else if (effect.type === "BREAK_ENDED") {
        announcement = announcementFor(effect.type);
      }
    }

    const newHistory = historyAdditions.length > 0
      ? [...s.history, ...historyAdditions]
      : s.history;
    // R6.3: reaching tonight's goal brings dawn and opens the ledger
    const reachedGoal = historyAdditions.some((r) => !r.abandoned) &&
      todayCount(s.history.filter((r) => !r.abandoned), Date.now()) < s.settings.dailyGoal &&
      todayCount(newHistory.filter((r) => !r.abandoned), Date.now()) >= s.settings.dailyGoal;
    if (reachedGoal) set({ panel: "ledger" });

    set({ timer: nextTimer, history: newHistory, announcement });
    persist(get);
  },

  markIntroSeen(key: string) {
    set({ introSeenOn: key });
    persist(get);
  },

  updateSettings(partial: Partial<Settings>) {
    set((s) => ({ settings: { ...s.settings, ...partial } }));
    persist(get);
  },

  clearAnnouncement() {
    set({ announcement: "" });
  },

  clearHistory() {
    set({ history: [] });
    persist(get);
  },

  setHoveredTome(tome: HoveredTome | null) {
    set({ hoveredTome: tome });
  },

  setDraft(partial) {
    set((s) => ({ draft: { ...s.draft, ...partial } }));
  },

  startFocus(now: number) {
    const { draft, dispatch } = get();
    dispatch({ type: "START", now, durationMs: draft.durationMin * 60_000, task: draft.task.trim() || "Untitled study" });
  },

  togglePanel(p) {
    set((s) => ({ panel: s.panel === p ? "none" : p }));
  },

  closePanel() {
    set({ panel: "none" });
  },
}));
