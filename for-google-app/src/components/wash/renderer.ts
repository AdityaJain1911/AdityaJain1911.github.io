import { WASH } from '@/data/portfolioData';
import type { Role } from '@/data/portfolioData';
import { scatter } from './artefacts';
import type { Artefact } from './artefacts';
import { drawCard, layoutCards } from './dashboard';
import type { Card } from './dashboard';
import { FrameSequence } from './frameSequence';
import { DARK, FOUR, LIGHT, clamp, mix, random, text } from './paint';
import type { Ctx } from './paint';
import type { SequenceId } from './sequences';

export interface Look {
  dark: boolean;
  role: Role;
  family: string;
}
/** Space around the dashboard, in CSS px, for the title above and the captions below */
export interface Insets {
  top: number;
  bottom: number;
}

/** Which frame is on screen, and where the whole of it would be, in CSS px */
export interface Shot {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Only this much of it shows, from the left */
  cut: number;
}

interface RendererOptions {
  look: Look;
  insets: (width: number, height: number) => Insets;
  /** The before/after slider: a straight cut, with nothing moving on either side */
  still?: boolean;
  /** After every change: the footage on screen, or null when the scene is drawn */
  onShot?: (shot: Shot | null) => void;
}

/** The key of a picture that has not arrived. Not a frame, and not a place for the beam. */
const WAITING = -0.5;

/** Sharp on Retina without painting more pixels than anyone can see */
const MAX_DPR = 2;

const seed = random(29);
const BUBBLES = Array.from({ length: 26 }, (_, i) => ({
  y: seed(),
  behind: seed() ** 1.6,
  size: 2 + seed() * 7,
  rise: 0.1 + seed() * 0.35,
  color: FOUR[i % FOUR.length],
}));

/**
 * Paints the wash at any progress from 0 (all raw) to 1 (all polished). Real footage is
 * used when there is some; otherwise the scene is drawn. It only paints when the picture
 * would change: a new frame index, or the beam reaching another pixel.
 */
export class WashRenderer {
  private readonly ctx: Ctx;
  private readonly lens = document.createElement('canvas');
  private readonly lensCtx: Ctx;
  private look: Look;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private progress = 0;
  private painted = -1;
  private pieces: Artefact[] = [];
  private cards: Card[] = [];
  private title: [x: number, y: number] | null = null;
  private sequence: FrameSequence | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: RendererOptions,
  ) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.lensCtx = this.lens.getContext('2d')!;
    this.look = options.look;
  }

  resize(width: number, height: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    if (!width || !height) return;
    if (width === this.width && height === this.height && dpr === this.dpr) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.build();
  }

  setLook(look: Look) {
    const { dark, role, family } = this.look;
    if (look.dark === dark && look.role === role && look.family === family) return;
    this.look = look;
    this.build();
  }

  /** Plays real footage, or goes back to the drawn scene with null. */
  play(id: SequenceId | null) {
    this.sequence?.dispose();
    this.sequence = null;
    if (id) {
      // the slider's picture depends on its two frames arriving, not only on where it is cut
      const sequence = new FrameSequence(id, () =>
        this.options.still ? this.repaint() : this.draw(this.progress),
      );
      this.sequence = sequence;
      void sequence.load(this.options.still ? [0, sequence.count - 1] : undefined);
    }
    this.repaint();
  }

  draw(progress: number) {
    this.progress = progress;
    if (!this.width) return;
    const key = this.keyOf(progress);
    if (key === this.painted) return;
    this.painted = key;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.options.onShot?.(this.shotAt(key, progress));
    // a bare desk for a moment, not one picture that is swapped for another
    if (this.sequence?.waiting) this.paintDesk();
    else if (this.options.still) this.paintCut(progress);
    else if (this.sequence && key < 0) this.cover(this.sequence.image(-key - 2));
    else this.paintWash(progress);
  }

  dispose() {
    this.sequence?.dispose();
    this.sequence = null;
    // Safari holds on to canvas memory until the size is zero
    [this.canvas, this.lens, ...this.pieces.map((piece) => piece.sprite)].forEach((canvas) => {
      canvas.width = 0;
      canvas.height = 0;
    });
    this.pieces = [];
    this.width = 0;
  }

  /** The same key means the same picture. Frames count down from -2; the drawn scene is >= 0. */
  private keyOf(progress: number): number {
    if (this.sequence?.waiting) return WAITING;
    if (this.sequence && !this.options.still) {
      const target = Math.round(clamp(progress) * (this.sequence.count - 1));
      const frame = this.sequence.nearest(target);
      if (frame >= 0) return -frame - 2;
    }
    return Math.round(clamp(progress) * this.canvas.width);
  }

  private repaint() {
    this.painted = -1;
    this.draw(this.progress);
  }

  private build() {
    if (!this.width) return;
    const { width, height, dpr, look } = this;
    const { top, bottom } = this.options.insets(width, height);
    const colors = look.dark ? DARK : LIGHT;
    const side = Math.max(14, width * 0.05);
    this.pieces = scatter(width, top, height, colors, look.family, dpr);
    this.cards = layoutCards(
      { x: side, y: top, w: width - side * 2, h: Math.max(0, height - top - bottom) },
      look.role,
    );
    // beside the section's title, where there is room for it
    this.title = width >= 768 && !this.options.still ? [width - side, top - 26] : null;
    this.repaint();
  }

  /** object-fit: cover, by hand */
  private shotAt(key: number, progress: number): Shot | null {
    const { sequence, width } = this;
    if (!sequence || sequence.waiting) return null;
    const index = this.options.still ? sequence.count - 1 : -key - 2;
    const image = sequence.image(index);
    if (!image) return null;
    return { index, ...this.fit(image), cut: this.options.still ? clamp(progress) * width : width };
  }

  /** Fills the screen with the whole picture, and lets the edges go */
  private fit(image: HTMLImageElement) {
    const scale = Math.max(this.width / image.naturalWidth, this.height / image.naturalHeight);
    const [width, height] = [image.naturalWidth * scale, image.naturalHeight * scale];
    return { x: (this.width - width) / 2, y: (this.height - height) / 2, width, height };
  }

  private cover(image: HTMLImageElement | null) {
    if (!image) return;
    const { width, height } = this;
    const at = this.fit(image);
    this.ctx.drawImage(image, at.x, at.y, at.width, at.height);
    if (!this.look.dark) return;
    // the footage is a bright studio: turn the lamps down for a dark page
    this.ctx.fillStyle = 'rgb(16 22 36 / 0.16)';
    this.ctx.fillRect(0, 0, width, height);
  }

  private paintDesk() {
    this.ctx.fillStyle = this.look.dark ? '#2b313b' : '#d3dcea';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  private clipped(x: number, w: number, paint: () => void) {
    if (w <= 0) return;
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(x, 0, w, this.height);
    this.ctx.clip();
    paint();
    this.ctx.restore();
  }

  private paintCut(progress: number) {
    const cut = clamp(progress) * this.width;
    const [first, last] = [
      this.sequence?.image(0) ?? null,
      this.sequence?.image(this.sequence.count - 1) ?? null,
    ];
    const footage = first && last;
    this.clipped(cut, this.width - cut, () =>
      footage ? this.cover(first) : this.paintRaw(-Infinity),
    );
    this.clipped(0, cut, () => (footage ? this.cover(last) : this.paintPolished(Infinity)));
  }

  private paintWash(progress: number) {
    // starts and ends just off the stage, so 0 is all raw and 1 is all polished
    const half = clamp(this.width * 0.055, 30, 84);
    const x = mix(-half - 1, this.width + half + 1, clamp(progress));
    this.clipped(x, this.width - x, () => this.paintRaw(x));
    this.clipped(0, x, () => this.paintPolished(x));
    this.paintBubbles(x, progress);
    this.paintBeam(x, half);
  }

  private paintRaw(beam: number) {
    const { ctx, width, height } = this;
    ctx.fillStyle = (this.look.dark ? DARK : LIGHT).desk;
    ctx.fillRect(0, 0, width, height);
    const reach = width * 0.14 + 70;
    for (const piece of this.pieces) {
      if (piece.x + piece.w < beam) continue;
      // the beam pulls each paper straight just before it takes it
      const pull = clamp(1 - (piece.x - beam) / reach) ** 2;
      ctx.save();
      ctx.translate(piece.x - pull * 30, piece.y);
      ctx.rotate(piece.tilt * (1 - pull));
      ctx.drawImage(piece.sprite, -piece.w / 2, -piece.h / 2, piece.w, piece.h);
      ctx.restore();
    }
  }

  private paintPolished(beam: number) {
    const { ctx, width, height, look } = this;
    const colors = look.dark ? DARK : LIGHT;
    ctx.fillStyle = colors.clean;
    ctx.fillRect(0, 0, width, height);
    if (this.title) {
      ctx.textAlign = 'right';
      text(ctx, WASH.board.title[look.role], ...this.title, `600 18px ${look.family}`, colors.ink);
      ctx.textAlign = 'left';
    }
    const lag = width * 0.05;
    for (const card of this.cards) {
      if (card.x > beam) continue;
      drawCard(ctx, card, clamp((beam - card.x) / (card.w + lag)), colors, look.family);
    }
  }

  /** Beads of the four colours, left in the wake and gone a moment later */
  private paintBubbles(x: number, progress: number) {
    const { ctx, height } = this;
    const wake = Math.min(260, this.width * 0.3);
    // none are left floating over the finished dashboard
    const fade = clamp((1 - progress) / 0.08) * 0.85;
    ctx.save();
    for (const bubble of BUBBLES) {
      const at = x - bubble.behind * wake;
      const y = ((((bubble.y - progress * bubble.rise * 4) % 1) + 1) % 1) * height;
      ctx.globalAlpha = (1 - bubble.behind) * fade;
      ctx.fillStyle = bubble.color;
      ctx.beginPath();
      ctx.arc(at, y, bubble.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgb(255 255 255 / 0.75)';
      ctx.beginPath();
      ctx.arc(at - bubble.size * 0.3, y - bubble.size * 0.32, bubble.size * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** A column of glass: it bends what is behind it, then catches the light */
  private paintBeam(x: number, half: number) {
    const { ctx, lens, lensCtx, canvas, dpr, height, look } = this;
    const wide = Math.ceil(half * 2 * dpr);
    if (lens.width !== wide || lens.height !== canvas.height) {
      lens.width = wide;
      lens.height = canvas.height;
    }
    lensCtx.fillStyle = (look.dark ? DARK : LIGHT).clean;
    lensCtx.fillRect(0, 0, wide, lens.height);
    lensCtx.drawImage(canvas, -Math.round((x - half) * dpr), 0);

    // the slab's shadow falls on the papers it is about to reach
    const shade = ctx.createLinearGradient(x + half, 0, x + half * 2.4, 0);
    shade.addColorStop(0, `rgb(0 0 0 / ${look.dark ? 0.5 : 0.2})`);
    shade.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(x + half, 0, half * 1.4, height);

    const slices = Math.max(16, Math.round(half * 0.7));
    const bend = (u: number) => u * (0.42 + 0.58 * u * u);
    for (let i = 0; i < slices; i++) {
      const [u0, u1] = [(i / slices) * 2 - 1, ((i + 1) / slices) * 2 - 1];
      const [s0, s1] = [bend(u0), bend(u1)];
      // half a pixel of overlap hides the seams
      ctx.drawImage(
        lens,
        (s0 + 1) * half * dpr,
        0,
        Math.max(1, (s1 - s0) * half * dpr),
        lens.height,
        x + u0 * half,
        -(1 - u0 * u0) * 10,
        (u1 - u0) * half + 0.5,
        height + (1 - u0 * u0) * 20,
      );
    }

    const glass = ctx.createLinearGradient(x - half, 0, x + half, 0);
    const lit = look.dark ? 0.5 : 0.72;
    glass.addColorStop(0, 'rgb(255 255 255 / 0.3)');
    glass.addColorStop(0.12, 'rgb(255 255 255 / 0.04)');
    glass.addColorStop(0.42, `rgb(255 255 255 / ${lit * 0.4})`);
    glass.addColorStop(0.5, `rgb(255 255 255 / ${lit})`);
    glass.addColorStop(0.58, `rgb(255 255 255 / ${lit * 0.4})`);
    glass.addColorStop(0.88, 'rgb(255 255 255 / 0.04)');
    glass.addColorStop(1, 'rgb(255 255 255 / 0.4)');
    ctx.fillStyle = glass;
    ctx.fillRect(x - half, 0, half * 2, height);

    // light splitting at the rims: two of the four colours on each side, melting inwards
    const [blue, red, yellow, green] = FOUR;
    this.fringe(x - half, half * 0.62, blue, green);
    this.fringe(x + half, -half * 0.62, red, yellow);
  }

  private fringe(from: number, width: number, outer: string, inner: string) {
    const { ctx, height } = this;
    const gradient = ctx.createLinearGradient(from, 0, from + width, 0);
    gradient.addColorStop(0, `${outer}cc`);
    gradient.addColorStop(0.08, `${outer}80`);
    gradient.addColorStop(0.42, `${inner}4d`);
    gradient.addColorStop(1, `${inner}00`);
    ctx.fillStyle = gradient;
    ctx.fillRect(Math.min(from, from + width), 0, Math.abs(width), height);
  }
}
