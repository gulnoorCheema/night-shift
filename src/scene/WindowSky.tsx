/**
 * WindowSky.tsx — the arched window in the back wall.
 *  - Sky plane behind the reveal (night -> dawn gradient, moonlit clouds, foliage silhouettes, falling rain)
 *  - Moon with layered halo, travelling along an arc as today's sessions complete
 *  - Rain-on-glass plane at the glazing
 *  - Dark wood glazing bars: 3 columns x 2 rows + an arched head, clipped to the arch
 * Positions are absolute world coordinates from layout.ts (Room renders it at the origin).
 */
import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ShaderMaterial } from "three";
import { useNightStore } from "../store/useNightStore";
import { todayCount } from "../domain/streak";
import { WINDOW, WINDOW_R, WINDOW_SPRING_Y, WINDOW_GLASS_Z, WINDOW_SKY_Z } from "./layout";
import skyFrag from "./shaders/sky.frag.glsl?raw";
import rainFrag from "./shaders/rain.frag.glsl?raw";

const passVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_W = 3.6;
const SKY_H = 3.6;
const SKY_CY = WINDOW.bottom + SKY_H / 2 - 0.2;
const GLASS_H = WINDOW.rectH + WINDOW_R;
const GLASS_CY = WINDOW.bottom + GLASS_H / 2;
const BAR = 0.045; // glazing bar thickness
const WOOD = "#20160d";

/** Moon position (world) for arc progress t in [0,1]: rises left, sets right, inside the glass. */
function moonPos(t: number): [number, number] {
  const a = Math.PI * (0.85 - 0.7 * t); // from upper-left to upper-right, inside the arch
  const x = WINDOW.cx + Math.cos(a) * 0.5;
  const y = WINDOW_SPRING_Y - 0.12 + Math.sin(a) * 0.55;
  return [x, y];
}

/** Height of the arch top above the spring line at horizontal offset dx from the centre. */
function archRise(dx: number) {
  return Math.sqrt(Math.max(0, WINDOW_R * WINDOW_R - dx * dx));
}

export function WindowSky() {
  const skyMatRef = useRef<ShaderMaterial>(null!);
  const rainMatRef = useRef<ShaderMaterial>(null!);
  const moonRef = useRef<THREE.Group>(null!);
  const moonMats = useRef<THREE.MeshBasicMaterial[]>([]);

  const history = useNightStore((s) => s.history);
  const settings = useNightStore((s) => s.settings);
  const dawnRef = useRef(0.0);
  const arcRef = useRef(0.0);

  const skyUniforms = useMemo(
    () => ({
      uDawn: { value: 0.0 },
      uTime: { value: 0.0 },
      uMoon: { value: new THREE.Vector2(0.7, 0.75) },
    }),
    [],
  );
  const rainUniforms = useMemo(
    () => ({
      uTime: { value: 0.0 },
      uRainColor: { value: new THREE.Color(0.62, 0.72, 1.0) },
      uIntensity: { value: 1.0 },
      uAspect: { value: WINDOW.w / GLASS_H },
    }),
    [],
  );

  // Glazing bars: vertical bars clipped to the arch, horizontals at mid-row and spring line.
  const bars = useMemo(() => {
    const out: { pos: [number, number, number]; size: [number, number, number] }[] = [];
    const colW = WINDOW.w / 3;
    [-colW / 2, colW / 2].forEach((dx) => {
      const top = WINDOW_SPRING_Y + archRise(dx);
      const h = top - WINDOW.bottom;
      out.push({ pos: [WINDOW.cx + dx, WINDOW.bottom + h / 2, WINDOW_GLASS_Z], size: [BAR, h, BAR] });
    });
    out.push({ pos: [WINDOW.cx, WINDOW_SPRING_Y, WINDOW_GLASS_Z], size: [WINDOW.w, BAR * 1.3, BAR] });
    return out;
  }, []);

  // Arched head frame (a tube along the semicircle) + inner arch at 60% radius for tracery.
  const archTube = useMemo(() => {
    const curve = new THREE.EllipseCurve(0, 0, WINDOW_R - 0.02, WINDOW_R - 0.02, 0, Math.PI, false, 0);
    const pts = curve.getPoints(48).map((p) => new THREE.Vector3(p.x, p.y, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.03, 8, false);
  }, []);
  const traceryTube = useMemo(() => {
    const r = WINDOW_R * 0.55;
    const curve = new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI, false, 0);
    const pts = curve.getPoints(32).map((p) => new THREE.Vector3(p.x, p.y, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, BAR / 2, 8, false);
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const now = Date.now();
    const completed = todayCount(history, now);
    const goal = settings.dailyGoal;
    const targetDawn = completed >= goal ? 1.0 : 0.0;
    dawnRef.current += (targetDawn - dawnRef.current) * Math.min(1, delta * 0.3);
    const targetArc = goal > 0 ? Math.min(1, completed / goal) : 0;
    arcRef.current += (targetArc - arcRef.current) * Math.min(1, delta * 0.8);

    const [mx, my] = moonPos(arcRef.current);
    if (moonRef.current) moonRef.current.position.set(mx, my, WINDOW_SKY_Z + 0.01);
    moonMats.current.forEach((m, i) => {
      const base = [0.06, 0.14, 0.97][i] ?? 1;
      m.opacity = base * (1.0 - dawnRef.current * 0.7);
    });

    if (skyMatRef.current) {
      const u = skyMatRef.current.uniforms;
      u.uTime.value = t;
      u.uDawn.value = dawnRef.current;
      (u.uMoon.value as THREE.Vector2).set((mx - (WINDOW.cx - SKY_W / 2)) / SKY_W, (my - (SKY_CY - SKY_H / 2)) / SKY_H);
    }
    if (rainMatRef.current) {
      rainMatRef.current.uniforms.uTime.value = t;
      rainMatRef.current.uniforms.uIntensity.value = 1.0 - dawnRef.current * 0.8;
    }
  });

  return (
    <group>
      {/* Sky (single-sided: invisible from outside during the camera flight) */}
      <mesh position={[WINDOW.cx, SKY_CY, WINDOW_SKY_Z]}>
        <planeGeometry args={[SKY_W, SKY_H]} />
        <shaderMaterial ref={skyMatRef} vertexShader={passVert} fragmentShader={skyFrag} uniforms={skyUniforms} depthWrite={false} fog={false} />
      </mesh>

      {/* Moon: core + halo + corona */}
      <group ref={moonRef}>
        {[
          { r: 0.42, c: "#4455aa" },
          { r: 0.19, c: "#8a9ae0" },
          { r: 0.075, c: "#e6ecff" },
        ].map((m, i) => (
          <mesh key={i} position={[0, 0, i * 0.003]} renderOrder={1 + i}>
            <circleGeometry args={[m.r, 48]} />
            <meshBasicMaterial
              ref={(el) => {
                if (el) moonMats.current[i] = el;
              }}
              color={m.c}
              transparent
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* Rain on the glass */}
      <mesh position={[WINDOW.cx, GLASS_CY, WINDOW_GLASS_Z - 0.01]} renderOrder={5}>
        <planeGeometry args={[WINDOW.w, GLASS_H]} />
        <shaderMaterial
          ref={rainMatRef}
          vertexShader={passVert}
          fragmentShader={rainFrag}
          uniforms={rainUniforms}
          transparent
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Glazing bars */}
      {bars.map((b, i) => (
        <mesh key={i} position={b.pos} castShadow>
          <boxGeometry args={b.size} />
          <meshStandardMaterial color={WOOD} roughness={0.85} />
        </mesh>
      ))}
      <mesh geometry={archTube} position={[WINDOW.cx, WINDOW_SPRING_Y, WINDOW_GLASS_Z]} castShadow>
        <meshStandardMaterial color={WOOD} roughness={0.85} />
      </mesh>
      <mesh geometry={traceryTube} position={[WINDOW.cx, WINDOW_SPRING_Y, WINDOW_GLASS_Z]}>
        <meshStandardMaterial color={WOOD} roughness={0.85} />
      </mesh>
      {/* Frame jambs */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[WINDOW.cx + s * (WINDOW.w / 2 - 0.025), WINDOW.bottom + WINDOW.rectH / 2, WINDOW_GLASS_Z]} castShadow>
          <boxGeometry args={[0.05, WINDOW.rectH, 0.06]} />
          <meshStandardMaterial color={WOOD} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[WINDOW.cx, WINDOW.bottom + 0.025, WINDOW_GLASS_Z]}>
        <boxGeometry args={[WINDOW.w, 0.05, 0.07]} />
        <meshStandardMaterial color={WOOD} roughness={0.85} />
      </mesh>
    </group>
  );
}
