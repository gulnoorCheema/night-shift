/**
 * useRafTick — drives useNightStore.tick() on every animation frame.
 *
 * Mount this once at the App level (outside <Canvas>).
 * The store tick is cheap; it only sets state when the timer phase demands it.
 */
import { useEffect } from "react";
import { useNightStore } from "../store/useNightStore";

export function useRafTick(): void {
  const tick = useNightStore((s) => s.tick);

  useEffect(() => {
    let rafId: number;

    const loop = () => {
      tick(Date.now());
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [tick]);
}
