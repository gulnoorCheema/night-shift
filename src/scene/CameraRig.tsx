/**
 * CameraRig.tsx — GSAP-driven camera arrival + subtle pointer parallax.
 *
 * Phases:
 *   "arrival"  — ~4 s flight from outside the window, through the glass, to the desk
 *   "room"     — settled seated view with <= 2deg pointer parallax
 *
 * Framing comes from layout.ts and adapts to the viewport: landscape uses the
 * seated desktop framing (fov 38), portrait steps back and centres the candle.
 */
import { useRef, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import * as THREE from "three";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { CAMERA_DESKTOP, CAMERA_PORTRAIT, CAMERA_START } from "./layout";

interface CameraRigProps {
  /** waiting = before "Enter the room" (hold outside), arrival = fly in, room = settled */
  phase: "waiting" | "arrival" | "room";
  onArrived?: () => void;
}

function framingFor(aspect: number) {
  return aspect < 0.85 ? CAMERA_PORTRAIT : CAMERA_DESKTOP;
}

export function CameraRig({ phase, onArrived }: CameraRigProps) {
  const { camera, size } = useThree();
  const reducedMotion = useReducedMotion();
  const persp = camera as THREE.PerspectiveCamera;

  // 0 = at CAMERA_START, 1 = at the settled framing. Tweened by GSAP.
  const flight = useRef({ t: phase === "room" ? 1 : 0 });
  const arrivedRef = useRef(phase === "room");

  const pointerRef = useRef({ x: 0, y: 0 });
  const smoothPointer = useRef({ x: 0, y: 0 });
  const tmpPos = useRef(new THREE.Vector3());
  const tmpTarget = useRef(new THREE.Vector3());

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  // Field of view follows the framing (and the viewport aspect).
  useEffect(() => {
    const f = framingFor(size.width / size.height);
    persp.fov = f.fov;
    persp.updateProjectionMatrix();
  }, [size.width, size.height, persp]);

  useGSAP(() => {
    if (phase === "waiting") return;
    if (phase === "room") {
      if (!arrivedRef.current) {
        flight.current.t = 1;
        arrivedRef.current = true;
      }
      return;
    }
    if (arrivedRef.current) return;

    if (reducedMotion) {
      flight.current.t = 1;
      arrivedRef.current = true;
      onArrived?.();
      return;
    }

    flight.current.t = 0;
    gsap.to(flight.current, {
      t: 1,
      duration: 4.2,
      ease: "expo.inOut",
      onComplete: () => {
        arrivedRef.current = true;
        onArrived?.();
      },
    });
  }, [phase]);

  useFrame((_state, delta) => {
    const f = framingFor(size.width / size.height);
    const t = flight.current.t;
    const pos = tmpPos.current;
    const target = tmpTarget.current;

    pos.set(...CAMERA_START.pos).lerp(new THREE.Vector3(...f.pos), t);
    target.set(...CAMERA_START.target).lerp(new THREE.Vector3(...f.target), t);

    if (arrivedRef.current && !reducedMotion) {
      const k = Math.min(1, delta * 3);
      smoothPointer.current.x += (pointerRef.current.x - smoothPointer.current.x) * k;
      smoothPointer.current.y += (pointerRef.current.y - smoothPointer.current.y) * k;
      // ~2deg max at ~1.8 m
      pos.x += smoothPointer.current.x * 0.06;
      pos.y -= smoothPointer.current.y * 0.03;
    }

    camera.position.copy(pos);
    camera.lookAt(target);
  });

  return null;
}
