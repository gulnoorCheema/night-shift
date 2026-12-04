/**
 * App.tsx — phase router: loading → title → arrival → room.
 *
 * Lazy-loads the 3D scene so the initial bundle stays small.
 * Audio is unlocked on "Enter the room" click (first user gesture).
 */
import { Suspense, lazy, useState, useCallback, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { Hud } from "./ui/Hud";
import { Loader } from "./ui/Loader";
import { Title } from "./ui/Title";
import { TomeOverlay } from "./ui/TomeOverlay";
import { Ledger, SettingsPanel } from "./ui/Panels";
import { Cursor } from "./ui/Cursor";
import { SceneErrorBoundary } from "./ui/SceneErrorBoundary";
import { useRafTick } from "./hooks/useRafTick";
import { useVisibilityGhosts } from "./hooks/useVisibilityGhosts";
import { useKeyboard } from "./hooks/useKeyboard";
import { useNightStore } from "./store/useNightStore";
import * as Audio from "./audio/engine";

// Lazy-load the 3D Room so it doesn't block initial render
const Room = lazy(() =>
  import("./scene/Room").then((m) => ({ default: m.Room }))
);

// ---------------------------------------------------------------------------
// App phase type
// ---------------------------------------------------------------------------
type AppPhase = "loading" | "title" | "arrival" | "room";

// ---------------------------------------------------------------------------
// Global hooks host
// ---------------------------------------------------------------------------
function GlobalHooks() {
  useRafTick();
  useVisibilityGhosts();
  useKeyboard();
  return null;
}

// ---------------------------------------------------------------------------
// Audio side-effects: sync crackle to timer phase
// ---------------------------------------------------------------------------
function AudioSync() {
  const phase = useNightStore((s) => s.timer.phase);
  const muted = useNightStore((s) => s.settings.masterMuted);
  const announcement = useNightStore((s) => s.announcement);
  const prevAnnouncementRef = useRef("");

  useEffect(() => {
    Audio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    Audio.setCrackle(phase === "focus");
  }, [phase]);

  useEffect(() => {
    if (!announcement || announcement === prevAnnouncementRef.current) return;
    prevAnnouncementRef.current = announcement;
    if (announcement.includes("Session complete")) Audio.bell();
    if (announcement.includes("Break over"))       Audio.chime();
    if (announcement.includes("ghost"))            Audio.ghostSwell();
  }, [announcement]);

  return null;
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
export default function App() {
  const [appPhase, setAppPhase] = useState<AppPhase>("loading");
  const introSeenOn = useNightStore((s) => s.introSeenOn);
  const markIntroSeen = useNightStore((s) => s.markIntroSeen);

  // Check if intro was seen today (for skip)
  const todayKey = new Date().toISOString().slice(0, 10);
  const skipIntro = introSeenOn === todayKey;

  const handleLoadComplete = useCallback(() => {
    if (skipIntro) {
      setAppPhase("room");
    } else {
      setAppPhase("title");
    }
  }, [skipIntro]);

  const handleEnterRoom = useCallback(() => {
    // Unlock audio on first gesture
    Audio.init();
    // Mark intro as seen
    markIntroSeen(todayKey);
    setAppPhase("arrival");
  }, [markIntroSeen, todayKey]);

  const handleArrived = useCallback(() => {
    setAppPhase("room");
  }, []);

  // If skip intro, still need to init audio on some gesture
  // We init lazily on first keypress or click
  useEffect(() => {
    if (!skipIntro) return;
    const handler = () => { Audio.init(); };
    window.addEventListener("keydown", handler, { once: true });
    window.addEventListener("click",   handler, { once: true });
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("click",   handler);
    };
  }, [skipIntro]);

  const showHud  = appPhase === "arrival" || appPhase === "room";
  // Hold the camera outside the window until "Enter the room"; skip straight in on repeat visits.
  const cameraPhase: "waiting" | "arrival" | "room" =
    appPhase === "arrival" ? "arrival" : appPhase === "room" ? "room" : "waiting";

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        background: "var(--ink)",
      }}
    >
      <GlobalHooks />

      {/* 3D Canvas — full bleed, behind all DOM overlays */}
      <SceneErrorBoundary>
        <Canvas
          style={{ position: "absolute", inset: 0 }}
          camera={{
            position: [0.05, 1.12, 1.9],
            fov: 38,
            near: 0.03,
            far: 60,
          }}
          dpr={[1, 1.75]}
          shadows="soft"
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.3,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
        >
          <Suspense fallback={null}>
            <Room
              cameraPhase={cameraPhase}
              onArrived={handleArrived}
            />
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>

      {/* ---- Overlay phases ---- */}

      {/* Loader */}
      {appPhase === "loading" && (
        <Loader onComplete={handleLoadComplete} />
      )}

      {/* Title screen */}
      {appPhase === "title" && (
        <Title onEnter={handleEnterRoom} />
      )}

      {/* HUD (shown during arrival + room) */}
      {showHud && <Hud />}
      {showHud && <Ledger />}
      {showHud && <SettingsPanel />}

      {/* Dome overlay: bookshelf hover tooltip + SR tome list */}
      <TomeOverlay />

      <Cursor />

      {/* Audio sync (outside canvas, reads store) */}
      <AudioSync />
    </div>
  );
}
