/**
 * useKeyboard — global keyboard shortcuts.
 *
 * Space: start/pause/resume focus
 * B: start break (after session completion)
 * M: toggle master mute
 * L: toggle ledger drawer  (managed by App phase state)
 * S: toggle settings drawer
 * Esc: close any open drawer / abandon with confirmation
 *
 * Dispatches store actions or calls the provided callbacks.
 */
import { useEffect } from "react";
import { useNightStore } from "../store/useNightStore";

export interface KeyboardCallbacks {
  onToggleLedger?: () => void;
  onToggleSettings?: () => void;
  onEscape?: () => void;
  /** Duration to use when Space starts a new session (ms) */
  defaultDurationMs?: number;
  defaultTask?: string;
}

export function useKeyboard(cbs: KeyboardCallbacks = {}): void {
  const dispatch = useNightStore((s) => s.dispatch);
  const phase = useNightStore((s) => s.timer.phase);
  const updateSettings = useNightStore((s) => s.updateSettings);
  const settings = useNightStore((s) => s.settings);
  const startFocus = useNightStore((s) => s.startFocus);
  const togglePanel = useNightStore((s) => s.togglePanel);
  const closePanel = useNightStore((s) => s.closePanel);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't fire if the user is typing in an input / textarea
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      const now = Date.now();

      switch (e.code) {
        case "Space": {
          e.preventDefault();
          if (phase === "idle") {
            startFocus(now);
          } else if (phase === "focus") {
            dispatch({ type: "PAUSE", now });
          } else if (phase === "paused") {
            dispatch({ type: "RESUME", now });
          }
          break;
        }
        case "KeyB": {
          if (phase === "idle") {
            dispatch({ type: "START_BREAK", now, durationMs: 5 * 60_000 });
          }
          break;
        }
        case "KeyM": {
          updateSettings({ masterMuted: !settings.masterMuted });
          break;
        }
        case "KeyL": {
          togglePanel("ledger");
          cbs.onToggleLedger?.();
          break;
        }
        case "KeyS": {
          togglePanel("settings");
          cbs.onToggleSettings?.();
          break;
        }
        case "Escape": {
          closePanel();
          cbs.onEscape?.();
          break;
        }
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [dispatch, phase, updateSettings, settings.masterMuted, cbs, startFocus, togglePanel, closePanel]);
}
