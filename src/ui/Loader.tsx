/**
 * Loader.tsx — match strike animation + 000-100 counter.
 * Uses drei useProgress to reflect real asset loading.
 * Min display: 1.8s. Max: 4s. Then plays the match-strike sequence.
 */
import { useEffect, useRef } from "react";
import { useProgress } from "@react-three/drei";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import styles from "./Loader.module.css";

interface LoaderProps {
  onComplete: () => void;
}

export function Loader({ onComplete }: LoaderProps) {
  const { progress, active } = useProgress();
  const counterRef  = useRef<HTMLDivElement>(null!);
  const matchRef    = useRef<HTMLDivElement>(null!);
  const flareRef    = useRef<HTMLDivElement>(null!);
  const containerRef = useRef<HTMLDivElement>(null!);
  const completedRef = useRef(false);
  const displayRef   = useRef({ value: 0 });
  // Track when loading actually started so we enforce a minimum 1.8s display
  const startTimeRef = useRef(Date.now());

  // Drive the counter display with GSAP so it animates smoothly
  useGSAP(() => {
    gsap.to(displayRef.current, {
      value: progress,
      duration: 0.4,
      ease: "power2.out",
      onUpdate: () => {
        if (counterRef.current) {
          const v = Math.round(displayRef.current.value);
          counterRef.current.textContent = String(v).padStart(3, "0");
        }
      },
    });
  }, [progress]);

  // When loading finishes, play the match-strike sequence then call onComplete.
  // Enforce 1.8s minimum; cap total at 4s by not waiting beyond that.
  useEffect(() => {
    if (completedRef.current) return;

    const isLoaded = progress >= 100 && !active;
    const elapsed  = Date.now() - startTimeRef.current;
    const minDelay = Math.max(0, 1400 - elapsed);

    if (!isLoaded && elapsed < 2600) return; // keep waiting if still loading and under 4s

    completedRef.current = true;

    const tl = gsap.timeline({ delay: minDelay / 1000 });

    // Make sure counter shows 100 immediately on the timeline
    tl.to(displayRef.current, {
      value: 100, duration: 0.3, ease: "power2.out",
      onUpdate: () => {
        if (counterRef.current) {
          counterRef.current.textContent = String(Math.round(displayRef.current.value)).padStart(3, "0");
        }
      },
    })
    // Match strike: flare appears
    .to(flareRef.current, {
      opacity: 1, scale: 1.2, duration: 0.15, ease: "power4.out",
    }, "+=0.1")
    .to(flareRef.current, {
      scale: 0.9, opacity: 0.8, duration: 0.08,
    })
    // Flare fades
    .to(flareRef.current, {
      opacity: 0, duration: 0.3, ease: "power2.in",
    }, "+=0.1")
    // Fade out whole loader
    .to(containerRef.current, {
      opacity: 0, duration: 0.4, ease: "power2.in",
      onComplete,
    }, "+=0.1");
  }, [progress, active, onComplete]);

  // Also enforce absolute 4s maximum regardless of progress events
  useEffect(() => {
    const id = setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        const tl = gsap.timeline();
        tl.to(displayRef.current, {
          value: 100, duration: 0.2, ease: "power2.out",
          onUpdate: () => {
            if (counterRef.current) {
              counterRef.current.textContent = "100";
            }
          },
        })
        .to(flareRef.current, { opacity: 1, scale: 1.2, duration: 0.15, ease: "power4.out" }, "+=0.05")
        .to(flareRef.current, { scale: 0.9, opacity: 0.8, duration: 0.08 })
        .to(flareRef.current, { opacity: 0, duration: 0.25, ease: "power2.in" }, "+=0.05")
        .to(containerRef.current, {
          opacity: 0, duration: 0.4, ease: "power2.in",
          onComplete,
        }, "+=0.05");
      }
    }, 2600);
    return () => clearTimeout(id);
  // onComplete intentionally not in deps — only fires once
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={containerRef} className={styles.loader}>
      {/* Match stick illustration */}
      <div ref={matchRef} className={styles.match}>
        <div className={styles.matchStick} />
        <div ref={flareRef} className={styles.matchFlare} />
      </div>

      {/* Big counter */}
      <div className={styles.counter}>
        <span ref={counterRef} className={styles.counterDigits}>000</span>
      </div>

      <div className={styles.loadingLabel}>Loading</div>
    </div>
  );
}
