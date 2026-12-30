// Renders the studio that the opening's glass cards reflect into public/glass/studio.webp.
// Blender lights it (blender/glass.py).
//
// Usage: node scripts/assets/glass.mjs [--samples 256] [--work folder]
import { spawn } from 'node:child_process';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values } = parseArgs({
  options: {
    samples: { type: 'string', default: '256' },
    work: { type: 'string', default: path.join(tmpdir(), 'glass') },
    blender: { type: 'string', default: '/Applications/Blender.app/Contents/MacOS/Blender' },
  },
});
const app = path.resolve(import.meta.dirname, '../..');
const work = path.resolve(values.work);
const WIDTH = 1024;

await mkdir(work, { recursive: true });
await mkdir(path.join(app, 'public/glass'), { recursive: true });
await light({ work, width: WIDTH, samples: Number(values.samples) });

const file = path.join(app, 'public/glass/studio.webp');
await sharp(await readFile(path.join(work, 'studio.rgb')), {
  raw: { width: WIDTH, height: WIDTH / 2, channels: 3 },
})
  .webp({ quality: 88, effort: 6 })
  .toFile(file);
console.log(`studio ${((await stat(file)).size / 1000).toFixed(0)} KB`);

function light(job) {
  const script = path.join(app, 'scripts/assets/blender/glass.py');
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
