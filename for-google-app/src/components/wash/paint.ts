/** Shared 2D drawing helpers and colours for #carwash. */
export type Ctx = CanvasRenderingContext2D;

export const GOOGLE = {
  blue: '#4285f4',
  red: '#ea4335',
  yellow: '#fbbc05',
  green: '#34a853',
} as const;
export const FOUR = [GOOGLE.blue, GOOGLE.red, GOOGLE.yellow, GOOGLE.green] as const;

export interface Palette {
  /** The unwashed side */
  desk: string;
  paper: string;
  paperLine: string;
  scrawl: string;
  notes: readonly string[];
  /** The washed side */
  clean: string;
  card: string;
  line: string;
  ink: string;
  muted: string;
  /** Marks that are not lit yet */
  idle: string;
}

export const LIGHT: Palette = {
  desk: '#d3d6db',
  paper: '#eceae4',
  paperLine: '#b9bbbf',
  scrawl: '#55585e',
  notes: ['#e3d08c', '#dfb0a8', '#aebfd9', '#b3cbb1'],
  clean: '#f8fafd',
  card: '#ffffff',
  line: '#dadce0',
  ink: '#202124',
  muted: '#5f6368',
  idle: '#e1e4e9',
};

export const DARK: Palette = {
  desk: '#131416',
  paper: '#35363a',
  paperLine: '#55585e',
  scrawl: '#a3a7ad',
  notes: ['#6b5f35', '#6b4540', '#42526b', '#43583f'],
  clean: '#202124',
  card: '#2d2f33',
  line: '#45484d',
  ink: '#e8eaed',
  muted: '#a6abb1',
  idle: '#484b50',
};

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;
export const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** The same numbers on every visit, so a redraw never shuffles the desk */
export function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, radius: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

export function text(
  ctx: Ctx,
  value: string,
  x: number,
  y: number,
  font: string,
  color: string,
  /** Shrinks the words rather than letting them leave their card */
  maxWidth?: number,
) {
  ctx.font = font;
  ctx.fillStyle = color;
  const fit = maxWidth === undefined ? 1 : Math.min(1, maxWidth / ctx.measureText(value).width);
  if (fit === 1) {
    ctx.fillText(value, x, y);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(fit, fit);
  ctx.fillText(value, 0, 0);
  ctx.restore();
}
