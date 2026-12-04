/**
 * Fog.tsx — volumetric-ish fog driven by ghost count.
 *
 * Uses three.js scene fog (FogExp2) + 3 large drifting noise planes.
 * Ghost count drives density: base 0.04 + 0.025 * ghosts (capped at 7).
 */
import { useRef, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Mesh, FogExp2 } from "three";
import { useNightStore } from "../store/useNightStore";
import { useReducedMotion } from "../hooks/useReducedMotion";

const fogPlaneVert = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fogPlaneFrag = /* glsl */`
varying vec2 vUv;
uniform float uTime;
uniform float uDensity;
uniform vec2  uOffset;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
}
float fbm(vec2 p) {
  float v=0.0; float a=0.5;
  for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.1+vec2(1.7,9.2);a*=0.5;}
  return v;
}

void main() {
  vec2 uv = vUv + uOffset + vec2(uTime * 0.012, uTime * 0.008);
  float n = fbm(uv * 1.8);
  // Radial falloff so a plane never shows an edge: alpha is exactly 0 well
  // inside every border, whatever the noise does.
  vec2 c = (vUv - 0.5) * 2.0;
  float edge = 1.0 - smoothstep(0.25, 0.92, length(c));
  edge *= edge;
  float wisps = smoothstep(0.35, 0.8, n);
  float alpha = wisps * uDensity * edge * 0.22;
  // Cold, faintly ecto-tinted mist
  vec3 col = vec3(0.30, 0.42, 0.46);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.3));
}
`;

// Three fog planes at different depths / scales
// Behind the desk, between it and the window, where the ghosts hover
const FOG_PLANES = [
  { z: -1.25, scale: [5.0, 3.0], offset: [0.0, 0.0] as [number, number] },
  { z: -0.85, scale: [4.2, 2.6], offset: [0.5, 0.3] as [number, number] },
  { z: -0.45, scale: [3.6, 2.2], offset: [0.8, 0.7] as [number, number] },
];

export function Fog() {
  const { scene } = useThree();
  const planesRef  = useRef<Mesh[]>([]);
  const densityRef = useRef(0.0);
  const timer = useNightStore((s) => s.timer);
  const reduced = useReducedMotion();

  const uniforms = useMemo(() =>
    FOG_PLANES.map((p) => ({
      uTime:    { value: 0.0 },
      uDensity: { value: 0.0 },
      uOffset:  { value: new THREE.Vector2(p.offset[0], p.offset[1]) },
    })), []);

  // Apply scene fog once; update density each frame
  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const ghosts = Math.min(7, timer.ghosts);
    const targetDensity = 0.04 + 0.025 * ghosts;

    densityRef.current += (targetDensity - densityRef.current) * Math.min(1, delta * 0.5);

    // Update scene fog
    if (scene.fog && (scene.fog as FogExp2).density !== undefined) {
      (scene.fog as FogExp2).density = densityRef.current;
    }

    // Under reduced motion: skip per-frame noise drift on fog planes
    if (reduced) return;

    // Update fog planes
    uniforms.forEach((u) => {
      u.uTime.value    = t;
      u.uDensity.value = ghosts > 0 ? (0.4 + ghosts * 0.1) : 0.0;
    });
  });

  // Set scene fog on mount (cleanup on unmount)
  // We use useFrame's first call instead of an effect for simplicity
  // — scene fog is set once here via JSX prop
  return (
    <>
      {/* Scene-level exponential fog */}
      <fogExp2 attach="fog" args={[0x07080c, 0.04]} />

      {/* Volumetric fog planes */}
      {FOG_PLANES.map((plane, i) => (
        <mesh
          key={i}
          ref={(el) => { if (el) planesRef.current[i] = el; }}
          position={[0, 1.2, plane.z]}
          renderOrder={i + 10}
        >
          <planeGeometry args={[plane.scale[0], plane.scale[1]]} />
          <shaderMaterial
            vertexShader={fogPlaneVert}
            fragmentShader={fogPlaneFrag}
            uniforms={uniforms[i]}
            transparent
            depthWrite={false}
            blending={THREE.NormalBlending}
          />
        </mesh>
      ))}
    </>
  );
}
