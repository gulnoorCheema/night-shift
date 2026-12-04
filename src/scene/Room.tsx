/**
 * Room.tsx — composes the full 3D scene. Layout lives in layout.ts.
 *
 * Lighting:
 *   - Warm point light from the flame (Flame.tsx owns it; the only warm key)
 *   - Cold moonlight raking in through the window (directional, soft shadows)
 *   - Low hemisphere fill so the room reads on ordinary laptop screens
 *   - ACES tone mapping set on the Canvas in App.tsx
 */
import { Suspense, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { todayCount } from "../domain/streak";
import { Desk } from "./Desk";
import { Candle } from "./Candle";
import { WindowSky } from "./WindowSky";
import { Grimoire } from "./Grimoire";
import { Fog } from "./Fog";
import { Effects } from "./Effects";
import { CameraRig } from "./CameraRig";
import { Ghost } from "./Ghost";
import { AmbientGhosts } from "./AmbientGhosts";
import { Bookshelf } from "./Bookshelf";
import { BookStack, LanternModel } from "./Models";
import { useNightStore } from "../store/useNightStore";
import { BOOKSTACK_POS, CANDLE_POS, GRIMOIRE_POS, SILL_TOMES_POS, WALL_Z, WINDOW } from "./layout";

interface RoomProps {
  cameraPhase: "waiting" | "arrival" | "room";
  onArrived?: () => void;
}

const GHOST_SLOTS = Array.from({ length: 7 }, (_, i) => i);

// Shared refs so DawnLights can retint the key lights without re-rendering the Room
const sunRef = { current: null as THREE.DirectionalLight | null };
const hemiRef = { current: null as THREE.HemisphereLight | null };

/**
 * When today's goal is reached, the cold moonlight turns into low warm sunrise
 * light that rakes across the desk through the window (and the fill lifts).
 */
function DawnLights() {
  const history = useNightStore((s) => s.history);
  const goal = useNightStore((s) => s.settings.dailyGoal);
  const dawn = useRef(0);
  const night = useRef(new THREE.Color("#9fb4ff"));
  const sunrise = useRef(new THREE.Color("#ffb07a"));
  const nightSky = useRef(new THREE.Color("#4a5a90"));
  const dawnSky = useRef(new THREE.Color("#c99a8a"));
  useFrame((_s, delta) => {
    const target = todayCount(history, Date.now()) >= goal ? 1 : 0;
    dawn.current += (target - dawn.current) * Math.min(1, delta * 0.3);
    const d = dawn.current;
    if (sunRef.current) {
      sunRef.current.color.copy(night.current).lerp(sunrise.current, d);
      sunRef.current.intensity = 0.5 + d * 1.3;
    }
    if (hemiRef.current) {
      hemiRef.current.color.copy(nightSky.current).lerp(dawnSky.current, d);
      hemiRef.current.intensity = 0.32 + d * 0.25;
    }
  });
  return null;
}

export function Room({ cameraPhase, onArrived }: RoomProps) {
  const ghosts = useNightStore((s) => s.timer.ghosts);
  const phase = useNightStore((s) => s.timer.phase);
  const ghostCount = Math.min(7, ghosts);
  const lit = phase === "focus";

  return (
    <>
      <CameraRig phase={cameraPhase} onArrived={onArrived} />

      {/* ---- Lighting ---- */}
      <DawnLights />
      <hemisphereLight ref={hemiRef} args={["#4a5a90", "#1a120a", 0.32]} />
      <directionalLight
        ref={sunRef}
        color="#9fb4ff"
        intensity={0.5}
        position={[WINDOW.cx + 0.6, 4.2, WALL_Z - 3.5]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
      />
      {/* Warm bounce off the desk when the candle burns (no shadows) */}
      <pointLight
        color="#ff8a3c"
        intensity={lit ? 0.18 : 0.05}
        position={[CANDLE_POS[0] - 0.4, CANDLE_POS[1] + 0.25, CANDLE_POS[2] + 0.2]}
        distance={2.5}
        decay={2}
      />

      {/* ---- Room shell, furniture, window ---- */}
      <Suspense fallback={null}>
        <Desk />
        <WindowSky />
      </Suspense>

      {/* ---- Desk props ---- */}
      <Suspense fallback={null}>
        <group position={CANDLE_POS}>
          <Candle />
        </group>
        <group position={BOOKSTACK_POS}>
          <BookStack />
        </group>
        <group position={GRIMOIRE_POS} rotation={[0, -0.45, 0]} scale={0.85}>
          <Grimoire />
        </group>
        {/* Lantern on the sill, right side */}
        <group position={[WINDOW.cx + WINDOW.w / 2 - 0.15, WINDOW.bottom, WALL_Z + 0.06]} scale={1.15}>
          <LanternModel />
        </group>
      </Suspense>

      {/* ---- History: tomes on the window sill ---- */}
      <group position={SILL_TOMES_POS}>
        <Suspense fallback={null}>
          <Bookshelf />
        </Suspense>
      </group>

      {/* ---- The flock circling the room; held back while the candle burns ---- */}
      <AmbientGhosts />

      {/* ---- Ghosts that got in: one per distraction (up to 7) ---- */}
      {GHOST_SLOTS.map((i) => (
        <Ghost key={i} index={i} arrivalT={0} visible={i < ghostCount} />
      ))}

      <Fog />

      <Suspense fallback={null}>
        <Effects />
      </Suspense>
    </>
  );
}
