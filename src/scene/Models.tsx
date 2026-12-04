/**
 * Models.tsx — CC0 Poly Haven models (see public/models/ASSETS.md).
 *
 * Each component clones what it needs from the cached GLTF so the same file can
 * be used more than once, turns on shadows, and positions the model so its
 * origin sits on the surface it stands on.
 */
import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

const URL_CANDLEHOLDERS = "/models/brass_candleholders.glb";
const URL_BOOKS = "/models/book_encyclopedia_set_01.glb";
const URL_CABINET = "/models/gothiccabinet_01.glb";
const URL_LANTERN = "/models/lantern_01.glb";

useGLTF.preload(URL_CANDLEHOLDERS);
useGLTF.preload(URL_BOOKS);
useGLTF.preload(URL_CABINET);
useGLTF.preload(URL_LANTERN);

/** Height of the single brass candlestick (brass_candleholder_01) at scale 1. */
const HOLDER_NATIVE_H = 0.348;
/** Scale used for the candlestick on the desk. */
export const HOLDER_SCALE = 0.62;
/** Top of the candlestick cup, relative to the desk surface. */
export const HOLDER_TOP = HOLDER_NATIVE_H * HOLDER_SCALE;

function prepare(obj: THREE.Object3D, roughnessBoost = 0) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mat) => {
      const std = mat as THREE.MeshStandardMaterial;
      if (std.isMeshStandardMaterial && roughnessBoost) {
        std.roughness = Math.min(1, std.roughness + roughnessBoost);
      }
    });
  });
  return obj;
}

/** One brass candlestick, centred on its own base. */
export function CandleHolderModel(props: { onClick?: () => void }) {
  const { scene } = useGLTF(URL_CANDLEHOLDERS);
  const holder = useMemo(() => {
    const src = scene.getObjectByName("brass_candleholder_01");
    if (!src) return null;
    const c = prepare(src.clone(true));
    // Re-centre: the node sits at x ~ -0.40 in the source file.
    const box = new THREE.Box3().setFromObject(c);
    const centre = box.getCenter(new THREE.Vector3());
    c.position.x -= centre.x;
    c.position.z -= centre.z;
    c.position.y -= box.min.y;
    const g = new THREE.Group();
    g.add(c);
    return g;
  }, [scene]);
  if (!holder) return null;
  return <primitive object={holder} scale={HOLDER_SCALE} onClick={props.onClick} />;
}

/** A lying stack of books: the encyclopedia row, cloned and laid flat. */
export function BookStack() {
  const { scene } = useGLTF(URL_BOOKS);
  const stack = useMemo(() => {
    const g = new THREE.Group();
    // The source is a row of upright books ~0.55 m long along x. Rotating it 90deg
    // about z turns the row into a vertical pile of books lying on top of each other.
    const piles = [
      { s: 0.42, yaw: 0.12, x: 0.0, z: 0.0 },
      { s: 0.3, yaw: -0.35, x: -0.2, z: -0.1 },
    ];
    piles.forEach(({ s, yaw, x, z }) => {
      const c = prepare(scene.clone(true), 0.1);
      c.rotation.set(0, 0, Math.PI / 2);
      c.scale.setScalar(s);
      c.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(c);
      const centre = box.getCenter(new THREE.Vector3());
      c.position.x -= centre.x;
      c.position.z -= centre.z;
      c.position.y -= box.min.y;
      const pile = new THREE.Group();
      pile.add(c);
      pile.position.set(x, 0, z);
      pile.rotation.y = yaw;
      g.add(pile);
    });
    return g;
  }, [scene]);
  return <primitive object={stack} />;
}

/** The gothic cabinet used as the bookcase against the back wall. */
export function CabinetModel() {
  const { scene } = useGLTF(URL_CABINET);
  const obj = useMemo(() => prepare(scene.clone(true), 0.05), [scene]);
  return <primitive object={obj} />;
}

/** Unlit lantern, a silhouette on the sill. */
export function LanternModel() {
  const { scene } = useGLTF(URL_LANTERN);
  const obj = useMemo(() => prepare(scene.clone(true)), [scene]);
  return <primitive object={obj} />;
}
