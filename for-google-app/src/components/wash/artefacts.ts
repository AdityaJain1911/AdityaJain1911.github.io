import { random } from './paint';
import type { Ctx, Palette } from './paint';

/** One piece of paper on the raw side, drawn once and then only moved. */
export interface Artefact {
  sprite: HTMLCanvasElement;
  /** Centre, size and tilt, in CSS px and radians */
  x: number;
  y: number;
  w: number;
  h: number;
  tilt: number;
}

type Rand = () => number;
interface Kind {
  w: number;
  h: number;
  draw: (ctx: Ctx, colors: Palette, rand: Rand, family: string, index: number) => void;
}

/** Room around each piece for its shadow */
const PAD = 14;

// Topics from the survey and the exit interviews, never invented quotes
const NOTE_WORDS = [
  ['why', 'annual?'],
  ['regular', 'updates?'],
  ['who', 'leaves?'],
  ['exit', 'reasons??'],
  ['reviews', '???'],
  ['ask', 'again'],
];

function sheet(ctx: Ctx, w: number, h: number, fill: string, radius = 3) {
  ctx.save();
  ctx.shadowColor = 'rgb(0 0 0 / 0.28)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, radius);
  ctx.fill();
  ctx.restore();
}

/** Lines of writing too messy to read */
function scrawl(ctx: Ctx, x: number, y: number, w: number, rows: number, gap: number, rand: Rand) {
  ctx.beginPath();
  for (let row = 0; row < rows; row++) {
    const end = x + w * (0.45 + rand() * 0.55);
    const base = y + row * gap;
    ctx.moveTo(x, base);
    for (let at = x; at < end; at += 5) {
      ctx.quadraticCurveTo(at + 2.5, base + (rand() - 0.5) * 9, at + 5, base + (rand() - 0.5) * 3);
    }
  }
  ctx.stroke();
}

const KINDS: readonly Kind[] = [
  // sticky note
  {
    w: 132,
    h: 128,
    draw(ctx, colors, rand, family, index) {
      sheet(ctx, 132, 128, colors.notes[index % colors.notes.length], 2);
      ctx.fillStyle = 'rgb(0 0 0 / 0.07)';
      ctx.fillRect(0, 0, 132, 20);
      ctx.fillStyle = colors.scrawl;
      ctx.font = `italic 700 20px ${family}`;
      NOTE_WORDS[index % NOTE_WORDS.length].forEach((word, row) =>
        ctx.fillText(word, 14, 52 + row * 24, 108),
      );
      scrawl(ctx, 14, 98, 100, 2, 13, rand);
    },
  },
  // spreadsheet
  {
    w: 264,
    h: 168,
    draw(ctx, colors, rand, family) {
      sheet(ctx, 264, 168, colors.paper);
      const [cols, rows] = [6, 8];
      const [cw, ch] = [264 / cols, 168 / rows];
      for (let i = 0; i < 9; i++) {
        const [col, row] = [Math.floor(rand() * cols), Math.floor(rand() * rows)];
        ctx.fillStyle = colors.notes[Math.floor(rand() * colors.notes.length)];
        ctx.fillRect(col * cw, row * ch, cw * (rand() < 0.3 ? 2 : 1), ch);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 264, 168);
      ctx.clip();
      ctx.strokeStyle = colors.paperLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let col = 1; col < cols; col++) {
        ctx.moveTo(col * cw, 0);
        ctx.lineTo(col * cw, 168);
      }
      for (let row = 1; row < rows; row++) {
        ctx.moveTo(0, row * ch);
        ctx.lineTo(264, row * ch);
      }
      ctx.stroke();
      ctx.fillStyle = colors.scrawl;
      ctx.font = `500 11px ${family}`;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const roll = rand();
          if (roll < 0.34) continue;
          const value = roll < 0.5 ? '#REF!' : roll < 0.62 ? 'n/a' : roll < 0.7 ? '??' : '––––';
          ctx.fillText(value, col * cw + 5 + rand() * 6, row * ch + 15, cw - 6);
        }
      }
      ctx.restore();
    },
  },
  // a survey answer
  {
    w: 226,
    h: 112,
    draw(ctx, colors, rand, family) {
      sheet(ctx, 226, 112, colors.paper, 14);
      ctx.fillStyle = colors.scrawl;
      ctx.font = `700 52px ${family}`;
      ctx.fillText('“', 14, 54);
      scrawl(ctx, 48, 32, 158, 4, 19, rand);
    },
  },
  // exit interview form
  {
    w: 168,
    h: 214,
    draw(ctx, colors, rand, family) {
      sheet(ctx, 168, 214, colors.paper);
      ctx.fillStyle = colors.scrawl;
      ctx.font = `700 14px ${family}`;
      ctx.fillText('Exit interview', 16, 30);
      ctx.strokeRect(16, 40, 136, 0.5);
      for (let row = 0; row < 4; row++) {
        const y = 56 + row * 21;
        ctx.strokeRect(16, y, 11, 11);
        if (rand() < 0.5) {
          ctx.beginPath();
          ctx.moveTo(17, y + 5);
          ctx.lineTo(21, y + 10);
          ctx.lineTo(31, y - 4);
          ctx.stroke();
        }
        ctx.fillStyle = colors.paperLine;
        ctx.fillRect(36, y + 3, 50 + rand() * 62, 5);
      }
      scrawl(ctx, 16, 154, 130, 4, 14, rand);
    },
  },
  // survey page with ratings
  {
    w: 206,
    h: 156,
    draw(ctx, colors, rand, family) {
      sheet(ctx, 206, 156, colors.paper);
      ctx.font = `600 12px ${family}`;
      for (let row = 0; row < 5; row++) {
        const y = 27 + row * 26;
        ctx.fillStyle = colors.scrawl;
        ctx.fillText(`Q${row + 1}`, 14, y + 4);
        const picked = Math.floor(rand() * 6);
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(56 + i * 30, y, 7.5, 0, Math.PI * 2);
          if (i === picked) ctx.fill();
          ctx.stroke();
        }
      }
      // someone changed their mind
      ctx.beginPath();
      ctx.ellipse(116, 79, 34, 17, -0.2, 0, Math.PI * 2.2);
      ctx.stroke();
    },
  },
];

/** Scatters the papers over the stage: a loose grid, so there are no holes and no order. */
export function scatter(
  width: number,
  top: number,
  bottom: number,
  colors: Palette,
  family: string,
  dpr: number,
): Artefact[] {
  const rand = random(11);
  const scale = width < 768 ? 0.74 : clampScale(width);
  const cols = Math.max(2, Math.round(width / (178 * scale)));
  const rows = Math.max(2, Math.round((bottom - top) / (148 * scale)));
  const [cw, ch] = [width / cols, (bottom - top) / rows];
  const pieces: Artefact[] = [];

  for (let i = 0; i < cols * rows; i++) {
    const kind = KINDS[(i * 2 + Math.floor(i / cols)) % KINDS.length];
    const [w, h] = [(kind.w + PAD * 2) * scale, (kind.h + PAD * 2) * scale];
    const sprite = document.createElement('canvas');
    sprite.width = Math.ceil(w * dpr);
    sprite.height = Math.ceil(h * dpr);
    const ctx = sprite.getContext('2d')!;
    ctx.scale(scale * dpr, scale * dpr);
    ctx.translate(PAD, PAD);
    ctx.strokeStyle = colors.scrawl;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    kind.draw(ctx, colors, rand, family, i);
    pieces.push({
      sprite,
      x: ((i % cols) + 0.5 + (rand() - 0.5) * 0.7) * cw,
      y: top + (Math.floor(i / cols) + 0.5 + (rand() - 0.5) * 0.6) * ch,
      w,
      h,
      tilt: (rand() - 0.5) * 0.72,
    });
  }

  // which paper lies on top is random too
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }
  return pieces;
}

const clampScale = (width: number) => Math.min(1.35, Math.max(0.9, width / 1440));
