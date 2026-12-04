/**
 * Candle.tsx — lathe wax geometry with drip bumps, brass holder,
 * scaled by timer progress. Flame and flicker are delegated to Flame.tsx.
 * Clicking the candle starts / pauses / resumes the session.
 */
import { useRef, useCallback, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Mesh, Group } from "three";
import { useNightStore } from "../store/useNightStore";
import { progress } from "../domain/timer";
import { Flame } from "./Flame";
import { CandleHolderModel, HOLDER_TOP } from "./Models";

// Wax height at full (progress=0) and stub (progress=1)
const WAX_FULL  = 0.26; // metres
const WAX_STUB  = 0.03;
// The Candle group is placed at CANDLE_POS (desk surface) by Room.tsx, so all
// heights here are local: the wax stands in the brass candlestick's cup.
const HOLDER_Y  = HOLDER_TOP - 0.012;

/** Build a lathe profile for a taper candle with subtle drip bumps. */
function buildWaxPoints(waxH: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * waxH;
    let r = 0.021 - 0.003 * t;
    // Drip ridges, stronger near the top where wax runs over
    r += 0.0025 * Math.max(0, Math.sin(t * Math.PI * 7.0 + 1.3)) * (0.4 + t);
    pts.push(new THREE.Vector2(r, y));
  }
  // Rounded shoulder into a slightly cupped top
  pts.push(new THREE.Vector2(0.015, waxH + 0.002));
  pts.push(new THREE.Vector2(0.0, waxH - 0.003));
  return pts;
}

export function Candle() {
  const groupRef  = useRef<Group>(null!);
  const waxRef    = useRef<Mesh>(null!);
  const prevProgRef = useRef(0);

  const dispatch = useNightStore((s) => s.dispatch);
  const startFocus = useNightStore((s) => s.startFocus);
  const timer    = useNightStore((s) => s.timer);

  // Current wax height derived from progress
  const waxHeightRef = useRef(WAX_FULL);

  const handleClick = useCallback(() => {
    const now = Date.now();
    if (timer.phase === "idle") {
      startFocus(now);
    } else if (timer.phase === "focus") {
      dispatch({ type: "PAUSE", now });
    } else if (timer.phase === "paused") {
      dispatch({ type: "RESUME", now });
    }
  }, [dispatch, startFocus, timer]);

  // Wax lathe geometry — rebuilt when wax height changes significantly
  const waxGeometry = useMemo(() => {
    const pts = buildWaxPoints(WAX_FULL);
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  useFrame(() => {
    const now = Date.now();
    const prog = progress(timer, now);

    // Update wax height: lerp toward target for smooth melt
    const targetH = WAX_FULL * (1 - prog) + WAX_STUB * prog;
    waxHeightRef.current += (targetH - waxHeightRef.current) * 0.05;
    const waxH = waxHeightRef.current;

    if (waxRef.current) {
      // Scale Y so the lathe (built for WAX_FULL) becomes the right height
      const scaleY = waxH / WAX_FULL;
      waxRef.current.scale.set(1, scaleY, 1);
      // Keep base on the holder plate
      waxRef.current.position.y = HOLDER_Y;
    }

    prevProgRef.current = prog;
  });

  // waxTopY for flame placement (approximate; Flame reads this via prop)
  const waxTopY = HOLDER_Y + waxHeightRef.current;

  return (
    <group ref={groupRef}>
      {/* Brass candlestick (Poly Haven CC0 model) */}
      <CandleHolderModel onClick={handleClick} />

      {/* Wax body (lathe). Slight subsurface feel via warm emissive. */}
      <mesh
        ref={waxRef}
        geometry={waxGeometry}
        castShadow
        receiveShadow
        onClick={handleClick}
        position={[0, HOLDER_Y, 0]}
      >
        <meshStandardMaterial
          color="#efe3c8"
          roughness={0.55}
          metalness={0.0}
          emissive="#ff9a3c"
          emissiveIntensity={timer.phase === "focus" ? 0.12 : 0.02}
        />
      </mesh>

      {/* Wick — tiny dark cylinder at wax top */}
      <mesh position={[0, waxTopY + 0.008, 0]}>
        <cylinderGeometry args={[0.0025, 0.0025, 0.016, 5]} />
        <meshStandardMaterial color="#1a0a00" roughness={1} />
      </mesh>

      {/* Wax pool drip around wick (small flattened ellipsoid) */}
      <mesh position={[0, waxTopY + 0.001, 0]}>
        <cylinderGeometry args={[0.016, 0.014, 0.004, 16]} />
        <meshStandardMaterial color="#f0e2cc" roughness={0.5} />
      </mesh>

      {/* Flame and point light */}
      <Flame waxTopY={waxTopY} phase={timer.phase} />
    </group>
  );
}
