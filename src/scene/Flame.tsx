/**
 * Flame.tsx — teardrop SDF + FBM flame shader, flicker point light,
 * gutter state (paused), snuff state (break/idle) with smoke sprites.
 *
 * Props:
 *   position — world position of the flame origin
 *   phase    — timer phase
 *   waxTopY  — world-space Y of the wax top (flame sits here)
 */
import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { PointLight, Mesh, ShaderMaterial } from "three";
import flameVert from "./shaders/flame.vert.glsl?raw";
import flameFrag from "./shaders/flame.frag.glsl?raw";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface FlameProps {
  waxTopY: number;
  phase: "idle" | "focus" | "paused" | "break" | "breakPaused";
}

// Smoke sprite pool: N quads that drift upward on snuff
const SMOKE_COUNT = 8;

export function Flame({ waxTopY, phase }: FlameProps) {
  const matRef      = useRef<ShaderMaterial>(null!);
  const lightRef    = useRef<PointLight>(null!);
  const groupRef    = useRef<THREE.Group>(null!);
  const smokesRef   = useRef<Mesh[]>([]);
  const reduced     = useReducedMotion();

  const isLit    = phase === "focus" || phase === "paused";
  const isGutter = phase === "paused";
  // Smoke active when transitioning from lit to snuffed
  const smokeActiveRef = useRef(false);
  const prevPhaseRef   = useRef(phase);
  const snuffProgressRef = useRef(isLit ? 0.0 : 1.0);

  const uniforms = useMemo(() => ({
    uTime:    { value: 0.0 },
    uFlicker: { value: 1.0 },
    uGutter:  { value: 0.0 },
    uSnuff:   { value: 0.0 },
  }), []);

  // Smoke particle state
  const smokeState = useMemo(() =>
    Array.from({ length: SMOKE_COUNT }, (_, i) => ({
      offset: i / SMOKE_COUNT,
      x: (Math.random() - 0.5) * 0.06,
      speed: 0.3 + Math.random() * 0.3,
      life: 0.0,
      active: false,
    })), []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const mat = matRef.current;
    if (!mat) return;

    // Detect snuff transition
    const wasLit = prevPhaseRef.current === "focus" || prevPhaseRef.current === "paused";
    const nowLit = phase === "focus" || phase === "paused";
    if (wasLit && !nowLit) {
      // Just snuffed — activate smoke
      smokeActiveRef.current = true;
      smokeState.forEach((s) => { s.life = 0; s.active = true; });
    }
    if (!wasLit && nowLit) {
      smokeActiveRef.current = false;
      smokeState.forEach((s) => { s.active = false; });
    }
    prevPhaseRef.current = phase;

    // Animate snuff uniform
    const targetSnuff = nowLit ? 0.0 : 1.0;
    snuffProgressRef.current += (targetSnuff - snuffProgressRef.current) * Math.min(1, delta * 4);
    mat.uniforms.uSnuff.value  = snuffProgressRef.current;
    mat.uniforms.uTime.value   = t;
    mat.uniforms.uGutter.value = isGutter ? 1.0 : 0.0;

    // Noise-driven flicker — static under reduced motion
    const flicker = nowLit
      ? (reduced
          ? 1.0
          : 0.7 + 0.3 * (Math.sin(t * 11.3) * 0.5 + Math.sin(t * 7.1) * 0.3 + Math.sin(t * 19.7) * 0.2))
      : 0.0;
    mat.uniforms.uFlicker.value = flicker;

    // Point light
    if (lightRef.current) {
      if (nowLit) {
        const baseIntensity = isGutter ? 0.6 : 1.9;
        const flick = (isGutter || reduced) ? 0 : (Math.sin(t * 9.1) * 0.25 + Math.sin(t * 23.7) * 0.1);
        lightRef.current.intensity = baseIntensity + flick;
        lightRef.current.visible = true;
        // Slight color temperature change: guttered = cooler
        lightRef.current.color.setHex(isGutter ? 0xd0a0ff : 0xff9a3c);
      } else {
        lightRef.current.intensity = Math.max(0, lightRef.current.intensity - delta * 6);
        if (lightRef.current.intensity < 0.02) lightRef.current.visible = false;
      }
    }

    // Smoke particles — skip under reduced motion
    if (smokeActiveRef.current && !reduced) {
      smokeState.forEach((s, i) => {
        if (!s.active) return;
        s.life = Math.min(1.0, s.life + delta * s.speed * 0.6);
        const mesh = smokesRef.current[i];
        if (!mesh) return;
        mesh.visible = s.life < 0.95;
        // Drift upward, spread laterally
        mesh.position.set(
          s.x + Math.sin(t * 2.3 + i) * 0.03,
          waxTopY + 0.02 + s.life * 0.35,
          0.0
        );
        // Scale up and fade
        const sc = 0.02 + s.life * 0.09;
        mesh.scale.setScalar(sc);
        const smokeMat = mesh.material as THREE.MeshBasicMaterial;
        smokeMat.opacity = (1.0 - s.life) * 0.35;
        // Billboard: face camera (handled by scene structure via renderOrder)
        if (s.life >= 0.95) { s.active = false; mesh.visible = false; }
      });
      // If all done, deactivate
      if (smokeState.every(s => !s.active)) smokeActiveRef.current = false;
    }
  });

  return (
    <group ref={groupRef} position={[0, waxTopY, 0]}>
      {/* Flame billboard */}
      <mesh renderOrder={2} position={[0, 0.058, 0]}>
        <planeGeometry args={[0.085, 0.14, 1, 8]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={flameVert}
          fragmentShader={flameFrag}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Warm point light from flame */}
      <pointLight
        ref={lightRef}
        color="#ff9a3c"
        intensity={0}
        distance={5.5}
        decay={2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={0.05}
        shadow-camera-far={6}
        visible={false}
      />

      {/* Smoke sprites */}
      {smokeState.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => { if (el) smokesRef.current[i] = el; }}
          visible={false}
          renderOrder={3}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            color="#8899aa"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.NormalBlending}
          />
        </mesh>
      ))}
    </group>
  );
}
