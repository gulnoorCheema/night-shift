# Design: Night Shift

## 1. Architecture

```
            +-------------------- React (App.tsx phase router) -------------------+
            |                                                                     |
 DOM layer: |  Loader -> Title -> Hud / Ledger / Settings / Cursor (GSAP)          |
            |                         |  actions                                  |
            |                         v                                           |
            |               zustand store (useNightStore)  <---- persistence.ts   |
            |                 |  wraps pure reducers from src/domain               |
            |                 v  selectors                                         |
 3D layer:  |  <Canvas> Room: Candle, Flame, Ghosts, Fog, WindowSky, Grimoire,      |
            |            Bookshelf, Desk, CameraRig, Effects (useFrame animation)  |
            |                                                                     |
 Side FX:   |  audio/engine.ts (Web Audio)   hooks/useVisibilityGhosts            |
            +---------------------------------------------------------------------+
```

- **Domain** (`src/domain`) is pure TypeScript and owns all rules. The store calls domain
  functions and persists the result. UI and scene only read state and dispatch actions.
- A single `tick` is driven by `requestAnimationFrame` in the store host (1x per frame, cheap):
  it calls `timer.reduce(state, { type: "TICK", now })`, which completes the session when
  `now >= endsAt`. Visual progress is derived from `progress(state, now)` inside `useFrame`.

## 2. Domain model

```ts
type Phase = "idle" | "focus" | "paused" | "break" | "breakPaused";

interface TimerState {
  phase: Phase;
  durationMs: number;        // planned length of the current focus or break
  endsAt: number | null;     // set while running (focus / break)
  remainingMs: number;       // authoritative while paused or idle
  ghosts: number;            // distractions in current focus session
  hiddenSince: number | null;
  startedAt: number | null;
  task: string;
}

type TimerEvent =
  | { type: "START"; now: number; durationMs: number; task: string }
  | { type: "PAUSE"; now: number }
  | { type: "RESUME"; now: number }
  | { type: "TICK"; now: number }
  | { type: "HIDDEN"; now: number }
  | { type: "VISIBLE"; now: number }
  | { type: "START_BREAK"; now: number; durationMs: number }
  | { type: "ABANDON"; now: number };

function reduce(s: TimerState, e: TimerEvent): { state: TimerState; effects: Effect[] };
type Effect =
  | { type: "SESSION_COMPLETED"; record: SessionRecord }
  | { type: "SESSION_ABANDONED"; record: SessionRecord }
  | { type: "GHOST_ARRIVED"; count: number }
  | { type: "BREAK_ENDED" };

function remaining(s: TimerState, now: number): number; // endsAt - now while running, else remainingMs; clamped >= 0
function progress(s: TimerState, now: number): number;  // 1 - remaining/duration, in [0, 1]
```

### State machine
```
 idle --START--> focus --PAUSE--> paused --RESUME--> focus
 focus --TICK(now>=endsAt)--> idle  [+SESSION_COMPLETED]
 focus|paused --ABANDON--> idle      [+SESSION_ABANDONED]
 idle --START_BREAK--> break --PAUSE--> breakPaused --RESUME--> break
 break --TICK(now>=endsAt)--> idle   [+BREAK_ENDED]
 focus: HIDDEN sets hiddenSince; VISIBLE adds a ghost if now - hiddenSince > 5000
 Events not listed for a phase are ignored (state returned unchanged, no effects).
```

### Day boundary, streaks, stats (`streak.ts`)
- `nightKey(ts, tzOffsetMin)` returns `YYYY-MM-DD` of `ts - 4h` in local time (R6.5).
- `streak(records, now)`: consecutive nightKeys ending at today (or yesterday, if today is empty
  so far) that contain >= 1 completed record.
- `weekly(records, now)`: minutes per nightKey for the last 7 nights, zero-filled.

### Persistence (`persistence.ts`)
`{ version: 1, settings, history: SessionRecord[], active: TimerState | null, introSeenOn: string | null }`
validated with zod; on failure return defaults.

## 3. Scene design

| Object       | Build                                                                                  | Driven by |
|--------------|----------------------------------------------------------------------------------------|-----------|
| Desk & room  | Simple boxes/planes, `MeshStandardMaterial` with roughness; optional wood/paper textures | static |
| Candle       | Lathe geometry for wax with drips; `scale.y = mix(0.15, 1, 1 - progress)`; wick on top | progress |
| Flame        | Billboard plane, custom shader: teardrop SDF + FBM noise, additive blending; `PointLight` with noise flicker (intensity 1.2-1.8); gutter = lower and bluer; snuff = scale to 0 + smoke sprites | phase |
| Window/sky   | Plane with gradient shader (night -> dawn uniform), moon sprite on an arc, rain-on-glass shader (moving droplets from a hash function) | sessions today / goal |
| Ghosts       | Icosphere-based body with vertex wobble + fresnel rim shader in `--ecto`, transparent, drifting along Catmull-Rom paths; enter tween from the dark corner | ghosts |
| Fog          | `scene.fog` (FogExp2) density 0.04 + 0.025*ghosts (capped), plus 3-4 large noise planes drifting | ghosts |
| Grimoire     | Two curved page planes, drei `<Text>` with the task, slight page flutter | task |
| Bookshelf    | `InstancedMesh` of tomes; height ~ focused minutes, hue varies by task hash; hover via raycast -> HUD tooltip; DOM list mirror for keyboard/screen readers | history |
| Camera rig   | GSAP timeline animates a `{pos, target}` proxy, applied in `useFrame`; pointer parallax <= 2deg | phase/intro |
| Effects      | Bloom (luminance threshold so only flame/moon/ghosts bloom), Vignette, Noise (film grain), subtle ChromaticAberration, DOF focused on candle (disabled on low perf) | perf |

Lighting: one warm point light at the flame (shadows on, 1024 map), a dim cold directional
"moonlight" through the window, a very low hemisphere fill. Tone mapping ACES, sRGB output.

## 4. Audio design (`audio/engine.ts`)
- Rain: white noise -> bandpass (800-1200 Hz) + highpass, slow LFO on gain.
- Wind: brown noise -> lowpass with LFO-modulated cutoff.
- Crackle: random short noise bursts through a highpass, Poisson-timed (avg 6/s) while the candle is lit.
- Bell: 3 inharmonic sine partials with exponential decay. Chime: two-note triangle arpeggio.
- Ghost arrival: low sine glide + filtered noise swell.
- One master gain; mute fades over 0.3s.

## 5. Correctness properties (fast-check)

- **P1 Remaining time is bounded**: for any valid event sequence, `0 <= remaining(s, now) <= s.durationMs`.
- **P2 Pause/resume preserves remaining time**: for any running state and any `t1 <= t2`,
  `remaining(reduce(reduce(s, PAUSE@t1), RESUME@t2), t2) == remaining(s, t1)`.
- **P3 Completion happens exactly once**: for any event sequence starting with a single START, the
  number of `SESSION_COMPLETED` effects is <= 1, and it is 1 iff a TICK with `now >= endsAt` occurs
  before any ABANDON.
- **P4 Ghosts only grow during focus and only on long absences**: `ghosts` never decreases within a
  session; HIDDEN/VISIBLE pairs while paused or on break never change it; a pair with gap <= 5000ms
  never adds a ghost.
- **P5 Ignored events are no-ops**: events invalid for the current phase return a state deep-equal
  to the input and no effects.
- **P6 Progress is monotonic while running**: for `now1 <= now2` with no events between,
  `progress(s, now1) <= progress(s, now2)`, and progress is in `[0, 1]`.
- **P7 Night key boundary**: all local times from 04:00 on day D through 03:59 on day D+1 map to
  the same nightKey (D); 03:59 on day D maps to D-1.
- **P8 Streak is order-independent**: `streak(shuffle(records), now) == streak(records, now)`, and
  adding a record never decreases the streak.
- **P9 Persistence round-trip**: `load(save(x)) deep-equals x` for any valid state; `load(arbitraryString)`
  never throws.

## 6. Error handling
- WebGL context loss: show the 2D fallback and keep the timer running (state is outside the canvas).
- Audio blocked: keep muted; show sound toggle state honestly.
- Storage unavailable (private mode): run in memory, show a one-time note in Settings.

## 7. Deployment
Vite static build -> Vercel. `index.html` includes title, description, theme-color `#07080c`,
Open Graph image `/og.jpg`.
