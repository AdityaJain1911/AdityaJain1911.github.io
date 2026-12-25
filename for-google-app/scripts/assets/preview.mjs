// Makes the pictures that show when the page's links are shared, one for each role, into
// public/. Chrome lays out the bead lettering and the type in the page's own font, and Blender
// renders the scene between the two (blender/preview.py).
//
// Usage: npm run build, then
//        node scripts/assets/preview.mjs [--draft] [--samples 256] [--keep] [--work folder]
//                                        [--out folder]
// --keep writes the type again over the scene that is already in the work folder.
import { execFile, spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import sharp from 'sharp';

const { values } = parseArgs({
  options: {
    draft: { type: 'boolean', default: false },
    samples: { type: 'string' },
    keep: { type: 'boolean', default: false },
    work: { type: 'string', default: path.join(tmpdir(), 'preview') },
    out: { type: 'string' },
    chrome: {
      type: 'string',
      default: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    },
    blender: { type: 'string', default: '/Applications/Blender.app/Contents/MacOS/Blender' },
  },
});
const app = path.resolve(import.meta.dirname, '../..');
const work = path.resolve(values.work);
const target = values.out ? path.resolve(values.out) : path.join(app, 'public');
const [raw, scene] = ['raw.png', 'scene.png'].map((file) => path.join(work, file));
/** Every app that shows previews takes this size */
const [WIDE, TALL] = [1200, 630];
/** Bytes. WhatsApp leaves out a picture that is much heavier. */
const BUDGET = 290_000;

const ROLES = {
  'preview-hr': 'PGP in HR, class of 2027 · open to <b>People Operations</b> roles',
  'preview-fo': 'PGP class of 2027 · open to <b>Programs &amp; Chief of Staff</b> roles',
};

await Promise.all([work, target].map((folder) => mkdir(folder, { recursive: true })));
const chunks = path.join(app, 'out/_next/static/chunks');
const sheets = (await readdir(chunks)).filter((file) => /^\S+\.css$/.test(file));
const styles = sheets
  .map((file) => `<link rel="stylesheet" href="${pathToFileURL(path.join(chunks, file))}">`)
  .join('');
// the class that carries the page's font
const html = await readFile(path.join(app, 'out/index.html'), 'utf8');
const fonts = html.match(/<html[^>]*class="([^"]*)"/)[1];
const page = (body) =>
  `<!doctype html><html lang="en" class="${fonts}"><meta charset="utf-8">${styles}${body}</html>`;

if (!values.keep) {
  const word = await letter();
  await film({
    ...word,
    out: raw,
    samples: Number(values.samples ?? (values.draft ? 40 : 256)),
    scale: values.draft ? 0.5 : 1,
  });
}
await lighten();
for (const [name, line] of Object.entries(ROLES)) await print(name, line);

/** The hero's own bead lettering, with fewer and bigger beads so it reads when it is tiny */
async function letter() {
  const source = await readFile(path.join(app, 'src/components/hero/wordmark.ts'), 'utf8');
  const code = stripTypeScriptTypes(source).replaceAll('export ', '');
  const body = `<body><p style="font:700 20px var(--font-jakarta)">Aditya</p><pre></pre><script type="module">${code}
    const family = getComputedStyle(document.querySelector('p')).fontFamily;
    await document.fonts.load('700 200px ' + family, WORD);
    const { dots, step } = sampleWordmark(family, 640);
    const rows = Array.from({ length: dots.length / 3 }, (_, i) => [...dots.slice(i * 3, i * 3 + 3)]);
    const loaded = [...document.fonts].some((font) => font.status === 'loaded');
    document.querySelector('pre').textContent = JSON.stringify({ dots: rows, step, loaded });
  </script></body>`;
  const file = path.join(work, 'letters.html');
  await writeFile(file, page(body));
  const { stdout } = await browse(file, ['--dump-dom']);
  const word = JSON.parse(stdout.match(/<pre>(.*?)<\/pre>/s)[1]);
  if (!word.loaded) throw new Error('The font did not load');
  return word;
}

/** Thins the shadows on the ground, which are the only see-through black in the picture */
async function lighten() {
  const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 255) continue;
    const dark = Math.max(0, 1 - Math.max(data[i], data[i + 1], data[i + 2]) / 60);
    data[i + 3] *= 1 - 0.4 * dark;
  }
  await sharp(data, { raw: info }).png().toFile(scene);
}

async function print(name, line) {
  const body = `<style>
    html, body { margin: 0; width: ${WIDE}px; height: ${TALL}px; overflow: hidden; }
    body { position: relative; font-family: var(--font-jakarta); color: #202124; text-align: center;
      background: radial-gradient(75% 90% at 50% 34%, #f7faff 30%, #dbe7fb 100%); }
    body > * { position: absolute; margin: 0; left: 0; width: 100%; }
    img { top: 0; height: 100%; }
    .ask { top: 340px; height: 56px; display: flex; align-items: center; justify-content: center;
      gap: 16px; font-size: 32px; font-weight: 500; letter-spacing: -0.02em; }
    .role { top: 447px; font-size: 21.5px; font-weight: 500; color: #3c4043; }
    .role b { color: #1a66e0; font-weight: 700; }
    .note { top: 584px; font-size: 15px; color: #5f6368; }
  </style><body>
    <img src="${pathToFileURL(scene)}" alt="">
    <p class="ask"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#5f6368"
      stroke-width="2.4" stroke-linecap="round"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg>
      should google hire aditya jain?</p>
    <p class="role">${line}</p>
    <p class="note">An independent concept by Aditya Jain. Not affiliated with Google.</p>
  </body>`;
  const [file, shot] = ['html', 'png'].map((type) => path.join(work, `${name}.${type}`));
  await writeFile(file, page(body));
  await browse(file, [`--screenshot=${shot}`, '--force-device-scale-factor=2']);
  // drawn at twice the size, then halved, for clean edges
  const small = await sharp(shot).resize(WIDE, TALL).png().toBuffer();
  let best;
  for (const quality of [92, 88, 84, 80, 76]) {
    best = await sharp(small)
      .jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' })
      .toBuffer();
    if (best.length <= BUDGET) break;
  }
  const made = path.join(target, `${name}.jpg`);
  await writeFile(made, best);
  console.log(name, `${((await stat(made)).size / 1000).toFixed(0)} KB`);
}

async function browse(file, flags) {
  const profile = await mkdtemp(path.join(tmpdir(), 'preview-chrome-'));
  const args = [
    '--headless=new',
    '--no-first-run',
    '--hide-scrollbars',
    `--user-data-dir=${profile}`,
  ];
  args.push(`--window-size=${WIDE},${TALL}`, '--virtual-time-budget=8000', ...flags);
  try {
    return await promisify(execFile)(values.chrome, [...args, pathToFileURL(file).href], {
      maxBuffer: 1e8,
      timeout: 40_000,
    });
  } finally {
    await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function film(job) {
  const script = path.join(app, 'scripts/assets/blender/preview.py');
  const plan = path.join(work, 'job.json');
  await writeFile(plan, JSON.stringify(job));
  const args = ['-b', '--factory-startup', '--python-exit-code', '1', '-P', script, '--', plan];
  await new Promise((done, fail) => {
    const run = spawn(values.blender, args, {
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    });
    let log = '';
    for (const stream of [run.stdout, run.stderr]) stream.on('data', (text) => (log += text));
    run.on('error', fail);
    run.on('close', (code) => {
      // out of graphics memory, Blender carries on and saves black
      if (code || log.includes('Insufficient Memory')) fail(new Error(log.slice(-2500)));
      else done();
    });
  });
}
