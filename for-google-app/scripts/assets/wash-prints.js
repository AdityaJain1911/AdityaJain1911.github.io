// What is printed on the papers, the sticky notes and the glass results.
import { CanvasTexture, SRGBColorSpace } from 'three';

export const FOUR = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
const [BLUE, , , GREEN] = FOUR;
const INK = '#202124';
const MUTED = '#4d5156';
const SANS = '"Plus Jakarta Sans"';
const HAND = '"Noteworthy", "Bradley Hand", cursive';

function print(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function scribble(ctx, rand, x, y, w, color, thick = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = thick;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let at = 0; at < w; at += 11)
    ctx.quadraticCurveTo(x + at + 5, y + (rand() - 0.5) * 17, x + at + 11, y);
  ctx.stroke();
}

/** Five kinds of paper. The writing is only scribbles: what people wrote is private. */
export function paperTexture(rand) {
  const kind = Math.floor(rand() * 5);
  return print(420, 550, (ctx, w, h) => {
    ctx.fillStyle = ['#ffffff', '#fdfaf1', '#f7f9fd', '#fffdf6', '#ffffff'][kind];
    ctx.fillRect(0, 0, w, h);
    const heading = (words) => {
      ctx.fillStyle = INK;
      ctx.font = `700 33px ${SANS}`;
      ctx.fillText(words, 34, 62);
      ctx.fillStyle = '#d7dce3';
      ctx.fillRect(34, 82, w - 68, 3);
    };
    if (kind === 0) {
      heading('Survey');
      for (let row = 0; row < 7; row++) {
        const y = 128 + row * 59;
        ctx.fillStyle = MUTED;
        ctx.font = `600 22px ${SANS}`;
        ctx.fillText(`Q${row + 1}`, 34, y + 8);
        const chosen = Math.floor(rand() * 5);
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(120 + i * 60, y, 15, 0, 7);
          ctx.strokeStyle = '#8b929b';
          ctx.lineWidth = 3;
          ctx.stroke();
          if (i !== chosen) continue;
          ctx.fillStyle = '#3c4043';
          ctx.beginPath();
          ctx.arc(120 + i * 60, y, 10, 0, 7);
          ctx.fill();
        }
      }
    } else if (kind === 1) {
      heading('Exit interview');
      for (let row = 0; row < 8; row++) {
        const y = 126 + row * 51;
        ctx.strokeStyle = '#8b929b';
        ctx.lineWidth = 3;
        ctx.strokeRect(34, y - 13, 25, 25);
        if (rand() < 0.45) {
          ctx.strokeStyle = '#3c4043';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(38, y);
          ctx.lineTo(45, y + 8);
          ctx.lineTo(61, y - 17);
          ctx.stroke();
        }
        scribble(ctx, rand, 80, y, 170 + rand() * 120, '#59616c', 3.5);
      }
    } else if (kind === 2) {
      const tints = ['#ffffff', '#ffffff', '#cfdffb', '#f9d2cd', '#fdebb8', '#cdebd4'];
      for (let r = 0; r < 14; r++) {
        for (let c = 0; c < 5; c++) {
          const [x, y] = [18 + c * 77, 18 + r * 37];
          ctx.fillStyle = r ? tints[Math.floor(rand() * tints.length)] : '#dfe4eb';
          ctx.fillRect(x, y, 75, 35);
          ctx.fillStyle = '#4a515b';
          ctx.font = `500 16px ${SANS}`;
          if (r)
            ctx.fillText(
              ['#REF!', '??', 'n/a', '- -', '-'][Math.floor(rand() * 5)],
              x + 12,
              y + 23,
            );
          else ctx.fillRect(x + 12, y + 14, 44, 7);
        }
      }
    } else if (kind === 3) {
      ctx.fillStyle = '#b9c0ca';
      ctx.font = `700 150px Georgia`;
      ctx.fillText('“', 26, 142);
      for (let row = 0; row < 8; row++)
        scribble(ctx, rand, 40, 158 + row * 45, 210 + rand() * 120, '#59616c', 4);
    } else {
      heading('Notes');
      for (let row = 0; row < 9; row++) {
        ctx.fillStyle = '#dbe5f5';
        ctx.fillRect(0, 128 + row * 46, w, 2);
        if (rand() < 0.86)
          scribble(ctx, rand, 40, 116 + row * 46, 120 + rand() * 210, '#34558f', 4);
      }
      ctx.strokeStyle = '#EA4335';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(190, 250 + rand() * 120, 130, 40, -0.06, 0, 7);
      ctx.stroke();
    }
  });
}

const NOTES = [
  'why\nannual?',
  'who\nleaves?',
  'ask\nagain',
  'regular\nupdates?',
  'exit\nreasons??',
  'same\nanswer!',
];
let noteAt = 0;
export function noteTexture(rand) {
  const words = NOTES[noteAt % NOTES.length].split('\n');
  const color = ['#ffe071', '#a9c8fb', '#f7b0a8', '#a9dcb5'][noteAt++ % 4];
  return print(300, 300, (ctx, w, h) => {
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, color);
    shade.addColorStop(1, `${color}e6`);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2f343b';
    ctx.font = `700 58px ${HAND}`;
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((rand() - 0.5) * 0.12);
    words.forEach((word, i) => ctx.fillText(word, 0, (i - 0.5) * 70 + 22));
    ctx.restore();
  });
}

/** One result. `wash` is WASH from the page's own data, so the figures can't drift apart. */
export function tileTexture(name, wash, [tw, th], roomy) {
  const { surveyed, responded, exits, reviews, product } = wash.figures;
  const stat = { survey: surveyed, exits, policy: reviews, product }[name];
  const unit = roomy ? 290 : 300;
  return print(Math.round(tw * unit), Math.round(th * unit), (ctx, w, h) => {
    // milky enough to read on
    ctx.fillStyle = 'rgb(255 255 255 / 0.62)';
    ctx.beginPath();
    ctx.roundRect(14, 14, w - 28, h - 28, 26);
    ctx.fill();
    // a soft sheen across the glass
    const sheen = ctx.createLinearGradient(w * 0.45, 0, w * 0.95, h * 0.9);
    sheen.addColorStop(0, 'rgb(255 255 255 / 0)');
    sheen.addColorStop(0.45, 'rgb(255 255 255 / 0.75)');
    sheen.addColorStop(0.56, 'rgb(255 255 255 / 0.75)');
    sheen.addColorStop(0.58, 'rgb(255 255 255 / 0)');
    ctx.fillStyle = sheen;
    ctx.fill();
    const pad = roomy ? 92 : 78;
    const words = (text, x, y, size, weight, color, align = 'left') => {
      ctx.font = `${weight} ${size}px ${SANS}`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
    };
    const big = roomy ? 148 : 138;
    const small = roomy ? 52 : 54;
    words(stat[0], pad, roomy ? 188 : h / 2 + 18, big, 700, INK);
    words(stat[1], pad + 4, roomy ? 262 : h / 2 + 96, small, 500, MUTED);
    const area = roomy
      ? { x: pad + 4, y: 322, w: w - pad * 2, h: h - 322 - 74 }
      : { x: w * 0.7, y: 92, w: w * 0.3 - pad, h: h - 184 };
    PICTURES[name](ctx, area, words, wash, roomy ? 44 : 0, responded.join(' '));
  });
}

const dot = (ctx, x, y, r, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
};

const PICTURES = {
  // one dot per employee, and about 70% of them lit
  survey(ctx, { x, y, w, h }, words, wash, text, responded) {
    const field = h - (text ? text * 1.75 : 0);
    const columns = text ? 50 : 20;
    const count = text ? 600 : 200;
    const pitch = Math.min(w / columns, field / (count / columns));
    for (let i = 0; i < count; i++) {
      const lit = (Math.sin(i * 12.9898) * 43758.5453 + 99999) % 1 < 0.7;
      dot(
        ctx,
        x + ((i % columns) + 0.5) * pitch,
        y + (Math.floor(i / columns) + 0.5) * pitch,
        pitch * 0.33,
        lit ? BLUE : '#c3cad4',
      );
    }
    if (text) words(responded, x, y + h, text, 700, '#1967d2');
  },
  // the exit forms, in four groups
  exits(ctx, { x, y, w, h }, words, wash, text) {
    const field = h - (text ? text * 1.9 : 0);
    const columns = text ? 4 : 2;
    const block = w / columns;
    const pitch = Math.min((block * 0.86) / 5, (text ? field : field * 0.44) / 5);
    FOUR.forEach((color, group) => {
      for (let i = 0; i < 25; i++) {
        const left = x + (group % columns) * block + (i % 5) * pitch;
        const top = y + Math.floor(group / columns) * field * 0.54 + Math.floor(i / 5) * pitch;
        dot(ctx, left + pitch / 2, top + pitch / 2, pitch * 0.36, color);
      }
    });
    if (text) words(wash.board.exits, x, y + h, text, 500, MUTED);
  },
  // a year with one review, then a year with two
  policy(ctx, { x, y, w, h }, words, wash, text) {
    wash.board.policy.forEach((label, i) => {
      const now = i === 1;
      const line = y + h * (text ? 0.36 + i * 0.54 : 0.3 + i * 0.4);
      if (text) words(label, x, line - 40, text, now ? 600 : 500, now ? INK : MUTED);
      ctx.strokeStyle = now ? GREEN : '#b9c1cc';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 8, line);
      ctx.lineTo(x + w - 26, line);
      ctx.stroke();
      for (const mark of now ? [0.5, 1] : [1]) {
        dot(ctx, mix(x + 8, x + w - 26, mark), line, 25, now ? GREEN : '#8f98a5');
        dot(ctx, mix(x + 8, x + w - 26, mark), line, 11, '#ffffff');
      }
    });
  },
  // four timed phases round a clock, five scored dimensions
  product(ctx, { x, y, w, h }, words, wash, text) {
    const r = Math.min(h * 0.46, w * 0.4);
    const [cx, cy] = [text ? x + r + 14 : x + w / 2, y + h * 0.5];
    ctx.lineCap = 'butt';
    ctx.lineWidth = r * 0.24;
    FOUR.forEach((color, i) => {
      const from = -Math.PI / 2 + (i * Math.PI) / 2 + 0.06;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.88, from, from + Math.PI / 2 - 0.12);
      ctx.stroke();
    });
    ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - r * 0.5);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.36, cy + r * 0.2);
    ctx.stroke();
    if (!text) return;
    wash.board.product.forEach((label, i) =>
      words(label, cx + r + 70, cy + (i ? 62 : -22), text * 1.12, 600, INK),
    );
  },
};
const mix = (a, b, t) => a + (b - a) * t;
