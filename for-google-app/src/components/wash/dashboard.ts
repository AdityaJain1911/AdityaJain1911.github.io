import { FOUR, GOOGLE, box, clamp, easeOut, mix, random, text } from './paint';
import type { Ctx, Palette } from './paint';
import { WASH } from '@/data/portfolioData';
import type { Role, Stat } from '@/data/portfolioData';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
type CardId = 'survey' | 'exits' | 'policy' | 'product';
export interface Card extends Rect {
  id: CardId;
}

const { responded, rate, exits, reviews, product } = WASH.figures;

/** Which outcome gets the larger place depends on the pitch */
const ORDER: Readonly<Record<Role, readonly CardId[]>> = {
  'people-ops': ['survey', 'policy', 'exits', 'product'],
  'chief-of-staff': ['product', 'policy', 'survey', 'exits'],
};

/** Two by two, inside the given area. */
export function layoutCards(area: Rect, role: Role): Card[] {
  const gap = area.w < 600 ? 10 : 18;
  const wide = area.w < 600 ? 0.5 : 0.54;
  const left = (area.w - gap) * wide;
  const right = area.w - gap - left;
  const h = (area.h - gap) / 2;
  return ORDER[role].map((id, i) => ({
    id,
    x: area.x + (i % 2 ? left + gap : 0),
    y: area.y + (i > 1 ? h + gap : 0),
    w: i % 2 ? right : left,
    h,
  }));
}

/** `t` goes from 0, the beam has just reached the card, to 1, it has settled. */
export function drawCard(ctx: Ctx, card: Card, t: number, colors: Palette, family: string) {
  const settle = easeOut(t);
  const { x, w, h } = card;
  const y = card.y + (1 - settle) * 18;

  ctx.save();
  ctx.shadowColor = 'rgb(32 33 36 / 0.14)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = colors.card;
  box(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1;
  box(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 18);
  ctx.stroke();

  const pad = clamp(w * 0.055, 14, 28);
  const inner = { x: x + pad, y: y + pad, w: w - pad * 2, h: h - pad * 2 };
  DRAW[card.id](ctx, inner, settle, colors, family);
}

type DrawCard = (ctx: Ctx, area: Rect, t: number, colors: Palette, family: string) => void;

/** The big figure and its label. Returns the area left under them. */
function heading(ctx: Ctx, area: Rect, [value, label]: Stat, colors: Palette, family: string) {
  const size = clamp(Math.min(area.w * 0.13, area.h * 0.24), 17, 42);
  const small = clamp(size * 0.42, 11, 16);
  text(ctx, value, area.x, area.y + size * 0.8, `700 ${size}px ${family}`, colors.ink, area.w);
  text(
    ctx,
    label,
    area.x,
    area.y + size * 0.8 + small * 1.5,
    `500 ${small}px ${family}`,
    colors.muted,
    area.w,
  );
  const used = size * 0.8 + small * 2.6;
  return { small, rest: { ...area, y: area.y + used, h: Math.max(0, area.h - used) } };
}

/** A shuffled order for the dots, so the answers light up all over the field */
function shuffled(count: number, seed: number) {
  const rand = random(seed);
  const list = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** 600 answers were about 70% of the people asked */
const PEOPLE = 858;
const ANSWERED = 600;
const SURVEY_ORDER = shuffled(PEOPLE, 3);
const FORMS = 100;
const scatterForm = random(7);
const FORM_START = Array.from({ length: FORMS }, () => [scatterForm(), scatterForm()] as const);

function dots(ctx: Ctx, color: string, size: number, points: readonly (readonly number[])[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.roundRect(x, y, size, size, size / 2);
  ctx.fill();
}

const DRAW: Readonly<Record<CardId, DrawCard>> = {
  // one dot for everyone asked; the 600 who answered light up
  survey(ctx, area, t, colors, family) {
    const { small, rest } = heading(ctx, area, responded, colors, family);
    const field = { ...rest, h: rest.h - small * 1.9 };
    if (field.h < 12) return;
    const cols = Math.ceil(Math.sqrt((PEOPLE * field.w) / field.h));
    const pitch = Math.min(field.w / cols, field.h / Math.ceil(PEOPLE / cols));
    const at = (i: number) =>
      [field.x + (i % cols) * pitch, field.y + Math.floor(i / cols) * pitch] as const;
    const lit = Math.round(ANSWERED * t);
    dots(ctx, colors.idle, pitch * 0.62, SURVEY_ORDER.slice(lit).map(at));
    dots(ctx, GOOGLE.blue, pitch * 0.62, SURVEY_ORDER.slice(0, lit).map(at));
    text(
      ctx,
      rate.join(' '),
      area.x,
      area.y + area.h - small * 0.2,
      `600 ${small}px ${family}`,
      GOOGLE.blue,
      area.w,
    );
  },

  // the forms leave their pile and line up in groups
  exits(ctx, area, t, colors, family) {
    const { small, rest } = heading(ctx, area, exits, colors, family);
    const field = { ...rest, h: rest.h - small * 1.9 };
    if (field.h < 12) return;
    const across = 5;
    const per = FORMS / FOUR.length;
    // four groups in a row, or two by two in a tall card
    const columns = field.h > field.w * 0.9 ? 2 : 4;
    const block = field.w / columns;
    // heights in dots: a group is five tall, with a gap of one between two rows
    const step = per / across + 1;
    const tall = (FOUR.length / columns) * step - 1;
    const pitch = Math.min((block * 0.82) / across, field.h / tall);
    FOUR.forEach((color, group) => {
      const points = Array.from({ length: per }, (_, i) => {
        const [sx, sy] = FORM_START[group * per + i];
        const x = field.x + (group % columns) * block + (i % across) * pitch;
        const row = Math.floor(group / columns) * step + Math.floor(i / across);
        const y = field.y + row * pitch;
        return [
          mix(field.x + sx * (field.w - pitch), x, t),
          mix(field.y + sy * (field.h - pitch), y, t),
        ];
      });
      dots(ctx, color, pitch * 0.66, points);
    });
    text(
      ctx,
      WASH.board.exits,
      area.x,
      field.y + tall * pitch + small * 1.5,
      `500 ${small}px ${family}`,
      colors.muted,
      area.w,
    );
  },

  // a year with one review, then a year with two
  policy(ctx, area, t, colors, family) {
    const { small, rest } = heading(ctx, area, reviews, colors, family);
    const row = rest.h / 2;
    WASH.board.policy.forEach((label, i) => {
      const now = i === 1;
      const y = rest.y + row * i + row * 0.62;
      const font = `${now ? 600 : 500} ${small}px ${family}`;
      const color = now ? GOOGLE.green : colors.muted;
      // clear of the marks, which reach 7px above the line
      text(ctx, label, rest.x, y - 8 - small * 0.4, font, now ? colors.ink : colors.muted, rest.w);
      const reach = now ? t : 1;
      ctx.lineCap = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = colors.idle;
      line(ctx, rest.x + 4, y, rest.x + rest.w - 8, y);
      if (now && reach > 0) {
        ctx.strokeStyle = color;
        line(ctx, rest.x + 4, y, mix(rest.x + 4, rest.x + rest.w - 8, reach), y);
      }
      for (const mark of now ? [0.5, 1] : [1]) {
        if (reach < mark) continue;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(mix(rest.x + 4, rest.x + rest.w - 8, mark), y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  },

  // four timed phases round a clock, five scored dimensions
  product(ctx, area, t, colors, family) {
    const { small, rest } = heading(ctx, area, product, colors, family);
    // a narrow card has no room beside the clock, so its labels go underneath
    const narrow = rest.w < 220;
    const radius = narrow
      ? Math.min((rest.h - small * 4.4) / 2, rest.w * 0.42)
      : Math.min(rest.h * 0.42, rest.w * 0.2);
    if (radius < 8) return;
    const [cx, cy] = [rest.x + radius + 4, rest.y + (narrow ? radius + 6 : rest.h / 2)];
    ctx.lineCap = 'butt';
    ctx.lineWidth = Math.max(5, radius * 0.2);
    FOUR.forEach((color, i) => {
      const from = -Math.PI / 2 + (i * Math.PI) / 2 + 0.07;
      const reach = clamp(t * 4 - i) * (Math.PI / 2 - 0.14);
      ctx.strokeStyle = colors.idle;
      arc(ctx, cx, cy, radius, from, from + Math.PI / 2 - 0.14);
      if (!reach) return;
      ctx.strokeStyle = color;
      arc(ctx, cx, cy, radius, from, from + reach);
    });
    const hand = -Math.PI / 2 + t * Math.PI * 2;
    ctx.strokeStyle = colors.ink;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.5;
    line(ctx, cx, cy, cx + Math.cos(hand) * radius * 0.6, cy + Math.sin(hand) * radius * 0.6);

    const x = narrow ? rest.x : cx + radius + Math.max(14, radius * 0.45);
    const middle = narrow ? cy + radius + small * 2.3 : cy;
    const room = rest.x + rest.w - x;
    WASH.board.product.forEach((label, i) =>
      text(
        ctx,
        label,
        x,
        middle + (i - 0.5) * small * 1.7 + small * 0.35,
        `600 ${small}px ${family}`,
        colors.ink,
        room,
      ),
    );
  },
};

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function arc(ctx: Ctx, x: number, y: number, radius: number, from: number, to: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, from, to);
  ctx.stroke();
}
