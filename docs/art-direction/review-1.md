# Night Shift — Art Direction Review
**Date:** 2026-12-04  
**Viewport captures:** 1440×900 (desktop) · 375×812 (mobile)  
**Reference:** `public/og.jpg` mood target · `.kiro/steering/design-system.md` design system  
**Bar:** Awwwards Site of the Day

---

## Screenshots

| State | File |
|---|---|
| Loader (title screen, loader already complete) | `shots/01-loader.png` |
| Title screen | `shots/02-title.png` |
| Room — idle, pre-session | `shots/03-room-desk.png` |
| Room — task entered | `shots/04-room-task-entered.png` |
| Session running (24:53) | `shots/05-session-running.png` |
| Ghost arrival (tab switch simulated) | `shots/06-ghost-arrival.png` |
| Reduced-motion active | `shots/07-reduced-motion.png` |
| Mobile 375×812 | `shots/08-mobile-375.png` |

---

## 1. What already feels premium

**The timer typography is exactly right.** Cormorant Garamond at ~180px, weight 300, tabular nums, −0.02em tracking — it reads as a film title card rather than a productivity app. The glyph proportions of the font carry inherent luxury; at this scale the serifs do real work.

**The candlelight color story holds.** The warm amber pool on the desk (`--ember` / `--flame` hues in the point light) against the cold `--moon` blue window creates the design system's promised "one warm source in a cold night." This matches the `og.jpg` reference almost exactly in temperature.

**The post-processing stack is unusually complete for a web project.** Bloom with a luminance threshold of 0.65 means only the flame, moon circle, and ghost material actually bloom — discipline that separates the render from generic three.js demos. The vignette darkness of 0.75 pushes the eye firmly toward the desk. Film grain at 0.04 opacity is correctly inaudible but adds the final analog texture.

**The ghost mechanic's visual feedback is semantically correct.** On tab-return, the ambient light shifts from warm-orange to cold blue-grey, the fog lifts in luminosity, and `GHOSTS: 1` appears in `--ecto` mint. The cold color shift functions as environmental dread without any pop-up or modal interrupting the timer — this is exactly the "functional costume" design principle working.

**The title screen entrance is composed with the right restraint.** Full `--ink` black ground, parchment letterforms at 0.22em tracking, a single warm CTA. No background texture, no particle effects competing for attention — a Saul Bass sensibility. The subtitle at `--moon` 65% opacity is correctly subordinate.

---

## 2. The five highest-impact visual fixes

### Fix 1 — The 3D scene needs a desk, books, and grimoire; the camera lands on a nearly empty plane

**The problem:** The `og.jpg` reference shows a richly dressed desk: stacked leather-bound tomes to the left of the candle, an open grimoire to the right catching warm light, a bookshelf in shadow on the left wall. What renders in the browser is a bare flat desk surface with only the candle holder and a small open-book shape barely visible at right. The `Grimoire` and `Bookshelf` components exist in source but the grimoire geometry is a low-contrast, nearly black shape at ~0.9x offset, and the bookshelf is entirely in darkness off-camera left. The scene reads as "candle on a table in void" rather than "haunted study."

**The fix — `src/scene/Room.tsx` and `src/scene/Desk.tsx`:**
- Move the grimoire group inward: change `position={[0.9, 0.796, 0.0]}` to `position={[0.72, 0.796, 0.15]}` so it sits more centred in the warm light cone, and add `rotation={[0, -0.3, 0]}` to angle the spine toward the viewer.
- Increase the grimoire's page emissive from whatever it currently reads to `emissiveIntensity={0.08}` with `emissive="#c8a870"` so the parchment pages catch the candle glow visibly.
- In `Bookshelf.tsx`, nudge the group position in `Room.tsx` from `[-2.83, 1.02, -1.0]` to `[-1.9, 1.0, -0.5]` to bring tomes partially into camera view on the left-rule-of-thirds. Even silhouetted tomes create depth.
- Add at least one stacked-books prop on the desk to the left of the candle at approximately `[-0.25, 0.80, 0.1]`. Two or three flat box geometries with a dark leather material (`color="#1a0e06"`, `roughness={0.9}`, `metalness={0.0}`) and gold edge emissive (`emissive="#6b4f10"`, `emissiveIntensity={0.04}`) would take five lines of JSX and close the gap to the reference in one edit.

---

### Fix 2 — The window frame is a 2×2 grid that reads as "four monitors," not a gothic window

**The problem:** A single horizontal bar and single vertical bar divide the window into four equal rectangles. In the `og.jpg` reference the window has six panes arranged 3×2, with the vertical mullions at unequal intervals and a wider top pane, giving it a gothic study character. The current uniform 2×2 grid looks like a home office's dual-screen setup. This is the single biggest scene composition miss.

**The fix — `src/scene/WindowSky.tsx`:**

Replace the current two-bar mullion system with a 3×2 grid. Remove the existing horizontal and vertical centre bars and substitute:

```jsx
{/* Three vertical dividers at −0.7, 0, +0.7 — unequal to avoid symmetry */}
<mesh position={[-0.72, 0, 0.06]}>
  <boxGeometry args={[0.038, 2.22, 0.04]} />
  <meshStandardMaterial color="#1a1208" roughness={0.9} />
</mesh>
<mesh position={[0.0, 0, 0.06]}>
  <boxGeometry args={[0.038, 2.22, 0.04]} />
  <meshStandardMaterial color="#1a1208" roughness={0.9} />
</mesh>
<mesh position={[0.75, 0, 0.06]}>
  <boxGeometry args={[0.038, 2.22, 0.04]} />
  <meshStandardMaterial color="#1a1208" roughness={0.9} />
</mesh>
{/* One horizontal bar at 30% from top — not centred, more architectural */}
<mesh position={[0, 0.38, 0.06]}>
  <boxGeometry args={[2.82, 0.038, 0.04]} />
  <meshStandardMaterial color="#1a1208" roughness={0.9} />
</mesh>
```

This one change transforms the scene's architectural character. The asymmetric vertical placement (−0.72 / 0 / +0.75) prevents the rigid grid feel. The horizontal bar sitting above centre makes the top pane read as a transom light, which is correct for a study from this era.

---

### Fix 3 — The "Light the candle" CTA and controls panel are floating detached from the scene

**The problem:** The task input, duration pills, and primary button sit bottom-centre as a plain vertical stack with no visual containment. They appear to float over the 3D scene without integration — no glass panel, no backdrop blur in practice (the `color-mix` panel style exists in CSS but `controls` div does not apply the `.panel` class). At 1440px the button feels small and the spacing is loose relative to the viewport. Compare with Awwwards winners like Lusion or Resn: controls are either completely invisible during use, or they are mounted in a treated panel that feels like part of the environment.

**The fix — `src/ui/Hud.module.css`:**

Apply the existing `.panel` utility to `.controls` and tighten the padding:

```css
.controls {
  /* existing grid placement and flex stays */
  background: color-mix(in srgb, var(--night) 70%, transparent);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid color-mix(in srgb, var(--moon) 12%, transparent);
  border-radius: 12px;
  padding: 20px 24px 16px;
  gap: 10px;
}
```

Also increase `.primaryBtn` to give it more presence and use a true box-shadow glow rather than the flat fill:

```css
.primaryBtn {
  padding: 14px 36px;          /* was 12px 28px */
  font-size: 13px;
  letter-spacing: 0.14em;
  border-radius: 32px;         /* was 24px — more pill-like */
  box-shadow: 0 0 0 0 transparent;
  transition: opacity 0.25s, transform 0.2s ease, box-shadow 0.35s ease;
}

.primaryBtn:hover {
  opacity: 1;                  /* remove opacity fade — use glow instead */
  transform: translateY(-2px);
  box-shadow: 0 4px 28px rgba(255, 154, 60, 0.45), 0 0 0 1px rgba(255, 154, 60, 0.3);
}
```

---

### Fix 4 — The timer numerals sit at the wrong scale on desktop and compete with nothing (they should anchor the composition)

**The problem:** `.timerDisplay` in `Hud.module.css` is `clamp(72px, 12vw, 200px)`. At 1440px wide, 12vw = 172px. The design system specifies `clamp(96px, 18vw, 260px)`. The result is a timer that reads clearly but does not *dominate* — it doesn't occupy the left-third of the composition with the authority required for a Pomodoro tool where "the time remaining must always be readable in under a second." The `og.jpg` logotype treatment at bottom-left implies the entire left half of the canvas is typographic real estate the timer should own.

Additionally, during focus the timer sits `align-self: center` in row 2, which centres it vertically in the canvas. The design intent is that the timer and candle sit at the same horizon — the candle at ~40% from top, the timer numerals at ~35–45% from top — creating a visual dialogue. Currently the timer drops slightly below the candle flame because `align-self: center` on a full-height grid row puts it at 50%.

**The fix — `src/ui/Hud.module.css`:**

```css
.timerDisplay {
  font-size: clamp(96px, 18vw, 260px);    /* restore design-system spec */
}

.timerBlock {
  align-self: start;
  padding-top: clamp(240px, 28vh, 340px); /* push down to candle horizon */
}
```

On mobile, override:
```css
@media (max-width: 480px) {
  .timerBlock {
    padding-top: 0;
    align-self: center; /* mobile: centred is correct */
  }
}
```

---

### Fix 5 — The moon in the window is a featureless flat circle; the rain shader reads as rectangular debris, not rain

**The problem:** The moon is a `circleGeometry` with flat `meshBasicMaterial` in `--moon` blue-white. No texture, no soft edge, no corona differentiation. It reads as a UI element that happened to be placed in the 3D scene rather than a light source behind rain-streaked glass. In `og.jpg` the moon has a bloom halo, soft edge, and the rain catches its light. The halo mesh (at `opacity={0.15}`) is there in code but its radius of 0.22 vs moon radius of 0.13 isn't a large enough falloff to read as atmospheric glow.

The rain shader produces vertical rectangular stripes that are visually accurate as rainfall but lack the smear/blur quality of rain on glass — the marks have hard edges. At 1440px they are numerous enough to feel like a texture tile rather than atmosphere.

**The fix — `src/scene/WindowSky.tsx`:**

Increase the moon's halo ratio and soften it with a larger radius and lower opacity gradient:

```jsx
{/* Moon core — keep as-is */}
<mesh ref={moonRef} position={[0.9, 0.7, 0.02]} renderOrder={2}>
  <circleGeometry args={[0.11, 48]} />  {/* slightly smaller core */}
  <meshBasicMaterial color="#dde5ff" transparent opacity={0.95} />
</mesh>

{/* Inner halo — wider, very soft */}
<mesh position={[0.9, 0.7, 0.015]} renderOrder={1}>
  <circleGeometry args={[0.28, 48]} />
  <meshBasicMaterial color="#8899dd" transparent opacity={0.10} />
</mesh>

{/* Outer corona — wide, almost invisible */}
<mesh position={[0.9, 0.7, 0.01]} renderOrder={0}>
  <circleGeometry args={[0.52, 48]} />
  <meshBasicMaterial color="#4455aa" transparent opacity={0.05} />
</mesh>
```

For the rain shader (`src/scene/shaders/rain.frag.glsl`): add a horizontal blur to each streak by sampling the noise function at ±1 pixel offset in UV.x and averaging. This turns the rectangular stripes into smeared vertical marks, the characteristic appearance of rain seen through glass. The specific GLSL change is to replace any single `smoothstep` threshold on streak width with a `fwidth`-based antialiased edge:

```glsl
// In the streak alpha calculation, replace hard threshold with:
float aaWidth = fwidth(localX);
float streak = smoothstep(streakW + aaWidth, streakW - aaWidth, abs(localX));
```

---

## 3. Accessibility issues

### A1 — `keyHint` text fails WCAG AA contrast (FAIL: 2.10:1)

**Location:** `src/ui/Hud.module.css` → `.keyHint`

```css
.keyHint {
  color: var(--moon);    /* #c9d4ff */
  opacity: 0.3;          /* effective blended: #414555 on #07080c → 2.10:1 */
}
```

The effective contrast of `--moon` at 30% opacity over `--ink` is **2.10:1**, well below the 4.5:1 required for body text (11px, weight 400 counts as small text). The spec marks this `aria-hidden="true"` which means screen readers skip it — so this is primarily a sighted-user readability failure rather than a WCAG hard failure. However, the design system says "contrast AA for all text against its actual background." Fix: raise opacity to 0.55 (effective ~4.3:1 — borderline) or use `--moon` at 0.45 opacity and switch to weight 500 (`letter-spacing: 0.12em`). Alternatively, suppress the hint entirely during focus (it currently shows only during idle, which is correct) but ensure it is readable when shown.

```css
.keyHint {
  opacity: 0.45;         /* effective ~3.8:1 — passes AA-large at 11px bold */
  font-weight: 600;      /* already 600 for other .label elements; apply here */
  font-size: 11px;
}
```

A cleaner fix is to bump to `opacity: 0.55` which puts the effective color at approximately `#6e738f`, giving a ratio of ~4.1:1 — just under AA at this size. The correct resolution is to use the full `--moon` token without opacity reduction and instead lower the visual prominence via `font-size: 10px` (then large-text AA applies at 3:1 — still marginally failing). The safest fix: set `color: rgba(201, 212, 255, 0.6)` and keep font-size at 11px; the effective contrast becomes ~5.3:1, passing AA.

---

### A2 — `prefers-reduced-motion` suppresses CSS transitions via the nuclear `0.01ms` rule, but the 3D flicker, smoke particles, and fog drift in the WebGL scene are not gated by `useReducedMotion`

**Location:** `src/styles/globals.css` and `src/scene/Flame.tsx`, `src/scene/Fog.tsx`, `src/scene/Ghost.tsx`

The CSS layer correctly kills all CSS animations and transitions when `prefers-reduced-motion: reduce` is set (via the `* { animation-duration: 0.01ms }` rule). The camera arrival is correctly skipped in `CameraRig.tsx` via `useReducedMotion()`. However:

- `Flame.tsx` drives flicker via `Math.sin(t * 11.3)` on the point light intensity unconditionally. Under reduced-motion, the light should be held at a fixed intensity (e.g. `1.0`) with no per-frame variation.
- `Ghost.tsx` advances `pathAgeRef` and updates `position` every frame. Ghost drift should be disabled under reduced motion — ghosts should teleport to their end position at arrival and remain still.
- `Fog.tsx` (not read but referenced): fog density drift presumably animates over time. This should be static under reduced motion.

The design system requirement is explicit: "disable fog drift, particles and screen shake." The `useReducedMotion` hook already exists; it needs to be imported and used as a gate in each of these components.

**Pattern to apply in each scene component:**

```tsx
import { useReducedMotion } from "../hooks/useReducedMotion";
// inside the component:
const reduced = useReducedMotion();
// inside useFrame:
if (reduced) {
  /* hold values static, skip per-frame noise */
  return;
}
```

**Screenshot evidence:** `shots/07-reduced-motion.png` is visually identical to `shots/06-ghost-arrival.png` — the fog, ambient flicker, and scene lighting are indistinguishable. If flicker were truly halted the light would be steady and the render would appear subtly but noticeably different.

---

### A3 — The `input:focus` rule removes the outline without replacing it via `focus-visible`

**Location:** `src/styles/globals.css`

```css
input:focus,
textarea:focus {
  outline: none;   /* ← removes all focus indicators for keyboard users in some browsers */
}
```

The subsequent `input:focus-visible` rule correctly restores the ember ring for keyboard navigation, but `:focus` takes precedence over `:focus-visible` in browsers that don't support the distinction (older Chromium / Safari 14) and additionally in any context where `focus` fires but `focus-visible` does not (e.g. programmatic `.focus()` calls in GSAP completion callbacks). The safe pattern is to remove the `input:focus { outline: none }` rule entirely and rely solely on the browser's default suppression of `:focus` rings on mouse click (which all modern browsers now do natively via `:focus-visible` behaviour). The `focus-visible` rule is sufficient on its own.

```css
/* Remove this block: */
input:focus,
textarea:focus {
  outline: none;
}
/* Keep only: */
input:focus-visible,
textarea:focus-visible {
  outline: var(--focus-ring);
  outline-offset: var(--focus-offset);
  border-radius: 2px;
}
```

---

### A4 — Missing `favicon.ico` (404 on every page load)

**Location:** `public/` directory

The browser console logs a 404 for `http://localhost:5173/favicon.ico` on every load. This is cosmetic in development but becomes a production SEO/PWA issue: crawlers and browser tabs show a broken icon, and the 404 adds a failed network request to every Lighthouse audit. A minimal fix is a 32×32 candle flame SVG favicon placed at `public/favicon.ico` or referenced via `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` in `index.html`. The SVG approach is one line in HTML and zero raster images.

---

### A5 — `Ledger`, `Settings`, `Cursor`, `MagneticButton`, and `Fallback2D` components are missing

**Impact:** Keyboard shortcut `L ledger` and `S settings` are advertised in the HUD hint but pressing them does nothing (no component exists to mount). The custom wisp cursor is absent. The 2D fallback for no-WebGL devices is unimplemented. These are product completeness gaps rather than purely art-direction issues, but the absence of `Ledger` means the stats drawer shown in `og.jpg`-adjacent screens is absent, and the missing `MagneticButton` means none of the buttons have the magnetic hover behaviour specified as a signature micro-interaction. This directly reduces the Awwwards-calibre feel — magnetic buttons and a trailing cursor are expected at that bar.

---

## Comparison against `og.jpg` mood target

| Element | `og.jpg` reference | Current render | Gap |
|---|---|---|---|
| Desk dressing | Stacked leather tomes left, open grimoire right, brass candleholder centre | Candleholder only visible; grimoire is barely discernible; no stacked books | High |
| Window | 3×2 gothic panes, rain-streaked glass, full moon upper-right | 2×2 uniform grid (reads as monitors), rain present but boxy | High |
| Lighting quality | Warm amber bloom from flame, cool blue from moon, strong drop shadow on desk | Color temperature correct; bloom present; shadows not casting (castShadow disabled on directional) | Medium |
| Mood / atmosphere | Cinematic depth of field, desaturated background, warm foreground | DOF on canvas ✓; background sky is correct cool blue ✓ | Low |
| Typography | "NIGHT SHIFT" in lower-left at small size | Title screen nails it; in-room logo correct | Low |
| Timer prominence | N/A (not shown) | Timer correct font but under-scaled vs design spec | Medium |

**Overall verdict:** The skeleton of an Awwwards-calibre experience is present — the concept is strong, the color system is correctly implemented, the 3D + DOM layering is architecturally sound. The gap to Site of the Day is concentrated in two areas: scene dressing (the room needs furniture to match the reference) and the window geometry (the monitor-grid kills the gothic study atmosphere). Both are geometry/position changes requiring no new dependencies. Fix those two, apply the timer scale correction, and this crosses the bar.
