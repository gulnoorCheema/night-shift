/**
 * Effects.tsx — post-processing stack.
 * Bloom (luminance-threshold, only flame/moon/ghosts bloom),
 * Vignette, Noise (film grain), ChromaticAberration, DepthOfField.
 * PerformanceMonitor lowers DPR and disables DOF when fps drops.
 */
import { useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  Vignette,
  Noise,
  ChromaticAberration,
  DepthOfField,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

export function Effects() {
  const [dof, setDof]       = useState(true);
  const [quality, setQuality] = useState<"high" | "low">("high");
  const { setDpr }           = useThree();

  return (
    <>
      <PerformanceMonitor
        onDecline={() => {
          setDpr(1);
          setDof(false);
          setQuality("low");
        }}
        onIncline={() => {
          setDpr(Math.min(1.75, window.devicePixelRatio));
          setDof(true);
          setQuality("high");
        }}
        threshold={0.9}
        flipflops={3}
      />

      <EffectComposer multisampling={quality === "high" ? 4 : 0}>
        {/* Bloom — high threshold so only the flame, moon, and ghosts bloom */}
        <Bloom
          luminanceThreshold={0.65}
          luminanceSmoothing={0.08}
          intensity={quality === "high" ? 1.4 : 0.8}
          mipmapBlur
        />

        {/* Depth of field — focused on the candle */}
        {dof ? (
          <DepthOfField
            focusDistance={0.018}
            focalLength={0.055}
            bokehScale={quality === "high" ? 2.5 : 0}
          />
        ) : <></>}

        {/* Film grain */}
        <Noise
          premultiply
          blendFunction={BlendFunction.ADD}
          opacity={0.04}
        />

        {/* Subtle chromatic aberration */}
        <ChromaticAberration
          offset={new THREE.Vector2(0.0006, 0.0006)}
          blendFunction={BlendFunction.NORMAL}
          radialModulation={false}
          modulationOffset={1.0}
        />

        {/* Vignette — dark corners push focus to candle */}
        <Vignette
          offset={0.3}
          darkness={quality === "high" ? 0.75 : 0.6}
          eskil={false}
          blendFunction={BlendFunction.NORMAL}
        />
      </EffectComposer>
    </>
  );
}
