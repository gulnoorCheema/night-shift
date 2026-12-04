# Polish brief 2

Source: manual browser review of polish pass 1 at 1440x900 (03:40 PT). Pass 1 changed the right
numbers but several results don't show on screen. This pass is judged ONLY by screenshots: every
item lists an acceptance check that must be visible in a saved screenshot in
`docs/art-direction/shots/pass2-*.png`. Reference: `public/og.jpg`.

What pass 1 got right (keep): glass controls panel, ghost glyph counter, faster loader, a11y fixes.

## 1. Real models (new assets in `public/models/`, see `public/models/ASSETS.md`)
- Replace the procedural candleholder with ONE holder from `brass_candleholders.glb` (log the node
  names, pick the best single holder, discard the others). The wax candle (existing lathe mesh,
  still scaled by progress) stands in its cup; the flame sits on the wick.
- Replace the procedural book boxes with `book_encyclopedia_set_01.glb`: a lying stack of 3-4
  books left of the candle (clone + rotate 90deg to lie flat, small random yaw), plus optionally one
  upright row on the shelf.
- Use `gothiccabinet_01.glb` as the bookshelf against the left wall, partly in frame.
- Put `lantern_01.glb` (unlit) on the windowsill as a silhouette.
- All models `castShadow` + `receiveShadow`; materials keep their PBR maps; slight roughness
  increase if they look plasticky under the candle.
- Preload with `useGLTF.preload` so the loader's progress covers them.
**Accept:** `pass2-room-idle.png` shows the brass holder, the book stack and the cabinet clearly.

## 2. Camera framing
Current: the desk is a small table floating mid-frame. Target, like `og.jpg`: we're seated at the
desk. Camera fov 35-40, low (just above desk height) and close.
**Accept:** in `pass2-room-idle.png` the desk top spans at least 80% of frame width, the desk's
front edge sits in the bottom 20% of the frame, the candle flame is at roughly x 60-66%, y 38-46%,
and the window fills most of the upper half behind it.

## 3. The window must read as a window
Current: it reads as a porthole (a moon disc with a cross over it); panes, sky and rain are not
visible. Target: a tall window with an arched top set into the back wall, 3 columns x 2 rows of
panes, a visible night-sky gradient with clouds, the moon upper-right inside the glass, and
rain droplets on the panes catching moonlight.
**Accept:** `pass2-room-idle.png` shows a recognizable arched window, panes, the sky gradient and
visible droplets.

## 4. Ghosts: a figure, never a rectangle
Current: on ghost arrival a hard-edged grey rectangle appears (a fog plane). No figure is visible.
- Fog planes must NEVER show an edge: radial/alpha falloff to 0 at every border (multiply by
  `smoothstep` on UV distance from the center), depthWrite false.
- The ghost is a translucent shrouded figure: a draped-sheet silhouette (a tall lathe or capsule with
  a tattered hem from vertex noise, slight sway), fresnel rim in `--ecto`, soft inner glow, no
  cartoon face (at most two faint darker hollows for eyes). It hovers beside or behind the desk,
  silhouetted against the window, ~20% of frame height.
**Accept:** `pass2-ghost.png` (after summoning 1 ghost) shows a clearly readable ghost figure and
no hard-edged shapes anywhere.

## 5. Timer size and placement
Current: the numerals are so large they nearly touch the candle.
Use `clamp(80px, 12vw, 190px)`, keep them in the left third, vertically aligned near the candle's
horizon; they must never overlap the desk props or the flame.
**Accept:** in `pass2-lit.png` there is clear space between the timer and the candle.

## 6. Exposure and light
The room is too dark to read on a normal laptop screen. Raise exposure (toneMappingExposure ~1.2-1.4)
and the hemisphere fill slightly; the candle point light casts soft shadows (radius/PCFSoft,
2048 map) from the holder and books onto the desk; the warm pool reaches the grimoire. The back
wall shows subtle texture in the candle spill; corners fall off to deep blue-black.
**Accept:** in `pass2-lit.png` the desk wood grain, the book stack, the grimoire pages and the
cabinet are all readable, while the corners stay dark.

## 7. Loader
Currently ~6s to the title. Target: title visible within 3.5s of page load on a fast connection.

## 8. Mobile
**Accept:** `pass2-mobile.png` at 375x812: candle centered, timer above it without overlap,
controls panel fits without covering the flame.

Finish by listing every item with its screenshot filename.
