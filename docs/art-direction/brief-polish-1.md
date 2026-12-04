# Polish brief 1

Sources: `docs/art-direction/review-1.md` (art-director agent, Playwright screenshots in
`docs/art-direction/shots/`) + a manual browser review at 1440x900. Goal: close the gap to an
Awwwards Site of the Day and to the mood of `public/og.jpg`. Do these in order; each must keep
typecheck, tests and build green.

## P0: things that are broken or invisible
1. **Ghosts are invisible.** In `shots/06-ghost-arrival.png` the HUD says "GHOSTS 1" and the light
   turns cold, but no ghost is visible in the room. Ghosts must be clearly visible, but tasteful:
   place them within the camera frustum (in the shadows beside/behind the desk, partly in front of
   the window so they silhouette against it), scale so a ghost is roughly 15-25% of frame height,
   fresnel rim in `--ecto`, additive or soft alpha so they glow in bloom. Arrival: a GSAP timeline
   that fades and drifts the ghost in over ~1.6s from the dark edge. Verify by reasoning about
   camera position and frustum, and log ghost world positions in dev.
2. **Loader takes ~14 seconds.** The counter sits at 000 for ~6s and at 100 for ~5s. The real
   load is fast. Make the loader track real progress with a minimum display of 1.8s and a maximum of
   4s total including the match flare, then go straight to the title.
3. **Accessibility fails**: A1 key-hint contrast, A2 3D motion (flame flicker, ghost drift, fog drift,
   smoke) not gated by `useReducedMotion`, A3 `input:focus { outline: none }`, A4 missing favicon (add
   an SVG candle favicon). Apply the fixes in review-1.md.

## P1: composition and the room
4. **Camera and framing.** Bring the camera closer and lower so the desk fills the lower half of
   the frame, the candle sits on the right-third vertical line at about 45% from the top, and its
   flame is clearly the brightest point in the image. Keep the window in the upper half behind the
   candle so the moon sits upper-right like `og.jpg`. On mobile (portrait), reframe so the
   candle is centered and the timer sits above it without covering the flame.
5. **Dress the desk** to match `og.jpg`: a stack of 3-4 leather tomes left of the candle (dark
   leather, gold-edge emissive, slight random rotation), the grimoire right of the candle angled
   toward the viewer and catching warm light (pages use `paper.jpg`, gentle page curl), a quill
   in an inkwell, and a brass candleholder with a saucer. Make sure `wood.jpg` is visible on the desk
   top (repeat ~2x1, roughness ~0.7) and the desk has a front edge with a bevel.
6. **The room must have shape.** Add a back wall with a subtle plaster/noise material, a window
   recess (sill + reveal depth) so the window sits *in* the wall, and the bookshelf brought
   partly into frame on the left as a silhouette lit by candle spill. No void edges anywhere.
7. **Gothic window**: replace the 2x2 grid with an arched-top window (rounded or pointed arch)
   and 3 columns x 2 rows of panes with a transom (see review-1 Fix 2). Thick, dark wood mullions.
8. **Rain on glass**: replace rectangular streaks with real rain-on-glass: small round droplets
   that sit and occasionally slide down leaving thin trails, plus a slight blur/refraction of the
   sky behind (offset sky UVs by droplet normals). Antialias with `fwidth`. Density moderate; it is
   atmosphere, not a texture tile.
9. **Moon**: soft limb, faint surface detail from noise, a large soft halo that blooms; moonlight
   rakes in through the window as a cold directional light with shadows.
10. **Lighting and shadows**: the candle point light casts soft shadows (the holder and books cast
    onto the desk); enable `castShadow`/`receiveShadow` where it matters. Warm falloff should
    reach the grimoire and the front of the book stack. Keep everything else in deep blue shadow.

## P2: HUD and typography
11. Timer scale `clamp(96px, 18vw, 260px)`, aligned to the candle's horizon on desktop (review-1 Fix 4).
12. Controls in a glass panel with backdrop blur, pill primary button with ember glow on hover
    (review-1 Fix 3). During focus, fade non-essential controls to ~35% opacity after 4s idle and
    bring them back on pointer move or key press.
13. Ghost counter: show it as small glowing ghost glyphs (SVG) plus the number, in `--ecto`.

## Out of scope for this pass
Ledger, settings, cursor, magnetic buttons, 2D fallback polish (that's Milestone C).
