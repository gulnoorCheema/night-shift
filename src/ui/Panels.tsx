/**
 * Panels.tsx — the Ledger (stats) and Settings drawers.
 *
 * Ledger: nights survived (streak), the last 7 nights as a row of candles whose
 * wax height is the minutes focused, sessions tonight, average ghosts per
 * session, the most recent tomes, JSON export and a guarded "clear all".
 * Settings: daily goal, sound on/off and individual ambience levels.
 *
 * Both are dialogs: focus moves into the drawer when it opens, Esc closes it
 * (handled by useKeyboard), and focus returns to the opener on close.
 */
import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { useNightStore } from "../store/useNightStore";
import { streak, weekly, todayCount } from "../domain/streak";
import * as Audio from "../audio/engine";
import { useReducedMotion } from "../hooks/useReducedMotion";
import styles from "./Panels.module.css";

function useDrawer(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      opener.current = document.activeElement;
      gsap.fromTo(el, { xPercent: reduced ? 0 : 8, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: reduced ? 0.15 : 0.55, ease: "power3.out" });
      el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else {
      gsap.to(el, { xPercent: reduced ? 0 : 8, autoAlpha: 0, duration: reduced ? 0.1 : 0.3, ease: "power2.in" });
      if (opener.current instanceof HTMLElement) opener.current.focus();
    }
  }, [open, reduced]);
  return ref;
}

function fmtMinutes(raw: number) {
  const m = Math.round(raw);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

const NIGHT_LABEL = new Intl.DateTimeFormat(undefined, { weekday: "short" });

export function Ledger() {
  const open = useNightStore((s) => s.panel === "ledger");
  const closePanel = useNightStore((s) => s.closePanel);
  const history = useNightStore((s) => s.history);
  const clearHistory = useNightStore((s) => s.clearHistory);
  const ref = useDrawer(open);

  const stats = useMemo(() => {
    const now = Date.now();
    const done = history.filter((r) => !r.abandoned);
    const week = weekly(done, now);
    const max = Math.max(60, ...week.map((w) => w.minutes));
    const avgGhosts = done.length ? done.reduce((a, r) => a + r.ghosts, 0) / done.length : 0;
    return {
      nights: streak(done, now),
      tonight: todayCount(done, now),
      week,
      max,
      weekMinutes: week.reduce((a, w) => a + w.minutes, 0),
      avgGhosts,
      recent: done.slice(-5).reverse(),
      total: done.length,
    };
  }, [history]);

  function exportJson() {
    const blob = new Blob([JSON.stringify({ app: "Night Shift", exportedAt: new Date().toISOString(), history }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "night-shift-history.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearAll() {
    if (window.confirm("Clear every session from this browser? This can't be undone.")) clearHistory();
  }

  return (
    <aside ref={ref} className={styles.drawer} role="dialog" aria-modal="false" aria-labelledby="ledger-title" aria-hidden={!open} style={{ visibility: "hidden" }}>
      <header className={styles.head}>
        <h2 id="ledger-title" className={styles.title}>The Ledger</h2>
        <button className={styles.close} onClick={closePanel} data-autofocus aria-label="Close the ledger (Esc)">Close</button>
      </header>

      <div className={styles.hero}>
        <div className={styles.bigNumber}>{stats.nights}</div>
        <div className={styles.caption}>{stats.nights === 1 ? "night survived" : "nights survived"}</div>
      </div>

      <section aria-labelledby="week-title">
        <h3 id="week-title" className={styles.label}>The last seven nights</h3>
        <div className={styles.candles} role="list">
          {stats.week.map((w) => {
            const h = Math.max(4, (w.minutes / stats.max) * 100);
            const d = new Date(`${w.key}T12:00:00`);
            return (
              <div key={w.key} className={styles.candleCol} role="listitem" aria-label={`${NIGHT_LABEL.format(d)}: ${fmtMinutes(w.minutes)} focused`}>
                <div className={styles.candleTrack}>
                  {w.minutes > 0 && <span className={styles.flame} aria-hidden="true" />}
                  <span className={styles.wax} style={{ height: `${h}%`, opacity: w.minutes > 0 ? 1 : 0.25 }} aria-hidden="true" />
                </div>
                <span className={styles.day} aria-hidden="true">{NIGHT_LABEL.format(d).slice(0, 2)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <dl className={styles.stats}>
        <div><dt>Tonight</dt><dd>{stats.tonight} {stats.tonight === 1 ? "session" : "sessions"}</dd></div>
        <div><dt>This week</dt><dd>{fmtMinutes(stats.weekMinutes)}</dd></div>
        <div><dt>Ghosts per session</dt><dd className={styles.ecto}>{stats.avgGhosts.toFixed(1)}</dd></div>
        <div><dt>Tomes on the sill</dt><dd>{stats.total}</dd></div>
      </dl>

      <section aria-labelledby="recent-title">
        <h3 id="recent-title" className={styles.label}>Recent tomes</h3>
        {stats.recent.length === 0 ? (
          <p className={styles.empty}>No tomes yet. Light the candle and finish a session to write the first one.</p>
        ) : (
          <ul className={styles.recent}>
            {stats.recent.map((r) => (
              <li key={r.startedAt}>
                <span className={styles.recentTask} title={r.task}>{r.task}</span>
                <span className={styles.recentMeta}>
                  {fmtMinutes(r.focusedMinutes)} · {r.ghosts} {r.ghosts === 1 ? "ghost" : "ghosts"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className={styles.foot}>
        <button className={styles.ghostBtn} onClick={exportJson} disabled={history.length === 0}>Export JSON</button>
        <button className={styles.dangerLink} onClick={clearAll} disabled={history.length === 0}>Clear all data</button>
      </footer>
    </aside>
  );
}

export function SettingsPanel() {
  const open = useNightStore((s) => s.panel === "settings");
  const closePanel = useNightStore((s) => s.closePanel);
  const settings = useNightStore((s) => s.settings);
  const updateSettings = useNightStore((s) => s.updateSettings);
  const ref = useDrawer(open);

  useEffect(() => {
    Audio.setLevels({ rain: settings.rainLevel, wind: settings.windLevel, crackle: settings.crackleLevel });
  }, [settings.rainLevel, settings.windLevel, settings.crackleLevel]);

  const sliders: { key: "rainLevel" | "windLevel" | "crackleLevel"; label: string }[] = [
    { key: "rainLevel", label: "Rain" },
    { key: "windLevel", label: "Wind" },
    { key: "crackleLevel", label: "Candle crackle" },
  ];

  return (
    <aside ref={ref} className={styles.drawer} role="dialog" aria-modal="false" aria-labelledby="settings-title" aria-hidden={!open} style={{ visibility: "hidden" }}>
      <header className={styles.head}>
        <h2 id="settings-title" className={styles.title}>Settings</h2>
        <button className={styles.close} onClick={closePanel} data-autofocus aria-label="Close settings (Esc)">Close</button>
      </header>

      <section className={styles.field}>
        <span className={styles.label} id="goal-label">Tonight&apos;s goal</span>
        <div className={styles.stepper} role="group" aria-labelledby="goal-label">
          <button onClick={() => updateSettings({ dailyGoal: Math.max(1, settings.dailyGoal - 1) })} aria-label="Fewer sessions">−</button>
          <output aria-live="polite">{settings.dailyGoal} {settings.dailyGoal === 1 ? "session" : "sessions"}</output>
          <button onClick={() => updateSettings({ dailyGoal: Math.min(12, settings.dailyGoal + 1) })} aria-label="More sessions">+</button>
        </div>
        <p className={styles.hint}>The moon crosses the window as you go. Reach the goal and dawn breaks.</p>
      </section>

      <section className={styles.field}>
        <label className={styles.toggle}>
          <input type="checkbox" checked={!settings.masterMuted} onChange={(e) => updateSettings({ masterMuted: !e.target.checked })} />
          <span>Sound</span>
        </label>
        {sliders.map((sl) => (
          <label key={sl.key} className={styles.slider}>
            <span>{sl.label}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings[sl.key]}
              disabled={settings.masterMuted}
              onChange={(e) => updateSettings({ [sl.key]: Number(e.target.value) })}
            />
          </label>
        ))}
        <p className={styles.hint}>Every sound is generated live in your browser. Nothing is recorded or uploaded.</p>
      </section>

      <section className={styles.field}>
        <span className={styles.label}>Keys</span>
        <ul className={styles.keys}>
          <li><kbd>Space</kbd> light · pause</li>
          <li><kbd>B</kbd> break</li>
          <li><kbd>M</kbd> mute</li>
          <li><kbd>L</kbd> ledger</li>
          <li><kbd>S</kbd> settings</li>
          <li><kbd>Esc</kbd> close</li>
        </ul>
      </section>
    </aside>
  );
}
