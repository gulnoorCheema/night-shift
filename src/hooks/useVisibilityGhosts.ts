/**
 * useVisibilityGhosts — dispatches HIDDEN/VISIBLE events to the store when
 * the page visibility changes during a focus session.
 *
 * Ghost rule: gap > 5000ms while focus → +1 ghost.
 * No ghosts while paused or on break.
 */
import { useEffect } from "react";
import { useNightStore } from "../store/useNightStore";

export function useVisibilityGhosts(): void {
  const dispatch = useNightStore((s) => s.dispatch);

  useEffect(() => {
    const handleChange = () => {
      const now = Date.now();
      if (document.hidden) {
        dispatch({ type: "HIDDEN", now });
      } else {
        dispatch({ type: "VISIBLE", now });
      }
    };

    document.addEventListener("visibilitychange", handleChange);
    return () => document.removeEventListener("visibilitychange", handleChange);
  }, [dispatch]);
}
