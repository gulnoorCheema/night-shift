/**
 * layout.ts — single source of truth for the room's world-space layout (metres, Y up).
 *
 * Every scene component reads positions from here so the camera framing, the
 * window, the desk props and the ghosts always agree. Framing target (og.jpg):
 * seated at the desk, candle on the right third, arched window filling the
 * upper frame behind it.
 */

export const DESK_Y = 0.79;              // top surface of the desk
export const DESK = { cx: 0, cz: 0.3, w: 2.6, d: 1.4, thick: 0.08 } as const;

/** The back (window) wall plane. */
export const WALL_Z = -1.6;

/** Arched window set into the back wall. Rect part + semicircular arch on top. */
export const WINDOW = {
  cx: 0.35,       // centre x
  bottom: 1.0,    // sill height
  w: 1.7,         // opening width
  rectH: 0.55,     // height of the rectangular part (spring line = bottom + rectH)
  reveal: 0.3,    // depth of the opening into the wall
} as const;
export const WINDOW_R = WINDOW.w / 2;                       // arch radius
export const WINDOW_SPRING_Y = WINDOW.bottom + WINDOW.rectH; // where the arch starts
export const WINDOW_GLASS_Z = WALL_Z - 0.16;                 // mullions + rain plane
export const WINDOW_SKY_Z = WALL_Z - WINDOW.reveal - 0.02;   // sky plane, behind the reveal

export const CANDLE_POS: [number, number, number] = [0.28, DESK_Y, 0.1];
export const GRIMOIRE_POS: [number, number, number] = [0.66, DESK_Y + 0.006, 0.34];
export const BOOKSTACK_POS: [number, number, number] = [-0.42, DESK_Y, 0.02];

/** History tomes stand on the window sill, left of centre. */
export const SILL_TOMES_POS: [number, number, number] = [WINDOW.cx - 0.55, WINDOW.bottom + 0.03, WALL_Z + 0.1];

/** Camera framings. Desktop: seated, low, candle on the right third. */
export const CAMERA_DESKTOP = {
  pos: [0.05, 1.12, 1.9] as [number, number, number],
  target: [0.05, 1.1, 0.1] as [number, number, number],
  fov: 38,
};
/** Portrait / phone: step back and centre the candle. */
export const CAMERA_PORTRAIT = {
  pos: [0.28, 1.2, 2.55] as [number, number, number],
  target: [0.28, 1.12, 0.1] as [number, number, number],
  fov: 58,
};
/** Arrival starts outside the window, looking in. */
export const CAMERA_START = {
  // y chosen so the flight passes through the lower pane row, clear of the mullions
  pos: [0.35, 1.6, -4.2] as [number, number, number],
  target: [0.3, 1.2, 0.5] as [number, number, number],
};
