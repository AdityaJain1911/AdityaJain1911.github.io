// Copies the static export (out/) into for/google/, the folder GitHub Pages serves.
//
// for/google/ also holds files this app does not own (fo/, doodle/, og-hr.png,
// og-fo.png), so this merges into the folder and never empties it. The only thing
// it removes is the previous build's _next/, whose hashed files would pile up.
//
// Usage: node scripts/copy-to-site.mjs [destination]
import { existsSync } from 'node:fs';
import { cp, access, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const app = path.resolve(import.meta.dirname, '..');
const out = path.join(app, 'out');
const site = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(app, '../for/google');

try {
  await access(path.join(out, 'index.html'));
} catch {
  console.error('No out/index.html. Run "npm run build" first.');
  process.exit(1);
}

await rm(path.join(site, '_next'), { recursive: true, force: true });

// macOS sync can leave "name 2.js" beside "name.js" in a folder it watches. Skip those copies.
const isSyncCopy = (file) => {
  const original = file.replace(/ \d+(?=\.[^/]*$|$)/, '');
  return original !== file && existsSync(original);
};
await cp(out, site, { recursive: true, filter: (file) => !isSyncCopy(file) });

console.log(`Copied ${(await readdir(out)).length} entries from out/ to ${site}`);
