// Helpers for tests that read the built site. Run `astro build` first.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';

export const DIST = 'dist';

/** File on disk for a site path: `/a/` is `dist/a/index.html`. */
export function distFile(path: string): string {
  return join(DIST, path.endsWith('/') ? `${path}index.html` : path);
}

export function exists(path: string): boolean {
  return existsSync(distFile(path));
}

export function read(path: string): string {
  return readFileSync(distFile(path), 'utf8');
}

/** Parses HTML, including inside <pre>, which the parser skips by default. */
export function parseHtml(html: string): HTMLElement {
  return parse(html, { blockTextElements: { script: true, style: true } });
}

export function page(path: string): HTMLElement {
  return parseHtml(read(path));
}

export function htmlFiles(dir = DIST): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}
