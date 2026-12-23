// What is printed on the papers and the sticky notes of the car wash film.
/** Canvas pixels for each unit drawn */
const SHARP = 2;
const INK = '#202124';
const MUTED = '#4d5156';
const SANS = '"Plus Jakarta Sans"';
const HAND = '"Noteworthy", "Bradley Hand", cursive';

function print(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width * SHARP;
  canvas.height = height * SHARP;
  const ctx = canvas.getContext('2d');
  ctx.scale(SHARP, SHARP);
  paint(ctx, width, height);
  return canvas;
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
function paper(rand, kind) {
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
function note(rand, i) {
  const words = NOTES[i % NOTES.length].split('\n');
  const color = ['#ffe071', '#a9c8fb', '#f7b0a8', '#a9dcb5'][i % 4];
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

function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** [file name, canvas], the same ones every time */
export function* printPapers() {
  const rand = random(41);
  for (let i = 0; i < 20; i++) yield [`paper-${String(i).padStart(2, '0')}`, paper(rand, i % 5)];
  for (let i = 0; i < 12; i++) yield [`note-${String(i).padStart(2, '0')}`, note(rand, i)];
}
