import { LETTER_COLORS, PROJECTS, PROJECT_PANES } from '@/data/portfolioData';
import { PANE_COUNT, RISE, STEP, clamp, heroState, mix, rgb, smooth } from './heroState';
import type { Wordmark } from './wordmark';

const TAU = Math.PI * 2;
const TWIST = 2.1;
const STRAND = 0.74;
const RUNG = 0.42;
// The spiral only has to fill the view, so beads leaving the top come back at the bottom
// in the next pane's colours. A whole number of rungs keeps those lined up.
const SPAN = RUNG * 20;

const LETTERS = LETTER_COLORS.map(rgb);
const TINTS = PROJECTS.map((p) => rgb(PROJECT_PANES[p.id].c));
const TINTS_LIGHT = PROJECTS.map((p) => rgb(PROJECT_PANES[p.id].c2));
const ROAD = rgb('#1A73E8');
const ROAD_LIGHT = rgb('#8AB4F8');

/** World-space placement, worked out from the stage size once per resize. */
export interface View {
  /** World units per CSS px at z = 0 */
  unit: number;
  width: number;
  height: number;
  /** Scale and offset of the spiral */
  scale: number;
  x: number;
  y: number;
  beadScale: number;
}

const wrap = (v: number, size: number) => ((v % size) + size) % size;

/**
 * Every bead's journey: vortex, wordmark, spiral, road. The path is a pure function of
 * heroState, so scrubbing backwards retraces it; only the pointer's push is simulated,
 * as a spring on top.
 */
export class BeadField {
  readonly matrices: Float32Array;
  readonly colors: Float32Array;
  private readonly seeds: Float32Array;
  /** Spiral: angle offset, radius, height, size. */
  private readonly spiral: Float32Array;
  private readonly road: Float32Array;
  private readonly push: Float32Array;
  private readonly velocity: Float32Array;
  private readonly lift = new Float32Array(LETTERS.length);

  constructor(
    readonly count: number,
    private readonly word: Wordmark,
  ) {
    this.matrices = new Float32Array(count * 16);
    this.colors = new Float32Array(count * 3);
    this.seeds = new Float32Array(count * 4);
    this.spiral = new Float32Array(count * 4);
    this.road = new Float32Array(count * 3);
    this.push = new Float32Array(count * 3);
    this.velocity = new Float32Array(count * 3);

    let seed = 1911;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const bell = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

    for (let i = 0; i < count; i++) {
      this.matrices[i * 16 + 15] = 1;
      this.seeds.set([rnd(), rnd(), rnd(), bell()], i * 4);

      const y = rnd() * SPAN;
      const kind = rnd();
      if (kind < 0.76) {
        // two strands
        const dx = bell() * 0.13;
        const dz = bell() * 0.13;
        const strand = rnd() < 0.5 ? 0 : Math.PI;
        const x = STRAND + dx;
        this.spiral.set(
          [strand + Math.atan2(dz, x), Math.hypot(x, dz), y, 0.8 + rnd() * 0.75],
          i * 4,
        );
      } else if (kind < 0.86) {
        // rungs between them
        const across = rnd() * 2 - 1;
        const level = Math.floor(y / RUNG) * RUNG;
        this.spiral.set([across < 0 ? Math.PI : 0, STRAND * Math.abs(across), level, 0.62], i * 4);
      } else {
        // loose beads drifting around it
        this.spiral.set([rnd() * TAU, 1 + rnd() ** 2 * 3.2, y, 0.3 + rnd() * 0.4], i * 4);
      }

      // the road runs from under your feet to the horizon, bending like the map's
      const t = rnd() ** 1.7;
      this.road.set(
        [Math.sin(t * 4.6) * 3.4 * t + (rnd() - 0.5) * 1.05, -1.75 + bell() * 0.03, 7 - t * 46],
        i * 3,
      );
    }
  }

  step(time: number, dt: number, view: View) {
    const { c, letter, pointer, word } = heroState;
    const { matrices, colors, seeds, spiral, road, push, velocity, lift } = this;
    const { dots, count: dotCount, step } = this.word;
    const dtc = Math.min(dt, 1 / 30);

    const em = word.fontSize * view.unit;
    const wordX = word.left * view.unit - view.width / 2;
    const wordY = view.height / 2 - word.baseline * view.unit;
    const midX = 0;
    const midY = wordY + em * 0.3;
    const beadR = step * em * 0.56;
    const wordEm = 2.9;

    const cc = clamp(c, 0, PANE_COUNT - 1);
    const turn = cc * STEP + time * 0.07;
    const g1 = c + 1;
    const g2 = clamp(c - (PANE_COUNT - 1));

    for (let l = 0; l < lift.length; l++) {
      lift[l] += ((l === letter ? 1 : 0) - lift[l]) * (1 - Math.exp(-dt * 12));
    }

    const px = pointer ? pointer.x * view.unit - view.width / 2 : 0;
    const py = pointer ? view.height / 2 - pointer.y * view.unit : 0;
    const reach = g1 < 0.4 ? em * 0.36 : 0.75;
    const damping = Math.exp(-dtc * 7);

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const s0 = seeds[i4];
      const s1 = seeds[i4 + 1];
      const s2 = seeds[i4 + 2];

      // 1. the wordmark; spare beads sit just behind another one
      const d = (i % dotCount) * 3;
      const li = dots[d + 2];
      const spare = i >= dotCount;
      const dx = dots[d];
      let x = wordX + dx * em;
      let y = wordY + dots[d + 1] * em + Math.sin(time * 0.9 + dx * 1.7) * 0.02;
      let z = spare ? -beadR * 1.5 : seeds[i4 + 3] * beadR * 0.5 + lift[li] * beadR * 3;
      let size = beadR * (spare ? 0.8 : 1 + lift[li] * 0.14);

      // the vortex it unwinds from
      if (heroState.intro < 1) {
        const k = 1 - (1 - clamp((heroState.intro - s0 * 0.28) / 0.72)) ** 4;
        const spin = (1 - k) * (5 + s1 * 2.2);
        const vr = 0.12 + s2 * 0.5;
        const va = i * 2.39996;
        const ox = mix(Math.cos(va) * vr, x - midX, k);
        const oy = mix(Math.sin(va) * vr * 0.8, y - midY, k);
        const cs = Math.cos(spin);
        const sn = Math.sin(spin);
        x = midX + ox * cs - oy * sn;
        y = midY + ox * sn + oy * cs;
        z += (1 - k) * (s1 - 0.5) * 3;
        size *= 0.35 + 0.65 * k;
      }

      const col = LETTERS[li];
      let r = col[0];
      let gr = col[1];
      let b = col[2];

      // 2. the spiral
      const m1 = smooth(clamp((g1 - 0.1 - s0 * 0.3 - (dx / wordEm) * 0.12) / 0.45));
      if (m1 > 0) {
        const up = wrap(spiral[i4 + 2] + cc * RISE, SPAN) - SPAN / 2;
        const local = up - cc * RISE;
        const angle = spiral[i4] + local * TWIST + turn;
        const radius = spiral[i4 + 1];
        const bz0 = Math.sin(angle) * radius;
        const near = 1 - 0.8 * smooth(clamp((bz0 - 1.9) / 0.8));
        const edge = smooth(clamp((SPAN / 2 - Math.abs(up)) / 0.5));
        const bx =
          view.x + (Math.cos(angle) * radius + Math.sin(time * 0.5 + s0 * 40) * 0.025) * view.scale;
        const by = view.y + (up + Math.cos(time * 0.4 + s1 * 40) * 0.025) * view.scale;
        const bz = bz0 * view.scale;

        // beads scatter on the way over
        const arc = Math.sin(m1 * Math.PI);
        const w = s1 * TAU + m1 * 3;
        const burst = arc * (0.4 + s0 * 0.8) * view.scale;
        x = mix(x, bx, m1) + Math.cos(w) * burst;
        y = mix(y, by, m1) - (0.6 + s1 * 0.7) * burst;
        z = mix(z, bz, m1) + Math.sin(w) * burst;
        size = mix(size, view.beadScale * spiral[i4 + 3] * near * edge * view.scale, m1);

        const pane = clamp(Math.round(-local / RISE + seeds[i4 + 3] * 0.7), 0, PANE_COUNT - 1);
        const deep = TINTS[pane];
        const light = TINTS_LIGHT[pane];
        const shade = s2 * 0.85;
        r = mix(r, mix(deep[0], light[0], shade), m1);
        gr = mix(gr, mix(deep[1], light[1], shade), m1);
        b = mix(b, mix(deep[2], light[2], shade), m1);
      }

      // 3. the road to the map
      const m2 = smooth(clamp((g2 - s1 * 0.38) / 0.55));
      if (m2 > 0) {
        const arc = Math.sin(m2 * Math.PI) * 0.55;
        const w = s1 * TAU + 3;
        x = mix(x, road[i3], m2) + Math.sin(w * 1.7) * arc;
        y = mix(y, road[i3 + 1], m2) + 0.8 * arc;
        z = mix(z, road[i3 + 2], m2) + Math.cos(w * 1.3) * arc;
        size = mix(size, 0.085, m2);
        const shade = s0 * s0;
        r = mix(r, mix(ROAD[0], ROAD_LIGHT[0], shade), m2);
        gr = mix(gr, mix(ROAD[1], ROAD_LIGHT[1], shade), m2);
        b = mix(b, mix(ROAD[2], ROAD_LIGHT[2], shade), m2);
      }

      // the pointer pushes beads away; a spring brings them home
      if (pointer && m2 < 1 && heroState.intro === 1) {
        const ex = x + push[i3] - px;
        const ey = y + push[i3 + 1] - py;
        const dist = Math.hypot(ex, ey);
        if (dist < reach) {
          const f = ((1 - dist / reach) ** 2 * 60 * em * dtc) / Math.max(dist, 0.001);
          velocity[i3] += ex * f;
          velocity[i3 + 1] += ey * f;
          velocity[i3 + 2] += (s2 - 0.2) * f * dist * 1.4;
        }
      }
      for (let a = i3; a < i3 + 3; a++) {
        velocity[a] = (velocity[a] - push[a] * 110 * dtc) * damping;
        push[a] += velocity[a] * dtc;
      }

      const m = i * 16;
      matrices[m] = matrices[m + 5] = matrices[m + 10] = size;
      matrices[m + 12] = x + push[i3];
      matrices[m + 13] = y + push[i3 + 1];
      matrices[m + 14] = z + push[i3 + 2];
      colors[i3] = r;
      colors[i3 + 1] = gr;
      colors[i3 + 2] = b;
    }
  }
}
