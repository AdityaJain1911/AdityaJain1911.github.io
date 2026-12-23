// Renders one still life for each project into public/objects/, as see-through WebP.
// Blender films them (blender/objects.py).
//
// Usage: node scripts/assets/objects.mjs [project ids] [--draft] [--samples 256]
//                                        [--work folder] [--out folder]
import { spawn } from 'node:child_process';
import { mkdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { PROJECTS } from '../../src/data/portfolioData.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    draft: { type: 'boolean', default: false },
    samples: { type: 'string' },
    work: { type: 'string', default: path.join(tmpdir(), 'objects') },
    out: { type: 'string' },
    blender: { type: 'string', default: '/Applications/Blender.app/Contents/MacOS/Blender' },
  },
});
const names = positionals.length ? positionals : PROJECTS.map(({ id }) => id);
const app = path.resolve(import.meta.dirname, '../..');
const work = path.resolve(values.work);
const target = values.out ? path.resolve(values.out) : path.join(app, 'public/objects');
/** Three times the size it is shown at */
const SIZE = 480;

await Promise.all([work, target].map((folder) => mkdir(folder, { recursive: true })));
await film({
  names,
  out: work,
  samples: Number(values.samples ?? (values.draft ? 48 : 256)),
  scale: values.draft ? 0.5 : 1,
});
for (const name of names) {
  const file = path.join(target, `${name}.webp`);
  // the shadow fades out before the edge of the picture, so the edge never shows
  const shown = `<svg width="${SIZE}" height="${SIZE}"><defs>
    <linearGradient id="d" x2="0" y2="1"><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="a"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".05" stop-color="#fff"/><stop offset=".95" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="m"><rect width="100%" height="100%" fill="url(#a)"/></mask></defs>
    <rect width="100%" height="100%" fill="url(#d)" mask="url(#m)"/></svg>`;
  await sharp(path.join(work, `${name}.png`))
    .resize(SIZE, SIZE)
    .composite([{ input: Buffer.from(shown), blend: 'dest-in' }])
    .webp({ quality: 84, alphaQuality: 90, effort: 6 })
    .toFile(file);
  console.log(name, `${((await stat(file)).size / 1000).toFixed(0)} KB`);
}

function film(job) {
  const script = path.join(app, 'scripts/assets/blender/objects.py');
  const args = ['-b', '--factory-startup', '--python-exit-code', '1', '-P', script, '--'];
  return new Promise((done, fail) => {
    const run = spawn(values.blender, [...args, JSON.stringify(job)], {
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    });
    let log = '';
    for (const stream of [run.stdout, run.stderr]) stream.on('data', (text) => (log += text));
    run.on('error', fail);
    run.on('close', (code) => {
      // out of graphics memory, Blender carries on and saves black
      if (code || log.includes('Insufficient Memory')) fail(new Error(log.slice(-2000)));
      else done();
    });
  });
}
