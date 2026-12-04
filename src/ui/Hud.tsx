/**
 * Hud.tsx — DOM overlay.
 * Big timer numerals, task input, duration selector, light/pause/snuff buttons,
 * moon-phase goal dots, aria-live announcements.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { useNightStore } from "../store/useNightStore";
import { remaining } from "../domain/timer";
import { todayCount } from "../domain/streak";
import styles from "./Hud.module.css";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatTime(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Moon phase dot: 0 = new moon (empty), 1 = full (complete) */
function MoonDot({ filled }: { filled: boolean }) {
  return (
    <span
      className={styles.moonDot}
      aria-hidden="true"
      style={{ opacity: filled ? 1 : 0.25 }}
    >
      {filled ? "●" : "○"}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Duration presets (minutes)
// ---------------------------------------------------------------------------
const DURATION_PRESETS = [25, 50] as const;

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
export function Hud() {
  const dispatch = useNightStore((s) => s.dispatch);
  const timer = useNightStore((s) => s.timer);
  const history = useNightStore((s) => s.history);
  const settings = useNightStore((s) => s.settings);
  const announcement = useNightStore((s) => s.announcement);
  const clearAnnouncement = useNightStore((s) => s.clearAnnouncement);

  const draft = useNightStore((s) => s.draft);
  const setDraft = useNightStore((s) => s.setDraft);
  const startFocus = useNightStore((s) => s.startFocus);
  const togglePanel = useNightStore((s) => s.togglePanel);
  const muted = useNightStore((s) => s.settings.masterMuted);
  const updateSettings = useNightStore((s) => s.updateSettings);
  const task = draft.task;
  const setTask = (t: string) => setDraft({ task: t });
  const durationMin = draft.durationMin;
  const setDurationMin = (m: number) => setDraft({ durationMin: m });
  const [customDuration, setCustomDuration] = useState("25");
  const [showCustom, setShowCustom] = useState(false);
  const [controlsIdle, setControlsIdle] = useState(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveRef = useRef<HTMLDivElement>(null);

  // Sync task back to store when focus session starts
  const phase = timer.phase;
  const isRunning = phase === "focus";
  const isPaused = phase === "paused";
  const isBreak = phase === "break" || phase === "breakPaused";
  const isIdle = phase === "idle";

  // Clear announcement after announcing it
  useEffect(() => {
    if (announcement) {
      const t = setTimeout(clearAnnouncement, 4000);
      return () => clearTimeout(t);
    }
  }, [announcement, clearAnnouncement]);

  // Fade controls to 35% after 4s idle during focus; restore on pointer/key
  const resetIdle = useCallback(() => {
    setControlsIdle(false);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (isRunning) {
      idleTimerRef.current = setTimeout(() => setControlsIdle(true), 4000);
    }
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning) {
      setControlsIdle(false);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      return;
    }
    // Start idle timer when focus begins
    idleTimerRef.current = setTimeout(() => setControlsIdle(true), 4000);
    window.addEventListener("pointermove", resetIdle);
    window.addEventListener("keydown", resetIdle);
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      window.removeEventListener("pointermove", resetIdle);
      window.removeEventListener("keydown", resetIdle);
    };
  }, [isRunning, resetIdle]);

  // Live remaining time
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const remainingMs = remaining(timer, now);
  const timeLabel = formatTime(remainingMs);

  const todayCompleted = todayCount(history, now);
  const goal = settings.dailyGoal;

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  function handleLight() {
    startFocus(Date.now());
  }

  function handlePause() {
    dispatch({ type: "PAUSE", now: Date.now() });
  }

  function handleResume() {
    dispatch({ type: "RESUME", now: Date.now() });
  }

  function handleSnuff() {
    // Double-confirmation is handled by state: first click sets a flag, second abandons
    if (window.confirm("Snuff out the candle? This will end the session without saving it.")) {
      dispatch({ type: "ABANDON", now: Date.now() });
    }
  }

  function handleStartBreak() {
    const dur = 5 * 60_000;
    dispatch({ type: "START_BREAK", now: Date.now(), durationMs: dur });
  }

  function handleDurationSelect(min: number) {
    setDurationMin(min);
    setShowCustom(false);
  }

  function handleCustomDuration() {
    const parsed = parseInt(customDuration, 10);
    if (!isNaN(parsed) && parsed >= 5 && parsed <= 120) {
      setDurationMin(parsed);
    }
    setShowCustom(false);
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className={styles.hud}>
      {/* Logo */}
      <div className={styles.logo} aria-label="Night Shift">
        <span className={styles.logoText}>Night Shift</span>
      </div>

      {/* Top-right: sound, ledger, settings */}
      <div className={styles.topRight}>
        <button data-magnetic className={styles.iconBtn} onClick={() => updateSettings({ masterMuted: !muted })} aria-pressed={!muted} aria-label={muted ? "Unmute sound (M)" : "Mute sound (M)"}>
          {muted ? "Sound off" : "Sound on"}
        </button>
        <button data-magnetic className={styles.iconBtn} onClick={() => togglePanel("ledger")} aria-label="Open the ledger (L)">
          Ledger
        </button>
        <button data-magnetic className={styles.iconBtn} onClick={() => togglePanel("settings")} aria-label="Open settings (S)">
          Settings
        </button>
      </div>

      {/* Timer display (rule-of-thirds: left of center) */}
      <div className={styles.timerBlock} role="timer" aria-label={`Time remaining: ${timeLabel}`}>
        <div className={styles.timerDisplay}>{timeLabel}</div>
        {isRunning && (
          <div className={styles.phaseLabel}>Focus</div>
        )}
        {isPaused && (
          <div className={styles.phaseLabel} style={{ color: "var(--moon)" }}>Paused</div>
        )}
        {isBreak && (
          <div className={styles.phaseLabel} style={{ color: "var(--ecto)" }}>Break</div>
        )}
      </div>

      {/* Task + duration + controls — bottom center */}
      <div className={`${styles.controls}${controlsIdle ? ` ${styles.idle}` : ""}`}>
        {/* Task input */}
        {(isIdle || isRunning || isPaused) && (
          <div className={styles.taskRow}>
            <label htmlFor="task-input" className={styles.label}>Tonight&apos;s task</label>
            <input
              id="task-input"
              type="text"
              className={styles.taskInput}
              value={task}
              onChange={(e) => setTask(e.target.value.slice(0, 80))}
              maxLength={80}
              placeholder="Untitled study"
              aria-label="Tonight's task (up to 80 characters)"
              disabled={isRunning}
            />
          </div>
        )}

        {/* Duration selector (only when idle) */}
        {isIdle && (
          <div className={styles.durationRow}>
            <span className={styles.label}>Duration</span>
            <div className={styles.durationButtons}>
              {DURATION_PRESETS.map((min) => (
                <button
                  key={min}
                  className={`${styles.durationBtn} ${durationMin === min && !showCustom ? styles.active : ""}`}
                  onClick={() => handleDurationSelect(min)}
                  aria-pressed={durationMin === min && !showCustom}
                >
                  {min} min
                </button>
              ))}
              <button
                className={`${styles.durationBtn} ${showCustom ? styles.active : ""}`}
                onClick={() => setShowCustom((v) => !v)}
                aria-pressed={showCustom}
              >
                Custom
              </button>
            </div>
            {showCustom && (
              <div className={styles.customRow}>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={customDuration}
                  onChange={(e) => setCustomDuration(e.target.value)}
                  className={styles.customInput}
                  aria-label="Custom duration in minutes (5–120)"
                  onKeyDown={(e) => e.key === "Enter" && handleCustomDuration()}
                />
                <button className={styles.confirmBtn} onClick={handleCustomDuration}>
                  Set
                </button>
              </div>
            )}
          </div>
        )}

        {/* Primary action buttons */}
        <div className={styles.actionRow}>
          {isIdle && (
            <button data-magnetic className={styles.primaryBtn} onClick={handleLight} aria-label="Light the candle and start focus session (Space)">
              Light the candle
            </button>
          )}
          {isRunning && (
            <>
              <button className={styles.secondaryBtn} onClick={handlePause} aria-label="Pause session (Space)">
                Pause
              </button>
              <button className={styles.dangerBtn} onClick={handleSnuff} aria-label="Snuff out the candle and end session">
                Snuff out
              </button>
            </>
          )}
          {isPaused && (
            <>
              <button data-magnetic className={styles.primaryBtn} onClick={handleResume} aria-label="Resume session (Space)">
                Resume
              </button>
              <button className={styles.dangerBtn} onClick={handleSnuff} aria-label="Snuff out the candle and end session">
                Snuff out
              </button>
            </>
          )}
          {isBreak && (
            <div className={styles.breakMessage}>Break — take a moment</div>
          )}
          {isIdle && todayCompleted > 0 && (
            <button className={styles.secondaryBtn} onClick={handleStartBreak} aria-label="Start a 5-minute break (B)">
              Take a break
            </button>
          )}
        </div>
      </div>

      {/* Moon-phase goal dots — bottom left */}
      <div className={styles.moonDots} aria-label={`Daily goal: ${todayCompleted} of ${goal} sessions completed`}>
        <span className={styles.label}>Tonight&apos;s goal</span>
        <div className={styles.dotsRow}>
          {Array.from({ length: goal }).map((_, i) => (
            <MoonDot key={i} filled={i < todayCompleted} />
          ))}
        </div>
      </div>

      {/* Ghost count during focus — ghost SVG glyphs + number */}
      {(isRunning || isPaused) && timer.ghosts > 0 && (
        <div className={styles.ghostCount} aria-label={`${timer.ghosts} ghost${timer.ghosts > 1 ? "s" : ""} in the room`}>
          <span className={styles.label} style={{ color: "var(--ecto)" }}>Ghosts</span>
          <div className={styles.ghostRow}>
            {Array.from({ length: Math.min(timer.ghosts, 7) }).map((_, i) => (
              <svg
                key={i}
                className={styles.ghostGlyph}
                viewBox="0 0 16 20"
                width="18"
                height="22"
                aria-hidden="true"
                fill="var(--ecto)"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Ghost body: rounded top + wavy bottom */}
                <path d="M8 1 C3 1 1 5 1 9 L1 18 L3.5 15.5 L6 18 L8 16 L10 18 L12.5 15.5 L15 18 L15 9 C15 5 13 1 8 1 Z" />
                {/* Eyes */}
                <circle cx="5.5" cy="9" r="1.2" fill="var(--ink)" />
                <circle cx="10.5" cy="9" r="1.2" fill="var(--ink)" />
              </svg>
            ))}
            {timer.ghosts > 7 && (
              <span className={styles.ghostNumber}>7+</span>
            )}
            {timer.ghosts <= 7 && (
              <span className={styles.ghostNumber}>{timer.ghosts}</span>
            )}
          </div>
        </div>
      )}

      {/* Aria-live region for screen reader announcements */}
      <div
        ref={liveRef}
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>

      {/* Keyboard hint */}
      {isIdle && (
        <div className={styles.keyHint} aria-hidden="true">
          Space to light · B break · M mute · L ledger · S settings
        </div>
      )}
    </div>
  );
}
