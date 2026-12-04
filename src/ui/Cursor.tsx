/**
 * Cursor.tsx — the wisp cursor and magnetic buttons.
 *
 * - A small ember core that tracks the pointer exactly, plus a soft trailing
 *   halo (GSAP quickTo) that swells over anything clickable.
 * - Elements marked `data-magnetic` lean toward the pointer while hovered.
 * Disabled on touch / coarse pointers and when reduced motion is preferred;
 * the native cursor is then left alone.
 */
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useReducedMotion } from "../hooks/useReducedMotion";
import styles from "./Cursor.module.css";

const INTERACTIVE = "button, a, input, [role='button'], [data-magnetic], label, canvas";

export function Cursor() {
  const coreRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine || reduced || !coreRef.current || !haloRef.current) return;

    document.documentElement.classList.add("wisp-cursor");
    const core = coreRef.current;
    const halo = haloRef.current;
    gsap.set([core, halo], { xPercent: -50, yPercent: -50, autoAlpha: 0 });
    const coreX = gsap.quickTo(core, "x", { duration: 0.08, ease: "power3.out" });
    const coreY = gsap.quickTo(core, "y", { duration: 0.08, ease: "power3.out" });
    const haloX = gsap.quickTo(halo, "x", { duration: 0.55, ease: "power3.out" });
    const haloY = gsap.quickTo(halo, "y", { duration: 0.55, ease: "power3.out" });

    let magnet: HTMLElement | null = null;

    const onMove = (e: PointerEvent) => {
      gsap.to([core, halo], { autoAlpha: 1, duration: 0.3, overwrite: "auto" });
      coreX(e.clientX);
      coreY(e.clientY);
      haloX(e.clientX);
      haloY(e.clientY);

      const target = e.target as Element | null;
      const hot = !!target?.closest(INTERACTIVE);
      halo.classList.toggle(styles.hot, hot);

      const m = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (m !== magnet && magnet) gsap.to(magnet, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.45)" });
      magnet = m;
      if (m) {
        const r = m.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        gsap.to(m, { x: dx * 0.25, y: dy * 0.35, duration: 0.4, ease: "power3.out" });
      }
    };
    const onLeave = () => gsap.to([core, halo], { autoAlpha: 0, duration: 0.3 });
    const onDown = () => gsap.to(halo, { scale: 0.8, duration: 0.15 });
    const onUp = () => gsap.to(halo, { scale: 1, duration: 0.4, ease: "elastic.out(1, 0.5)" });

    window.addEventListener("pointermove", onMove);
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      document.documentElement.classList.remove("wisp-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [reduced]);

  return (
    <>
      <div ref={haloRef} className={styles.halo} aria-hidden="true" />
      <div ref={coreRef} className={styles.core} aria-hidden="true" />
    </>
  );
}
