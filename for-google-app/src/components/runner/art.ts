/** Pixels and colours of the runner: Aditya with glasses and a case file. */
export type Ctx = CanvasRenderingContext2D;

const TOP = [
  '...HHHHH...',
  '..HHHHHHH..',
  '..HSSSSSH..',
  '..GGGSGGG..',
  '..SSSSSSS..',
  '...SSMSS...',
  '....SSS....',
  '..JJJJJJJ..',
  '.JJJWJWJJJ.',
  '.JJJJWJJJJ.',
  'SJJJJWJJJFF',
  'SJJJJJJJJFF',
  '..JJJJJJJ..',
];
const LEGS = [
  ['..PPP.PPP..', '..PP...PP..', '..PP...PP..', '.KKK...KKK.'],
  ['...PPPPP...', '...PP.PP...', '...PP.PP...', '..KKK.KKK..'],
];
const PIXEL = 2;
export const RUNNER_W = 11 * PIXEL;
export const RUNNER_H = 17 * PIXEL;

const DAY_SPRITE: Record<string, string> = {
  H: '#2B2118',
  S: '#D9A77C',
  G: '#111111',
  M: '#B9805A',
  J: '#535353',
  W: '#F1F1F1',
  F: '#C9A968',
  P: '#3C3C3C',
  K: '#1A1A1A',
};
const NIGHT_SPRITE: Record<string, string> = {
  ...DAY_SPRITE,
  H: '#6B5444',
  G: '#E8EAED',
  J: '#9AA0A6',
  P: '#7A7F85',
  K: '#BDC1C6',
};

export const DAY = {
  sprite: DAY_SPRITE,
  cloud: '#EEF1F4',
  far: '#E8EBEF',
  near: '#F1F3F4',
  ground: '#9A9A9A',
  dash: '#C4C4C4',
  obstacle: '#4A4A4A',
  stripe: 'rgb(255 255 255 / 0.85)',
  tag: '#F1F3F4',
  tagText: '#3C4043',
  solvedTag: '#E6F4EA',
  solvedText: '#137333',
  hitTag: '#FCE8E6',
  score: '#535353',
  bar: '#E4E7EA',
  shadow: 0.12,
};
export type Look = typeof DAY;
export const NIGHT: Look = {
  sprite: NIGHT_SPRITE,
  cloud: '#2F3237',
  far: '#2B2E33',
  near: '#303338',
  ground: '#80868B',
  dash: '#5F6368',
  obstacle: '#BDC1C6',
  stripe: 'rgb(32 33 36 / 0.7)',
  tag: '#3C4043',
  tagText: '#E8EAED',
  solvedTag: '#1E3A2A',
  solvedText: '#81C995',
  hitTag: '#5C2B29',
  score: '#BDC1C6',
  bar: '#3C4043',
  shadow: 0.35,
};

/** `squash` under 1 stretches him sideways, over 1 upwards; his feet stay put. */
export function drawRunner(
  ctx: Ctx,
  colors: Record<string, string>,
  x: number,
  y: number,
  step: number,
  squash: number,
) {
  ctx.save();
  ctx.translate(x + RUNNER_W / 2, y + RUNNER_H);
  ctx.scale(1 / squash, squash);
  ctx.translate(-RUNNER_W / 2, -RUNNER_H);
  [...TOP, ...LEGS[step]].forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const color = colors[row[rx]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(rx * PIXEL, ry * PIXEL, PIXEL, PIXEL);
    }
  });
  ctx.restore();
}

/** Faint landmarks behind him: the same places as on the map. Repeats every 400px. */
export const SKYLINE_SPAN = 400;
export function drawLandmarks(ctx: Ctx, x: number, ground: number, color: string) {
  const roof = (points: readonly (readonly [number, number])[]) => {
    ctx.beginPath();
    points.forEach(([px, up], i) =>
      i ? ctx.lineTo(x + px, ground - up) : ctx.moveTo(x + px, ground - up),
    );
    ctx.fill();
  };
  const block = (px: number, w: number, h: number, up = h) =>
    ctx.fillRect(x + px, ground - up, w, h);

  ctx.fillStyle = color;
  // clock tower
  block(0, 10, 40);
  roof([
    [-2, 40],
    [5, 50],
    [12, 40],
  ]);
  block(14, 30, 20);
  // arena
  ctx.beginPath();
  ctx.arc(x + 75, ground, 18, Math.PI, 0);
  ctx.fill();
  // house
  block(104, 22, 14);
  roof([
    [101, 14],
    [115, 24],
    [129, 14],
  ]);
  // tower
  block(150, 22, 62);
  // building site and crane
  block(196, 26, 26);
  block(228, 3, 70);
  block(212, 44, 3, 70);
  // school
  block(276, 22, 48);
  block(282, 16, 24, 72);
  block(330, 18, 30);
  block(352, 14, 44);
}
