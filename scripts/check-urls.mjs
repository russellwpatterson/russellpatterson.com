// Checks the built site in dist/ against the addresses the live site served
// before the move to Astro, and checks that internal links point somewhere.
//
//   node scripts/check-urls.mjs
//
// tests/fixtures/live-urls.txt     paths that must keep working
// tests/fixtures/dropped-urls.txt  paths deliberately given up
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';

const readList = (file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

/** True when the static host would serve something at this path. */
function resolves(path) {
  const clean = decodeURI(path.split(/[?#]/)[0]);
  const target = join(DIST, clean);
  if (clean.endsWith('/')) return existsSync(join(target, 'index.html'));
  return existsSync(target) && statSync(target).isFile();
}

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}

if (!existsSync(DIST)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const failures = [];

const dropped = new Set(readList('tests/fixtures/dropped-urls.txt'));
const live = readList('tests/fixtures/live-urls.txt').filter((path) => !dropped.has(path));
for (const path of live) {
  if (!resolves(path)) failures.push(`live URL no longer resolves: ${path}`);
}

let linkCount = 0;
for (const file of htmlFiles(DIST)) {
  const html = readFileSync(file, 'utf8');
  for (const [, target] of html.matchAll(/\s(?:href|src)="(\/[^"/][^"]*|\/)"/g)) {
    linkCount++;
    if (!resolves(target)) failures.push(`${file}: broken internal link ${target}`);
  }
}

for (const failure of failures) console.error(failure);
console.log(
  `${live.length} live URLs and ${linkCount} internal links checked, ` +
    `${dropped.size} dropped on purpose, ${failures.length} failed.`,
);
process.exit(failures.length ? 1 : 0);
