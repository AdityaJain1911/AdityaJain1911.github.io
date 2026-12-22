/**
 * Live values shared by the scroll timeline, the pointer and the WebGL scene. They change
 * every frame, so they live outside React. One object is enough: only one hero exists.
 */
export const heroState = {
  /** Where the story is: -1 the name, 0 to 5 a glass pane, 6 the road to the map */
  c: -1,
  /** How dark the stage is, 0 to 1 */
  dark: 0,
  /** Vortex to wordmark, 0 to 1 */
  intro: 0,
  /** Pointer in CSS px from the stage's top left, or null */
  pointer: null as { x: number; y: number } | null,
  /** The hovered or focused letter, or -1 */
  letter: -1,
  /** Where the DOM wordmark sits on the stage: left edge, baseline and font size in CSS px */
  word: { left: 0, baseline: 0, fontSize: 0 },
};

export const PANE_COUNT = 6;
/** Pane spacing around and down the spiral */
export const STEP = 1.95;
export const RISE = 2.25;
export const RADIUS = 2.55;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export type Rgb = readonly [number, number, number];
/** The scene writes sRGB straight to the screen, with no colour conversion. */
export const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
