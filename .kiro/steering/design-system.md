---
inclusion: fileMatch
fileMatchPattern: ["src/ui/**/*", "src/scene/**/*", "src/styles/**/*", "src/App.tsx", "index.html"]
---

# Design system: "Candlelit editorial"

Reference bar: an Awwwards Site of the Day. Think cinematic film still + high-end editorial
magazine, not Halloween party flyer. Restraint, light, typography and motion carry it.

## Mood
One warm light source (the candle) in a cold blue night. Deep shadows, soft bloom, film grain.
Everything else is lit by the candle, so the candle literally is the focus.

## Color tokens (`src/styles/tokens.css`)
| Token        | Value     | Use                                                   |
|--------------|-----------|-------------------------------------------------------|
| `--ink`      | `#07080c` | page background, deepest shadow                       |
| `--night`    | `#0e1220` | panels (with 70% opacity + backdrop blur)             |
| `--moon`     | `#c9d4ff` | cold highlights, moonlight, secondary text on dark    |
| `--parchment`| `#efe6d2` | primary text                                          |
| `--ember`    | `#ff9a3c` | candle, primary actions, focus ring                   |
| `--flame`    | `#ffd27a` | flame core, hover glow                                |
| `--ecto`     | `#9fffe0` | ghosts and distraction data only                      |
| `--dawn`     | `#ffb3a1` | daily goal reached, sunrise                           |
In 3D, use the same hues (convert to linear for three).

## Typography (Google Fonts via `@fontsource` or `<link>`)
- **Display**: "Cormorant Garamond" (italic for flourishes) or "Fraunces" with variable `opsz`/`wght`.
  The timer numerals are display, huge (clamp(96px, 18vw, 260px)), tabular, weight animates subtly
  with the flame.
- **UI / body**: "Inter" or "Manrope", 14-16px, generous letter-spacing on small caps labels
  (`0.18em`, uppercase, 11-12px).
- **Mono** (stats, timestamps): "JetBrains Mono".
- Never use novelty "spooky" fonts.

## Layout
- The canvas is full-bleed. The HUD sits on a 12-column grid with 32px margins (16px on mobile).
- Corners: logo top-left, sound + ledger top-right, moon-phase goal dots bottom-left,
  primary action bottom-center. The timer sits off-center (rule of thirds), never covering the candle.
- Big negative space. Max three pieces of text visible during focus.

## Motion (GSAP)
- Default ease: `power3.out` for UI, `expo.inOut` for camera, a custom "candle" ease for flicker.
- Durations: UI 0.4-0.8s, scene transitions 1.6-2.4s, camera arrival ~4s.
- Signature moments, each choreographed as a single GSAP timeline:
  1. Loader counter -> match flare -> cut to black -> title letters rise (SplitText, stagger 0.04).
  2. "Enter the room": camera pushes through the rainy window to the desk.
  3. Lighting the candle: ember glow, flame grows, room exposure rises, HUD fades in.
  4. Ghost arrival on return to the tab: a cold rush, fog thickens, the ghost drifts in from the dark.
  5. Session complete: ghosts dissolve upward, light burst, a new tome slides onto the shelf.
  6. Dawn: sky warms to `--dawn`, light rakes across the desk, the ledger opens.
- Micro-interactions: magnetic buttons, custom wisp cursor with trailing glow, hover states that
  brighten the candle slightly. Pointer parallax on the camera (max 2 degrees).

## Accessibility (non-negotiable)
- Contrast AA for all text against its actual background (test over the brightest scene state).
- Every action available by keyboard; visible `--ember` focus ring (2px, 3px offset).
- Status never relies on color alone; ghosts also show as a count with a label.
- `aria-live="polite"` announcements: session started, paused, 5 minutes left, completed, ghost arrived.
- `prefers-reduced-motion`: no camera flight, no particles, no flicker, crossfades only.
- Mobile (375px): scene still renders at lower DPR; HUD stacks; custom cursor off.
