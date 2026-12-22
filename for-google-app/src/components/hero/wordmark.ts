export const WORD = 'Aditya';

export interface Wordmark {
  /** x, y in em from the word's left edge and baseline (y up), then the letter's index */
  dots: Float32Array;
  count: number;
  /** Distance between neighbouring beads, in em */
  step: number;
}

export interface FontMetrics {
  ascent: number;
  descent: number;
}

const PX = 200;

function context(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

/** Ascent and descent of the font box, in em, to find the DOM word's baseline. */
export function fontMetrics(family: string): FontMetrics {
  const g = context(1, 1);
  g.font = `700 ${PX}px ${family}`;
  const m = g.measureText(WORD);
  return { ascent: m.fontBoundingBoxAscent / PX, descent: m.fontBoundingBoxDescent / PX };
}

interface Glyph {
  left: number;
  W: number;
  data: Uint8ClampedArray;
  /** The letter is its own mirror image */
  mirrored: boolean;
}

/**
 * Fills one letter row by row, spreading each row evenly between the glyph's real edges. A
 * plain honeycomb frays every edge that isn't on its grid, worst of all the legs of an A.
 */
function fillLetter(
  { left, W, data, mirrored }: Glyph,
  step: number,
  add: (x: number, y: number) => void,
) {
  /** Where the ink starts and stops along a row, as pairs */
  const edges = (y: number) => {
    const list: number[] = [];
    for (let x = 0; x <= W; x++) {
      const on = x < W && data[(y * W + x) * 4 + 3] > 120;
      if (on !== Boolean(list.length % 2)) list.push(x);
    }
    return list;
  };
  const rows = Array.from({ length: data.length / 4 / W }, (_, y) => edges(y));
  const top = rows.findIndex((row) => row.length);
  const bottom = rows.findLastIndex((row) => row.length) + 1;
  const foot = rows[bottom - 1];
  const middle = (foot[0] + foot[foot.length - 1]) / 2;

  const r = step / 2;
  const reach = bottom - top - step;
  const count = Math.round(reach / (step * 0.866));
  for (let k = 0; k <= count; k++) {
    const y = bottom - r - (k * reach) / count;
    const row = rows[Math.min(bottom - 1, Math.floor(y))];
    for (let e = 0; e < row.length; e += 2) {
      let [from, to] = [row[e], row[e + 1]];
      if (mirrored) {
        // average the stroke with its opposite number, so both halves match to the bead
        const last = row.length - 1;
        from = (from + 2 * middle - row[last - e]) / 2;
        to = (to + 2 * middle - row[last - e - 1]) / 2;
      }
      const room = to - from - step;
      if (room < -r) continue;
      const gaps = Math.max(0, Math.round(room / step));
      for (let j = 0; j <= gaps; j++) {
        add(left + (gaps ? from + r + (room * j) / gaps : (from + to) / 2), y);
      }
    }
  }
}

/**
 * Fills the word with at most `max` dots, as tight as that allows. Letters are laid out by
 * their own widths, as the DOM does with one button per letter.
 */
export function sampleWordmark(family: string, max: number): Wordmark {
  const H = Math.round(PX * 1.5);
  const base = PX;
  const pad = 20;
  const probe = context(1, 1);
  probe.font = `700 ${PX}px ${family}`;

  let x = 0;
  const letters = [...WORD].map((ch) => {
    const left = x;
    const width = probe.measureText(ch).width;
    x += width;
    const W = Math.ceil(width) + pad * 2;
    const g = context(W, H);
    g.font = probe.font;
    g.fillText(ch, pad, base);
    return { left: left - pad, W, data: g.getImageData(0, 0, W, H).data, mirrored: ch === 'A' };
  });
  const fill = (step: number) => {
    const out: number[] = [];
    letters.forEach((letter, i) =>
      fillLetter(letter, step, (px, py) => out.push(px / PX, (base - py) / PX, i)),
    );
    return out;
  };

  let lo = 2;
  let hi = 40;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (fill(mid).length / 3 > max) lo = mid;
    else hi = mid;
  }
  const dots = Float32Array.from(fill(hi));
  return { dots, count: dots.length / 3, step: hi / PX };
}
