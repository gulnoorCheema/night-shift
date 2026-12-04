/**
 * Title.tsx — "NIGHT SHIFT" letters rise from dark, "Enter the room" button.
 * SplitText letter-by-letter stagger animation via GSAP.
 * The "Enter the room" click also unlocks audio (first gesture).
 */
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import styles from "./Title.module.css";

interface TitleProps {
  onEnter: () => void;
}

export function Title({ onEnter }: TitleProps) {
  const containerRef = useRef<HTMLDivElement>(null!);
  const titleRef     = useRef<HTMLHeadingElement>(null!);
  const subtitleRef  = useRef<HTMLParagraphElement>(null!);
  const btnRef       = useRef<HTMLButtonElement>(null!);

  useGSAP(() => {
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    // Split the title manually (no SplitText plugin needed for static text)
    const letters = titleRef.current.querySelectorAll("span");

    // Start letters below and invisible
    gsap.set(letters, { y: 60, opacity: 0 });
    gsap.set(subtitleRef.current, { opacity: 0, y: 20 });
    gsap.set(btnRef.current, { opacity: 0, y: 20 });

    tl
      .to(letters, {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.04,
        ease: "power3.out",
      })
      .to(subtitleRef.current, { opacity: 1, y: 0, duration: 0.6 }, "-=0.2")
      .to(btnRef.current,      { opacity: 1, y: 0, duration: 0.5 }, "-=0.2");
  }, []);

  // Split "NIGHT SHIFT" into individual letter spans
  const titleText = "NIGHT SHIFT";
  const letters = titleText.split("").map((char, i) => (
    <span key={i} style={{ display: "inline-block", whiteSpace: "pre" }}>
      {char}
    </span>
  ));

  return (
    <div ref={containerRef} className={styles.titleScreen}>
      <div className={styles.inner}>
        <h1 ref={titleRef} className={styles.title}>
          {letters}
        </h1>
        <p ref={subtitleRef} className={styles.subtitle}>
          A haunted study room that keeps you focused.
        </p>
        <button data-magnetic
          ref={btnRef}
          className={styles.enterBtn}
          onClick={onEnter}
          aria-label="Enter the room and begin your study session"
        >
          Enter the room
        </button>
      </div>
    </div>
  );
}
