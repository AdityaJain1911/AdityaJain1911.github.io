// Renders the car wash film into public/sequences/ as numbered WebP frames, with cards.json
// saying where the four result cards are in each. Chrome prints the papers, and Blender
// films them (blender/wash.py). See src/components/wash/sequences.ts for how the page plays it.
//
// Usage: npm run build, then
//        node scripts/assets/wash.mjs <desktop|mobile> [--draft] [--frames 0,60,119]
//                                     [--samples 160] [--scale 1] [--resume] [--work folder]
//                                     [--out folder]
// --draft is quick, small and grainy. --resume keeps the frames already in the work folder.
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, copyFile, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { SEQUENCES, frameFile } from '../../src/components/wash/sequences.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    draft: { type: 'boolean', default: false },
    samples: { type: 'string' },
    scale: { type: 'string' },
    frames: { type: 'string' },
    resume: { type: 'boolean', default: false },
    work: { type: 'string' },
    out: { type: 'string' },
    chrome: {
      type: 'string',
      default: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    },
    blender: { type: 'string', default: '/Applications/Blender.app/Contents/MacOS/Blender' },
  },
});
const view = positionals[0] ?? 'desktop';
const { dir, count } = SEQUENCES[view];
const app = path.resolve(import.meta.dirname, '../..');
const work = path.resolve(values.work ?? path.join(tmpdir(), `wash-${view}`));
const target = values.out ? path.resolve(values.out) : path.join(app, 'public/sequences', dir);
const [prints, shots] = [path.join(work, 'prints'), path.join(work, 'frames')];
await Promise.all([prints, shots, target].map((folder) => mkdir(folder, { recursive: true })));
/** Bytes. A busy frame gets a little more compression, a calm one a little less. */
const BUDGET = view === 'desktop' ? 72_000 : 60_000;

await printPapers();
const have = values.resume ? await readdir(shots) : [];
const wanted = values.frames
  ? values.frames.split(',').map(Number)
  : Array.from({ length: count }, (_, i) => i);
const shot = (index) => `${String(index).padStart(4, '0')}.png`;
const started = Date.now();
await film({
  view,
  prints,
  out: shots,
  count,
  frames: wanted.filter((index) => !have.includes(shot(index))),
  samples: Number(values.samples ?? (values.draft ? 24 : 160)),
  scale: Number(values.scale ?? (values.draft ? 0.5 : 1)),
});
const seconds = ((Date.now() - started) / 1000).toFixed(0);
const sizes = await Promise.all(wanted.map(encode));
await copyFile(path.join(shots, 'cards.json'), path.join(target, 'cards.json'));
const total = sizes.reduce((sum, size) => sum + size, 0);
console.log(
  `${view}: ${sizes.length} frames in ${seconds}s, ${(total / 1e6).toFixed(2)} MB,`,
  `largest ${(Math.max(...sizes) / 1000).toFixed(0)} KB`,
);

async function encode(index) {
  const png = await readFile(path.join(shots, shot(index)));
  let best;
  for (const quality of [86, 80, 74, 68, 62, 56, 50]) {
    best = await sharp(png).webp({ quality, effort: 5, smartSubsample: true }).toBuffer();
    if (best.length <= BUDGET) break;
  }
  await writeFile(path.join(target, frameFile(index)), best);
  return best.length;
}

function film(job) {
  const args = ['-b', '--factory-startup', '--python-exit-code', '1'];
  const script = path.join(import.meta.dirname, 'blender/wash.py');
  const blender = spawn(values.blender, [...args, '-P', script, '--', JSON.stringify(job)], {
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
  });
  let log = '';
  for (const stream of [blender.stdout, blender.stderr]) {
    stream.on('data', (data) => (log = (log + data).slice(-6000)));
  }
  return new Promise((done, fail) => {
    blender.on('exit', (code) => {
      // out of graphics memory, Blender carries on and saves black frames
      if (code || log.includes('Insufficient Memory')) fail(new Error(`Blender failed\n${log}`));
      else done();
    });
  });
}

/** The papers use the page's own font, so a browser prints them */
async function printPapers() {
  const chunks = 'out/_next/static/chunks';
  const css = (await readdir(path.join(app, chunks))).filter((f) => /^\S+\.css$/.test(f));
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  let finish;
  const finished = new Promise((done) => (finish = done));
  const server = http.createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://local');
    if (request.method === 'POST') {
      const parts = [];
      for await (const part of request) parts.push(part);
      if (pathname === '/done') finish();
      else await writeFile(path.join(prints, path.basename(pathname)), Buffer.concat(parts));
      return response.end();
    }
    if (pathname === '/film.json') {
      return response.end(JSON.stringify({ css: css.map((f) => `/${chunks}/${f}`) }));
    }
    try {
      const file = path.join(app, path.normalize(decodeURIComponent(pathname)));
      const body = await readFile(file);
      const type = types[path.extname(file)] ?? 'application/octet-stream';
      response.writeHead(200, { 'content-type': type }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const profile = await mkdtemp(path.join(tmpdir(), 'wash-chrome-'));
  const page = `http://127.0.0.1:${server.address().port}/scripts/assets/wash.html`;
  const flags = ['--headless=new', '--no-first-run', '--remote-debugging-port=0'];
  const chrome = spawn(values.chrome, [...flags, `--user-data-dir=${profile}`, page], {
    stdio: 'ignore',
  });
  const late = new Promise((_, fail) =>
    setTimeout(fail, 30_000, new Error('The papers were never printed')).unref(),
  );
  try {
    await Promise.race([finished, late]);
  } finally {
    chrome.kill();
    await new Promise((done) => chrome.on('close', done));
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
