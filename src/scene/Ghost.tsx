/**
 * Ghost.tsx — one ghost: a translucent draped figure that hovers in the room.
 *
 * Each slot has a fixed resting place between the desk and the window so the
 * ghost silhouettes against the moonlit glass. On arrival it drifts in from the
 * dark edge of the room and fades up (GSAP, ~2 s); while present it bobs and
 * turns to face the viewer; when banished it rises and dissolves.
 *
 * Props:
 *   index    — slot (0..6), picks the resting place
 *   visible  — whether this ghost is present (driven by the session's ghost count)
 */
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";
import type { ShaderMaterial, Group } from "three";
import ghostVert from "./shaders/ghost.vert.glsl?raw";
import ghostFrag from "./shaders/ghost.frag.glsl?raw";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface GhostProps {
  index: number;
  arrivalT?: number;
  visible: boolean;
}

const HEIGHT = 0.85;
const SCALE = 0.62;

/** Resting places (world). Behind the desk, in front of the window, spread left/right. */
const SLOTS: [number, number, number][] = [
  [-0.45, 0.98, -0.95],
  [1.2, 1.02, -1.1],
  [-1.05, 1.08, -1.2],
  [0.75, 1.3, -1.32],
  [1.55, 0.95, -0.7],
  [-1.4, 1.0, -0.75],
  [0.1, 1.42, -1.38],
];

function useGhostGeometry() {
  return useMemo(() => {
    const prof: [number, number][] = [
      [0.0, 1.0], [0.05, 0.995], [0.09, 0.975], [0.115, 0.93], [0.12, 0.87], [0.11, 0.81],
      [0.115, 0.76], [0.14, 0.69], [0.16, 0.58], [0.17, 0.44], [0.18, 0.3], [0.2, 0.14], [0.23, 0.0],
    ];
    const pts = prof.map(([r, y]) => new THREE.Vector2(r, y * HEIGHT));
    return new THREE.LatheGeometry(pts, 48);
  }, []);
}

export function Ghost({ index, visible }: GhostProps) {
  const groupRef = useRef<Group>(null!);
  const matRef = useRef<ShaderMaterial>(null!);
  const state = useRef({ alpha: 0, ox: 0, oy: 0, present: false });
  const reduced = useReducedMotion();
  const geometry = useGhostGeometry();
  const slot = SLOTS[index % SLOTS.length];

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWobble: { value: 1 },
      uAlpha: { value: 0 },
      uRimPower: { value: 2.2 },
      uHeight: { value: HEIGHT },
    }),
    [],
  );

  useEffect(() => {
    const s = state.current;
    if (visible && !s.present) {
      s.present = true;
      gsap.killTweensOf(s);
      if (reduced) {
        Object.assign(s, { alpha: 1, ox: 0, oy: 0 });
        return;
      }
      // Drift in from the nearest dark side edge
      s.ox = slot[0] < 0.3 ? -1.1 : 1.1;
      s.oy = 0.25;
      s.alpha = 0;
      gsap.to(s, { ox: 0, oy: 0, duration: 2.2, ease: "power3.out" });
      gsap.to(s, { alpha: 1, duration: 1.6, ease: "power2.out" });
    } else if (!visible && s.present) {
      s.present = false;
      gsap.killTweensOf(s);
      if (reduced) {
        s.alpha = 0;
        return;
      }
      gsap.to(s, { oy: 0.7, alpha: 0, duration: 1.2, ease: "power2.in" });
    }
  }, [visible, reduced, slot]);

  useFrame(({ clock, camera }) => {
    const g = groupRef.current;
    if (!g || !matRef.current) return;
    const s = state.current;
    if (s.alpha < 0.005) {
      g.visible = false;
      return;
    }
    g.visible = true;
    const t = clock.getElapsedTime();
    const bob = reduced ? 0 : Math.sin(t * 1.1 + index * 1.7) * 0.03;
    const loopX = reduced ? 0 : Math.sin(t * 0.35 + index) * 0.06;
    g.position.set(slot[0] + s.ox + loopX, slot[1] + s.oy + bob, slot[2]);
    // Face the viewer (yaw only)
    g.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);

    const u = matRef.current.uniforms;
    u.uTime.value = t;
    u.uWobble.value = reduced ? 0 : 1;
    u.uAlpha.value = s.alpha;
  });

  return (
    <group ref={groupRef} visible={false} scale={SCALE}>
      <mesh geometry={geometry} renderOrder={20}>
        <shaderMaterial
          ref={matRef}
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
  );
}
