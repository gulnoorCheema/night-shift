/**
 * AmbientGhosts.tsx — the restless dead that circle the study all night.
 *
 * A small flock of ghosts streams across the back of the room on looping,
 * swooping paths, each leaning into its flight and trailing two fading echoes.
 * They answer to the candle:
 *   - focus (candle burning): they keep their distance — higher, further back,
 *     faint and slow.
 *   - idle / paused / break: they press closer, brighten and speed up, as if
 *     waiting for an opening.
 * Distractions are still the ghosts that actually get *in* (Ghost.tsx).
 *
 * Reduced motion: the flock hangs still and faint.
 */
import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group, ShaderMaterial } from "three";
import ghostVert from "./shaders/ghost.vert.glsl?raw";
import ghostFrag from "./shaders/ghost.frag.glsl?raw";
import { useNightStore } from "../store/useNightStore";
import { useReducedMotion } from "../hooks/useReducedMotion";

const HEIGHT = 0.85;
const SPAN = 7; // x range the flight loops over (-3.5 .. 3.5)
const ECHOES = [0, 0.28]; // seconds behind the leader
const ECHO_ALPHA = [1, 0.22];

interface Flyer {
  speed: number;
  dir: 1 | -1;
  offset: number;
  y: number;
  z: number;
  scale: number;
  swoop: number;
  phase: number;
}

const FLYERS: Flyer[] = [
  { speed: 0.55, dir: 1, offset: 0.0, y: 1.55, z: -1.35, scale: 0.42, swoop: 0.22, phase: 0.0 },
  { speed: 0.42, dir: -1, offset: 2.4, y: 1.85, z: -1.45, scale: 0.36, swoop: 0.16, phase: 1.3 },
  { speed: 0.7, dir: 1, offset: 4.1, y: 1.25, z: -1.2, scale: 0.46, swoop: 0.28, phase: 2.1 },
  { speed: 0.48, dir: -1, offset: 5.6, y: 1.65, z: -1.0, scale: 0.4, swoop: 0.2, phase: 3.7 },
  { speed: 0.62, dir: 1, offset: 1.5, y: 2.0, z: -1.5, scale: 0.32, swoop: 0.14, phase: 4.4 },
  { speed: 0.38, dir: -1, offset: 3.3, y: 1.4, z: -0.85, scale: 0.44, swoop: 0.25, phase: 5.2 },
];

function flightAt(f: Flyer, t: number) {
  const raw = (t * f.speed + f.offset) % SPAN;
  const x = f.dir === 1 ? raw - SPAN / 2 : SPAN / 2 - raw;
  const y = f.y + Math.sin(t * 0.9 + f.phase) * f.swoop + Math.sin(t * 2.1 + f.phase * 2) * 0.03;
  const z = f.z + Math.sin(t * 0.4 + f.phase) * 0.18;
  return { x, y, z, raw };
}

function useGhostGeometry() {
  return useMemo(() => {
    // Flying shape: round hooded head, body tapering to a wispy tail
    const prof: [number, number][] = [
      [0.0, 1.0], [0.05, 0.995], [0.09, 0.97], [0.115, 0.92], [0.12, 0.86], [0.112, 0.8],
      [0.118, 0.74], [0.125, 0.64], [0.115, 0.52], [0.095, 0.4], [0.07, 0.27], [0.045, 0.15], [0.02, 0.05], [0.0, 0.0],
    ];
    return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y * HEIGHT)), 32);
  }, []);
}

function Wisp({ flyer, echo, geometry, mood }: { flyer: Flyer; echo: number; geometry: THREE.BufferGeometry; mood: MutableRefObject<number> }) {
  const outer = useRef<Group>(null!);
  const inner = useRef<Group>(null!);
  const mat = useRef<ShaderMaterial>(null!);
  const reduced = useReducedMotion();
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uWobble: { value: 1 }, uAlpha: { value: 0 }, uRimPower: { value: 2.0 }, uHeight: { value: HEIGHT } }),
    [],
  );

  useFrame(({ clock, camera }) => {
    if (!outer.current || !mat.current) return;
    const m = mood.current; // 0 = kept at bay (focus), 1 = pressing close
    const t = reduced ? flyer.offset * 3 : clock.getElapsedTime() * (0.65 + 0.55 * m) - ECHOES[echo];
    const p = flightAt(flyer, t);
    // Pressed back and up while the candle burns
    const back = (1 - m) * 0.35;
    outer.current.position.set(p.x, p.y + (1 - m) * 0.2, p.z - back);
    outer.current.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
    // Lean into the direction of travel, plus a little swoop roll
    inner.current.rotation.z = reduced ? -0.4 * flyer.dir : -flyer.dir * (0.75 + Math.cos(t * 0.9 + flyer.phase) * 0.15);

    // Fade at the ends of the loop so they don't pop
    const edge = Math.min(p.raw, SPAN - p.raw);
    const edgeFade = THREE.MathUtils.smoothstep(edge, 0, 0.8);
    const base = reduced ? 0.2 : 0.16 + 0.3 * m;
    const u = mat.current.uniforms;
    u.uTime.value = clock.getElapsedTime() + flyer.phase;
    u.uWobble.value = reduced ? 0 : 1.6;
    u.uAlpha.value = base * edgeFade * ECHO_ALPHA[echo];
  });

  return (
    <group ref={outer} scale={flyer.scale * (1 - echo * 0.1)}>
      <group ref={inner}>
        <mesh geometry={geometry} renderOrder={15} position={[0, -HEIGHT / 2, 0]}>
          <shaderMaterial
            ref={mat}
            vertexShader={ghostVert}
            fragmentShader={ghostFrag}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

export function AmbientGhosts() {
  const geometry = useGhostGeometry();
  const mood = useRef(1);
  const phase = useNightStore((s) => s.timer.phase);

  useFrame((_, dt) => {
    const target = phase === "focus" ? 0 : 1;
    mood.current = THREE.MathUtils.damp(mood.current, target, 0.8, dt);
  });

  return (
    <group>
      {FLYERS.map((f, i) =>
        ECHOES.map((_, e) => <Wisp key={`${i}-${e}`} flyer={f} echo={e} geometry={geometry} mood={mood} />),
      )}
    </group>
  );
}
