/**
 * Grimoire.tsx — the open book on the desk; tonight's task is inked on the right page.
 *
 * Built lying flat in its own XZ plane (spine along Z at x = 0): a leather cover,
 * a page block under each side, and two pages that curve up from the gutter the
 * way a real open book does. Positioned by Room.tsx.
 */
import { useMemo } from "react";
import { useTexture, Text } from "@react-three/drei";
import * as THREE from "three";
import { useNightStore } from "../store/useNightStore";

const PAGE_W = 0.27; // spine to outer edge
const PAGE_D = 0.36; // along the spine
const BLOCK = 0.018; // page block thickness

/** Height of the page surface at normalised distance t from the spine (0..1). */
function pageY(t: number) {
  return BLOCK * 0.35 + 0.022 * (1 - Math.exp(-t * 7)) - 0.006 * t * t;
}

function buildPage(side: -1 | 1) {
  const g = new THREE.PlaneGeometry(PAGE_W, PAGE_D, 24, 1);
  g.rotateX(-Math.PI / 2); // lie flat in XZ
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + PAGE_W / 2; // 0 at spine .. PAGE_W at edge
    const t = x / PAGE_W;
    pos.setX(i, side * x);
    pos.setY(i, pageY(t));
  }
  g.computeVertexNormals();
  return g;
}

export function Grimoire() {
  const left = useMemo(() => buildPage(-1), []);
  const right = useMemo(() => buildPage(1), []);
  const task = useNightStore((s) => s.timer.task) || "Untitled study";
  const displayTask = task.length > 60 ? task.slice(0, 57) + "…" : task;

  const paperTex = useTexture("/textures/paper.jpg", (t) => {
    if (Array.isArray(t)) return;
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 1.3);
  });

  const textY = pageY(0.55) + 0.0015;

  return (
    <group>
      {/* Leather cover */}
      <mesh position={[0, 0.004, 0]} receiveShadow castShadow>
        <boxGeometry args={[PAGE_W * 2 + 0.03, 0.008, PAGE_D + 0.025]} />
        <meshStandardMaterial color="#3a1c12" roughness={0.75} />
      </mesh>
      {/* Page blocks (the stacked page edges) */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (PAGE_W / 2 + 0.004), 0.008 + BLOCK / 2, 0]} receiveShadow castShadow>
          <boxGeometry args={[PAGE_W - 0.008, BLOCK, PAGE_D - 0.006]} />
          <meshStandardMaterial color="#cbbd9c" roughness={0.9} />
        </mesh>
      ))}
      {/* Pages */}
      <mesh geometry={left} position={[0, 0.008, 0]} receiveShadow>
        <meshStandardMaterial map={paperTex} color="#efe6d2" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={right} position={[0, 0.008, 0]} receiveShadow>
        <meshStandardMaterial map={paperTex} color="#efe6d2" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>

      {/* Ink on the right page */}
      <Text
        position={[PAGE_W * 0.55, 0.008 + textY, -0.09]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.011}
        letterSpacing={0.2}
        color="#7a5a3a"
        anchorX="center"
        anchorY="middle"
      >
        TONIGHT
      </Text>
      <Text
        position={[PAGE_W * 0.55, 0.008 + textY, -0.04]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.02}
        maxWidth={PAGE_W * 0.78}
        lineHeight={1.3}
        textAlign="center"
        color="#2e1f12"
        anchorX="center"
        anchorY="top"
      >
        {displayTask}
      </Text>
    </group>
  );
}
