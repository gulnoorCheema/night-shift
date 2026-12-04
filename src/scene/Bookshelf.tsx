/**
 * Bookshelf.tsx — history tomes as instanced meshes (up to 60).
 *
 * Hover state is written to the zustand store (hoveredTome) so the DOM tooltip
 * and SR list can be rendered in src/ui/TomeOverlay.tsx, outside the Canvas.
 * No react-dom APIs are used here — drei <Html> is the only allowed DOM bridge.
 *
 * Position: set by Room.tsx (back-left wall area).
 */
import { useRef, useMemo, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useNightStore } from "../store/useNightStore";

const MAX_TOMES = 60;

// Deterministic hue from task string
function taskHue(task: string): number {
  let h = 0;
  for (let i = 0; i < task.length; i++) h = (h * 31 + task.charCodeAt(i)) % 360;
  return h;
}

export function Bookshelf() {
  const history = useNightStore((s) => s.history);
  const setHoveredTome = useNightStore((s) => s.setHoveredTome);

  // Take the most recent MAX_TOMES completed sessions
  const tomes = useMemo(() => {
    return history.filter(r => !r.abandoned).slice(-MAX_TOMES);
  }, [history]);

  const meshRef = useRef<THREE.InstancedMesh>(null!);
  const dummy   = useMemo(() => new THREE.Object3D(), []);

  // Book dimensions vary by focused minutes
  const tomeData = useMemo(() => tomes.map((r) => {
    const minutes = Math.max(1, r.focusedMinutes);
    const height  = 0.08 + Math.min(minutes / 60, 1) * 0.14;
    // Use a seeded width based on task hash so it's stable (no Math.random)
    const widthSeed = taskHue(r.task + r.startedAt.toString()) % 1000 / 1000;
    const width   = 0.028 + widthSeed * 0.012;
    const depth   = 0.09;
    const hue     = taskHue(r.task);
    return { height, width, depth, hue };
  }), [tomes]);

  // Cumulative x offset for shelf layout
  const shelfX = useCallback((i: number, data: typeof tomeData) => {
    let x = -0.4;
    for (let j = 0; j < i; j++) x += (data[j]?.width ?? 0.035) + 0.004;
    return x + (data[i]?.width ?? 0.035) / 2;
  }, []);

  // Update instance matrices + colors whenever tome data changes
  useFrame(() => {
    if (!meshRef.current) return;

    tomeData.forEach((d, i) => {
      const x = shelfX(i, tomeData);
      dummy.position.set(x, d.height / 2, 0);
      dummy.scale.set(d.width, d.height, d.depth);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      const c = new THREE.Color().setHSL(d.hue / 360, 0.45, 0.32);
      meshRef.current.setColorAt(i, c);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
    meshRef.current.count = tomeData.length;
  });

  const handlePointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    const instanceId = e.instanceId;
    if (instanceId === undefined || instanceId >= tomes.length) {
      setHoveredTome(null);
      return;
    }
    const record = tomes[instanceId];
    if (!record) { setHoveredTome(null); return; }
    setHoveredTome({
      record,
      screenX: e.nativeEvent.clientX,
      screenY: e.nativeEvent.clientY,
    });
  }, [tomes, setHoveredTome]);

  const handlePointerLeave = useCallback(() => {
    setHoveredTome(null);
  }, [setHoveredTome]);

  return (
    <>
      {/* Shelf plank */}
      <mesh position={[0, -0.005, 0]} receiveShadow>
        <boxGeometry args={[1.1, 0.018, 0.12]} />
        <meshStandardMaterial color="#2a1a0c" roughness={0.85} />
      </mesh>

      {/* Instanced tomes */}
      {tomeData.length > 0 && (
        <instancedMesh
          ref={meshRef}
          args={[undefined, undefined, MAX_TOMES]}
          castShadow
          receiveShadow
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.8} metalness={0.05} vertexColors />
        </instancedMesh>
      )}
    </>
  );
}
