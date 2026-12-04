# Night Shift

> A haunted study room that keeps you focused. **Keep the candle lit.**

Kiroween 2026 · Category: **Costume Contest** · Built with [Kiro](https://kiro.dev)

**Live app:** https://night-shift-fawn.vercel.app · **Demo video:** _TBD_

![Night Shift: a candlelit desk under an arched, rain-streaked window](public/og.jpg)

## What it is
Night Shift is a focus timer for late-night studying, staged as a cinematic candlelit room in
real-time WebGL. Its one rule: **every spooky element is a working control.**

| In the room | What it does |
|---|---|
| The candle | Your timer. The wax melts as time passes. Click it (or press Space) to light or pause. |
| The flame | Session state: steady while focused, gutters when paused, snuffed (with smoke) on breaks. |
| Ghosts | Distractions. Leave the tab mid-session and a ghost has drifted in when you come back. |
| The fog | Thickens with every ghost. Finish the session and the ghosts are banished. |
| The window sky | Your daily goal. The moon crosses the arch as you finish sessions; reach the goal and dawn breaks. |
| The grimoire | Tonight's task, inked on the open page. |
| The window sill | Your history: every finished session becomes a tome. Hover one to see what you studied. |
| The ledger (L) | Nights survived, the last seven nights drawn as candles, ghosts per session, export. |
| Sound | Generated live with the Web Audio API: rain, wind, candle crackle, a bell at the end. |

Private by design (no accounts; everything stays in your browser), keyboard-first
(Space · B · M · L · S · Esc), respects `prefers-reduced-motion`, works on phones, and falls back to
a 2D candle if WebGL is unavailable.

## Run it locally
```bash
npm install
npm run dev
```
Open http://localhost:5173. Tests: `npm test` · Type check: `npm run typecheck` · Lint: `npm run lint`.

## How Kiro was used
See [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md) for the full log. In short:
- **Spec-driven:** `.kiro/specs/night-shift/`: EARS requirements, a design with a pure timer state
  machine and 9 correctness properties, and milestone-ordered tasks.
- **Steering:** `.kiro/steering/`: product, tech, structure, and a file-matched design system that
  loads only when UI or scene files are touched. Kiro added a rule to it after a crash.
- **Custom agents + hooks:** `.kiro/agents/candlemaker.json` (builder; hooks print the next tasks on
  spawn, type-check after every write and run the tests on stop; Playwright MCP for screenshot
  verification) and `.kiro/agents/art-director.json` (visual QA through Playwright MCP).
- **Property-based testing:** fast-check tests for every property; they caught three real bugs.
- Art direction notes, screenshots and briefs: [docs/art-direction/](docs/art-direction/).

## Tech
Vite, React, TypeScript, three.js (react-three-fiber, drei, postprocessing), custom GLSL shaders,
GSAP, zustand, zod, Web Audio, Vitest, fast-check.

## Credits
- 3D models: [Poly Haven](https://polyhaven.com) (CC0): brass candleholders, encyclopedia book set,
  gothic cabinet, lantern. Details in [public/models/ASSETS.md](public/models/ASSETS.md).
- Wood and paper textures and the share image were generated for this project.
- All audio is synthesized in code; no recorded music or samples.

## License
[MIT](LICENSE)
