/**
 * TomeOverlay.tsx — DOM overlay for bookshelf tome hover tooltip and
 * screen-reader accessible session list.
 *
 * Reads hoveredTome and history from the zustand store; rendered in the
 * DOM layer (outside <Canvas>) in App.tsx so react-dom is never called
 * from inside the R3F reconciler.
 */
import { useNightStore } from "../store/useNightStore";

function formatDuration(minutes: number): string {
  return `${Math.round(minutes)} min`;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ---------------------------------------------------------------------------
// Hover tooltip
// ---------------------------------------------------------------------------
function TomeTooltip() {
  const hoveredTome = useNightStore((s) => s.hoveredTome);
  if (!hoveredTome) return null;

  const { record: r, screenX, screenY } = hoveredTome;

  return (
    <div
      role="tooltip"
      style={{
        position: "fixed",
        left: screenX + 14,
        top: screenY - 10,
        background: "rgba(14,18,32,0.92)",
        backdropFilter: "blur(8px)",
        border: "1px solid rgba(201,212,255,0.18)",
        borderRadius: 4,
        padding: "8px 12px",
        color: "#efe6d2",
        fontFamily: "var(--font-body)",
        fontSize: 12,
        lineHeight: 1.6,
        maxWidth: 220,
        pointerEvents: "none",
        zIndex: 100,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 2 }}>{r.task}</div>
      <div style={{ color: "#c9d4ff", fontSize: 11 }}>
        {formatDuration(r.focusedMinutes)} · {r.ghosts} ghost{r.ghosts !== 1 ? "s" : ""}
      </div>
      <div style={{ color: "#c9d4ff", opacity: 0.6, fontSize: 11 }}>
        {formatDate(r.startedAt)}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SR-only session list (keyboard / screen reader access to the shelf)
// ---------------------------------------------------------------------------
function SrTomeList() {
  const history = useNightStore((s) => s.history);
  const tomes = history.filter(r => !r.abandoned).slice(-10);
  if (tomes.length === 0) return null;

  return (
    <div className="sr-only" aria-label="Session history on the bookshelf">
      <ul>
        {tomes.map((r, i) => (
          <li key={i}>
            {r.task} — {formatDuration(r.focusedMinutes)}, {r.ghosts} ghost{r.ghosts !== 1 ? "s" : ""},
            {formatDate(r.startedAt)}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Combined export — mount once in App.tsx outside the Canvas
// ---------------------------------------------------------------------------
export function TomeOverlay() {
  return (
    <>
      <TomeTooltip />
      <SrTomeList />
    </>
  );
}
