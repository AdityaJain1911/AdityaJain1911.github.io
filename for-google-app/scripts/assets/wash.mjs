// Renders the car wash film into public/sequences/, in headless Chrome, as numbered WebP
// frames. See src/components/wash/sequences.ts for how the page plays them.
//
// Usage: npm run build, then
//        node scripts/assets/wash.mjs <desktop|mobile> [--samples 96] [--frames 0,60,119]
//                                     [--of 0/2] [--resume] [--out folder]
// --frames saves only those, --of 0/2 every second one, to share the work between runs.
// --resume skips the ones already there.
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { SEQUENCES, frameFile } from '../../src/components/wash/sequences.ts';
import { WASH } from '../../src/data/portfolioData.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    samples: { type: 'string', default: '96' },
    frames: { type: 'string' },
    of: { type: 'string', default: '0/1' },
    out: { type: 'string' },
    resume: { type: 'boolean', default: false },
    chrome: {
      type: 'string',
      default: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    },
  },
});
const id = positionals[0] ?? 'desktop';
const { dir, count } = SEQUENCES[id];
const app = path.resolve(import.meta.dirname, '../..');
const target = values.out ? path.resolve(values.out) : path.join(app, 'public/sequences', dir);
/** Bytes. A busy frame gets a little more compression, a calm one a little less. */
const BUDGET = id === 'desktop' ? 58_000 : 42_000;

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
};
const chunks = 'out/_next/static/chunks';
const css = (await readdir(path.join(app, chunks))).filter((f) => /^\S+\.css$/.test(f));
const sizes = [];

async function encode(png, index) {
  let best;
  let used;
  for (const quality of [84, 78, 72, 66, 60, 54, 48, 42]) {
    best = await sharp(png).webp({ quality, effort: 5, smartSubsample: true }).toBuffer();
    used = quality;
    if (best.length <= BUDGET) break;
  }
  if (values.frames) console.log(`frame ${index}: ${best.length} bytes at quality ${used}`);
  await writeFile(path.join(target, frameFile(index)), best);
  sizes.push(best.length);
}

const server = http.createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://local');
  if (request.method === 'POST') {
    const parts = [];
    for await (const part of request) parts.push(part);
    await encode(Buffer.concat(parts), Number(pathname.split('/').pop()));
    return response.end();
  }
  if (pathname === '/film.json') {
    return response.end(JSON.stringify({ wash: WASH, css: css.map((f) => `/${chunks}/${f}`) }));
  }
  try {
    const file = path.join(app, path.normalize(decodeURIComponent(pathname)));
    const body = await readFile(file);
    response.writeHead(200, {
      'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
await mkdir(target, { recursive: true });

const profile = await mkdtemp(path.join(tmpdir(), 'wash-'));
const chrome = spawn(
  values.chrome,
  [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--use-angle=metal',
    '--enable-gpu',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
const endpoint = await new Promise((done, fail) => {
  let log = '';
  chrome.stderr.on('data', (data) => {
    log += data;
    const port = log.match(/ws:\/\/127\.0\.0\.1:(\d+)/)?.[1];
    if (port) done(`http://127.0.0.1:${port}`);
  });
  chrome.on('exit', () => fail(new Error(`Chrome didn't start\n${log}`)));
});

try {
  const page = `http://127.0.0.1:${server.address().port}/scripts/assets/wash.html?view=${id}`;
  const tab = await (
    await fetch(`${endpoint}/json/new?${encodeURIComponent(page)}`, { method: 'PUT' })
  ).json();
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((done) => (socket.onopen = done));
  const waiting = new Map();
  let calls = 0;
  socket.onmessage = ({ data }) => {
    const { id: call, result } = JSON.parse(data);
    waiting.get(call)?.(result);
    waiting.delete(call);
  };
  const run = async (expression) => {
    const call = ++calls;
    const done = new Promise((resolve) => waiting.set(call, resolve));
    const params = { expression, awaitPromise: true, returnByValue: true };
    socket.send(JSON.stringify({ id: call, method: 'Runtime.evaluate', params }));
    // if the computer sleeps, Chrome loses the GPU and never answers
    const late = new Promise((_, fail) =>
      setTimeout(
        fail,
        30_000,
        new Error('Chrome stopped answering. Run again with --resume'),
      ).unref(),
    );
    const { result, exceptionDetails } = await Promise.race([done, late]);
    if (exceptionDetails)
      throw new Error(exceptionDetails.exception?.description ?? 'The scene failed');
    return result.value;
  };
  const started = Date.now();
  while (!(await run('!!window.ready'))) {
    if (Date.now() - started > 20_000) throw new Error('The scene never got ready');
    await new Promise((done) => setTimeout(done, 100));
  }

  const [part, parts] = values.of.split('/').map(Number);
  const have = values.resume ? await readdir(target) : [];
  const wanted = values.frames
    ? values.frames.split(',').map(Number)
    : Array.from({ length: count }, (_, i) => i).filter(
        (i) => i % parts === part && !have.includes(frameFile(i)),
      );
  for (const index of wanted) {
    await run(`shoot(${index}, ${index / (count - 1)}, ${Number(values.samples)})`);
  }
  const total = sizes.reduce((sum, size) => sum + size, 0);
  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  console.log(
    `${id}: ${sizes.length} frames in ${seconds}s, ${(total / 1e6).toFixed(2)} MB,`,
    `${(total / sizes.length / 1000).toFixed(0)} KB each, largest ${(Math.max(...sizes) / 1000).toFixed(0)} KB`,
  );
} finally {
  chrome.removeAllListeners('exit');
  chrome.kill();
  await new Promise((done) => chrome.on('close', done));
  server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(0);
