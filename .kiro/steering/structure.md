---
inclusion: always
---

# Project structure

```
src/
  main.tsx                 entry; mounts <App/>
  App.tsx                  phase router: loading -> title -> arrival -> room
  domain/                  PURE logic, no React/three/GSAP
    timer.ts               focus/break state machine (reducer + selectors)
    session.ts             session records, completion, ghost counting
    streak.ts              nights-survived streak + weekly stats
    persistence.ts         versioned localStorage schema (zod), load/save
    __tests__/             *.test.ts and *.prop.test.ts (fast-check)
  store/
    useNightStore.ts       zustand store wiring domain reducers + persistence
  scene/                   everything inside <Canvas>
    Room.tsx               composes the scene, lights, camera rig
    Candle.tsx             wax mesh scaled by progress, flame shader, point light flicker
    Flame.tsx              flame material (noise shader) + smoke particles on snuff
    WindowSky.tsx          sky gradient + moon arc + dawn, rain-on-glass shader
    Ghost.tsx              translucent fresnel ghost, drifting path
    Fog.tsx                volumetric-ish fog planes, density from ghost count
    Grimoire.tsx           open book with tonight's task text
    Bookshelf.tsx          tomes = completed sessions (instanced meshes)
    Desk.tsx               desk, walls, props
    CameraRig.tsx          GSAP-driven camera arrival + subtle parallax to pointer
    Effects.tsx            postprocessing stack + PerformanceMonitor
    shaders/               *.glsl
  ui/                      DOM overlay (above the canvas)
    Loader.tsx             match strike + 000-100 counter
    Title.tsx              split-letter title, "Enter the room"
    Hud.tsx                big numerals, task, controls, moon-phase goal dots
    Ledger.tsx             stats drawer
    Settings.tsx           durations, daily goal, sound levels
    Cursor.tsx             custom wisp cursor (disabled on touch / reduced motion)
    MagneticButton.tsx
    Fallback2D.tsx         non-WebGL room
  audio/
    engine.ts              Web Audio graph: rain, wind, crackle, bell, master gain
  hooks/
    useVisibilityGhosts.ts visibilitychange -> ghost events during focus
    useReducedMotion.ts
    useKeyboard.ts         Space start/pause, B break, M mute, L ledger, Esc close
  styles/
    tokens.css             design tokens (see design-system steering)
    globals.css
public/
  textures/                generated textures (wood, paper, moon) - optional, scene works without
  og.jpg                   share image
```

## Conventions
- PascalCase for components, camelCase for everything else.
- Keep files under ~200 lines; split shaders and sub-meshes out when they grow.
- One store, accessed with selectors: `useNightStore(s => s.timer.phase)`.
