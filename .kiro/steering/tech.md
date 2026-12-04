---
inclusion: always
---

# Tech stack and rules

## Stack
- **Vite** + **React 19** + **TypeScript** (`strict: true`, no `any`)
- **three.js** via **@react-three/fiber**, helpers from **@react-three/drei**
- **@react-three/postprocessing** for bloom, vignette, noise, subtle chromatic aberration, depth of field
- **GSAP** (+ `@gsap/react` `useGSAP`) for every timeline: loader, title, camera arrival, UI
  transitions, celebrations. GSAP plugins (SplitText, CustomEase) are free; use them.
- **zustand** for app state (one store, slices for timer, session, settings, history)
- **Web Audio API** for all sound, generated in code. No audio files, no copyrighted music.
- **Vitest** for unit tests, **fast-check** for property-based tests
- Static site, deployed to **Vercel**. No backend, no environment variables.

## Hard rules
- **Domain logic is pure and framework-free** in `src/domain/` (timer state machine, streaks, stats,
  persistence schema). No React, three or GSAP imports there. Time is always injected (`now: number`),
  never read from `Date.now()` inside domain code.
- The timer is driven by **timestamps, not intervals**: remaining = endsAt - now. Never decrement a
  counter in `setInterval`; tabs throttle timers in the background.
- Scene components read from the store via selectors and animate in `useFrame`. They never own app
  state. No React state updates inside `useFrame`.
- **Never use react-dom APIs or DOM elements inside `<Canvas>`**. The R3F reconciler is not
  compatible with react-dom's `createPortal`, `createRoot`, or any direct DOM manipulation.
  DOM overlays belong in `src/ui/`, rendered outside the Canvas. drei `<Html>` is the only
  exception (it bridges DOM into the scene safely). To show tooltips or info from 3D hover,
  write state to the zustand store and render the tooltip in the DOM layer.
- Shaders live in `src/scene/shaders/*.glsl` (imported with `?raw`) or as template strings next to
  their material, each with a header comment describing uniforms.
- **Performance budget**: <= 150 draw calls, DPR clamped to `[1, 1.75]`, drei `PerformanceMonitor`
  lowers DPR and disables DOF when fps drops, total JS gzipped < 450 KB (lazy-load the scene).
- **Fallbacks**: if WebGL is unavailable, render the 2D fallback room (CSS gradients + SVG candle)
  with the same controls. With `prefers-reduced-motion: reduce`, skip the camera flight, disable
  fog drift, particles and screen shake, and keep only opacity crossfades.
- `localStorage` access is wrapped in try/catch, versioned (`nightshift:v1`), and validated on read
  (zod). Corrupt data resets cleanly instead of crashing.

## Testing
- Every module in `src/domain/` has unit tests.
- Every property in `.kiro/specs/night-shift/design.md` ("Correctness properties") gets a
  fast-check test with >= 200 runs, named after it, e.g. `P2 pause/resume preserves remaining time`.
- No test touches WebGL; scene code is verified by running the app.

## Commands
- `npm run dev`, `npm run build`, `npm run preview`
- `npm run typecheck` (`tsc --noEmit`), `npm test` (`vitest run`), `npm run lint`
