/**
 * Desk.tsx — the room shell and furniture: floor, back wall with an arched
 * window opening (with reveal depth and a sill), side walls, the desk, and the
 * gothic cabinet. All positions come from layout.ts.
 */
import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { DESK, DESK_Y, WALL_Z, WINDOW, WINDOW_R, WINDOW_SPRING_Y } from "./layout";
import { CabinetModel } from "./Models";

/** Arched opening outline (rect + semicircle) as a THREE.Path, in wall-local XY. */
function archPath(cx: number, bottom: number, w: number, rectH: number, inset = 0): THREE.Path {
  const r = w / 2 - inset;
  const left = cx - r;
  const right = cx + r;
  const spring = bottom + rectH;
  const p = new THREE.Path();
  p.moveTo(left, bottom + inset);
  p.lineTo(right, bottom + inset);
  p.lineTo(right, spring);
  p.absarc(cx, spring, r, 0, Math.PI, false);
  p.lineTo(left, bottom + inset);
  return p;
}

function useWallGeometry() {
  return useMemo(() => {
    const wall = new THREE.Shape();
    wall.moveTo(-4, 0);
    wall.lineTo(4, 0);
    wall.lineTo(4, 5);
    wall.lineTo(-4, 5);
    wall.lineTo(-4, 0);
    wall.holes.push(archPath(WINDOW.cx, WINDOW.bottom, WINDOW.w, WINDOW.rectH));
    return new THREE.ShapeGeometry(wall, 48);
  }, []);
}

/** The reveal: the arch outline extruded back into the wall. */
function useRevealGeometry() {
  return useMemo(() => {
    const outer = new THREE.Shape(archPath(WINDOW.cx, WINDOW.bottom, WINDOW.w + 0.0, WINDOW.rectH).getPoints(64));
    const inner = archPath(WINDOW.cx, WINDOW.bottom, WINDOW.w - 0.001, WINDOW.rectH, 0.0005);
    // Build a thin ring by extruding the outline only (shape with almost-equal hole)
    outer.holes.push(new THREE.Path(inner.getPoints(64)));
    const g = new THREE.ExtrudeGeometry(outer, { depth: WINDOW.reveal, bevelEnabled: false, curveSegments: 48 });
    g.translate(0, 0, -WINDOW.reveal);
    return g;
  }, []);
}

export function Desk() {
  const woodTex = useTexture("/textures/wood.jpg", (t) => {
    if (Array.isArray(t)) return;
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1);
    t.anisotropy = 8;
  });
  const plasterTex = useTexture("/textures/paper.jpg", (t) => {
    if (Array.isArray(t)) return;
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
  });
  const wallGeo = useWallGeometry();
  const revealGeo = useRevealGeometry();

  const deskTopY = DESK_Y - DESK.thick / 2;

  return (
    <group>
      {/* Floor: dark boards */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial map={woodTex} color="#3a2a1c" roughness={0.9} />
      </mesh>

      {/* Back wall with arched opening. Plaster = paper texture tinted deep blue. */}
      <mesh geometry={wallGeo} position={[0, 0, WALL_Z]} receiveShadow castShadow>
        <meshStandardMaterial map={plasterTex} color="#3a3d55" roughness={0.97} side={THREE.DoubleSide} />
      </mesh>

      {/* Reveal (depth of the opening) */}
      <mesh geometry={revealGeo} position={[0, 0, WALL_Z]} receiveShadow castShadow>
        <meshStandardMaterial map={plasterTex} color="#2c2e42" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>

      {/* Sill: a deep wooden ledge inside the room */}
      <mesh position={[WINDOW.cx, WINDOW.bottom - 0.03, WALL_Z + 0.04]} receiveShadow castShadow>
        <boxGeometry args={[WINDOW.w + 0.36, 0.06, 0.36 + WINDOW.reveal]} />
        <meshStandardMaterial map={woodTex} color="#5a3d22" roughness={0.7} />
      </mesh>
      {/* Apron under the sill */}
      <mesh position={[WINDOW.cx, WINDOW.bottom - 0.12, WALL_Z + 0.02]} receiveShadow>
        <boxGeometry args={[WINDOW.w + 0.2, 0.12, 0.04]} />
        <meshStandardMaterial map={woodTex} color="#3d2816" roughness={0.75} />
      </mesh>
      {/* Simple moulding around the arch keystone height */}
      <mesh position={[WINDOW.cx, WINDOW_SPRING_Y + WINDOW_R + 0.05, WALL_Z + 0.02]}>
        <boxGeometry args={[0.16, 0.12, 0.05]} />
        <meshStandardMaterial color="#2a2c3e" roughness={0.9} />
      </mesh>

      {/* Side walls */}
      <mesh position={[-3.2, 2.5, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[8, 5]} />
        <meshStandardMaterial map={plasterTex} color="#25273a" roughness={1} />
      </mesh>
      <mesh position={[3.2, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[8, 5]} />
        <meshStandardMaterial map={plasterTex} color="#22243a" roughness={1} />
      </mesh>
      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 5.0, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#07080c" roughness={1} />
      </mesh>

      {/* Desk top (wood texture) with a softened front edge */}
      <mesh position={[DESK.cx, deskTopY, DESK.cz]} receiveShadow castShadow>
        <boxGeometry args={[DESK.w, DESK.thick, DESK.d]} />
        <meshStandardMaterial map={woodTex} roughness={0.55} metalness={0.02} color="#d6a467" />
      </mesh>
      <mesh position={[DESK.cx, deskTopY, DESK.cz + DESK.d / 2]} rotation={[0, 0, Math.PI / 2]} receiveShadow>
        <cylinderGeometry args={[DESK.thick / 2, DESK.thick / 2, DESK.w, 16]} />
        <meshStandardMaterial map={woodTex} roughness={0.55} color="#c4925a" />
      </mesh>

      {/* Desk legs */}
      {(
        [
          [-1.22, -0.42],
          [1.22, -0.42],
          [-1.22, 0.98],
          [1.22, 0.98],
        ] as [number, number][]
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, (DESK_Y - DESK.thick) / 2, z]} castShadow>
          <boxGeometry args={[0.07, DESK_Y - DESK.thick, 0.07]} />
          <meshStandardMaterial map={woodTex} color="#4a2f18" roughness={0.8} />
        </mesh>
      ))}

      {/* Gothic cabinet against the back wall, left of the window */}
      <group position={[-1.95, 0, WALL_Z + 0.47]} scale={0.92}>
        <CabinetModel />
      </group>
    </group>
  );
}
