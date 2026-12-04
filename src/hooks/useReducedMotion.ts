/**
 * useReducedMotion — returns true when prefers-reduced-motion: reduce is set.
 */
import { useState, useEffect } from "react";

export function useReducedMotion(): boolean {
  const mq =
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  const [reduced, setReduced] = useState(() => mq?.matches ?? false);

  useEffect(() => {
    if (!mq) return;
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return reduced;
}
