# Implementation tasks: Night Shift

Order is deliberate: a working, deployable vertical slice first (milestone A), then the
cinematic layer (B), then polish (C). Never leave `main` in a state that doesn't build.
Each task lists the requirements it satisfies.

## Milestone A: working slice (target: deployed by ~6:00 AM PT)

- [x] 1. Scaffold the project
  - [x] 1.1 Vite React TS app in the repo root; add three, @react-three/fiber, @react-three/drei,
        @react-three/postprocessing, gsap, @gsap/react, zustand, zod; dev: vitest, fast-check,
        eslint. Scripts per tech steering. `strict: true`.
  - [x] 1.2 `src/styles/tokens.css` + `globals.css` with the design-system tokens and fonts.
  - [x] 1.3 Verify `npm run build`, `npm test` (empty suite passes), `npm run typecheck`.

- [x] 2. Domain: timer state machine (R2, R3)
  - [x] 2.1 `src/domain/timer.ts` with `reduce`, `remaining`, `progress` exactly as in design section 2.
  - [x] 2.2 Unit tests for every transition in the state machine diagram.
  - [x] 2.3 Property tests P1-P6 in `timer.prop.test.ts` (fast-check, >= 200 runs each).

- [x] 3. Domain: nights, streaks, persistence (R6.5, R7, R9)
  - [x] 3.1 `streak.ts`: `nightKey`, `streak`, `weekly`, `todayCount` + unit tests.
  - [x] 3.2 `persistence.ts` with zod schema, `load`, `save` + unit tests.
  - [x] 3.3 Property tests P7, P8, P9.

- [x] 4. Store and side effects (R2.6, R3.1, R9.2)
  - [x] 4.1 `useNightStore` wiring reducers, effects -> history, persistence on change (debounced).
  - [x] 4.2 rAF tick host; `useVisibilityGhosts`; `useKeyboard`; `useReducedMotion`.

- [x] 5. Minimal scene + HUD (R2, R4, R5)
  - [x] 5.1 `<Canvas>` with Desk, Candle (wax scales with progress), a basic flame (emissive + point
        light), and a camera looking at the desk.
  - [x] 5.2 `Hud.tsx`: big numerals, task input, duration choice, light/pause/snuff buttons,
        moon-phase goal dots, `aria-live` region.
  - [x] 5.3 Clicking the candle starts/pauses (raycast) as well as the buttons.

- [ ] 6. Deploy slice to Vercel and record the URL in README. **Checkpoint: the app is usable.**

## Milestone B: the costume (target: ~10:00 AM PT)

- [x] 7. Flame and candle craft (R2.3-2.4, R5.2)
  - [x] 7.1 Flame shader (teardrop SDF + FBM), additive, flicker light; gutter and snuff states.
  - [x] 7.2 Lathe wax with drips; smoke sprites on snuff.
- [x] 8. Window sky + moon arc + dawn + rain-on-glass (R6)
- [x] 9. Ghosts + fog driven by ghost count; arrival and banish timelines (R3)
- [x] 10. Grimoire with task text; Bookshelf instanced tomes with hover tooltip + DOM mirror (R4, R5.4-5.5)
- [x] 11. Effects stack (bloom, vignette, grain, CA, DOF) + PerformanceMonitor degrade (R10.5)
- [x] 12. Intro: Loader (real progress via drei `useProgress`), Title (SplitText), camera arrival,
      skip intro logic, reduced-motion crossfade (R1)
- [x] 13. Audio engine: rain, wind, crackle, bell, chime, ghost swell; mute + levels (R8)

## Milestone C: polish and proof (target: ~11:30 AM PT)

- [x] 14. Ledger drawer (streak, 7-night bar chart as candles, avg ghosts, export JSON, clear) and
      Settings (durations, goal, sound levels) (R7, R6.1) _(done in Claude Code after the Kiro usage limit; also: dawn relights the room and the ledger opens when the goal is reached, R6.3)_
- [x] 15. Custom wisp cursor + magnetic buttons (off on touch and reduced motion) _(done in Claude Code)_
- [ ] 16. 2D fallback room for no-WebGL; context-loss handling (R1.6)
- [ ] 17. Accessibility pass: keyboard map, focus rings, contrast check over brightest state,
        375px layout (R10)
- [ ] 18. Meta: favicon (candle), OG image, title/description; final README; production deploy
