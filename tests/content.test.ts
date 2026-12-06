import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { describe, expect, it } from 'vitest';

const POSTS_DIR = 'src/content/posts';
const PAGES_DIR = 'src/content/pages';

function markdownFiles(): string[] {
  return [POSTS_DIR, PAGES_DIR].flatMap((dir) =>
    readdirSync(dir)
      .filter((name) => name.endsWith('.md'))
      .map((name) => join(dir, name)),
  );
}

/** Parses the body, with front matter blanked so line numbers stay true. */
function parse(file: string) {
  const source = readFileSync(file, 'utf8');
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, (fm) => fm.replace(/[^\n]/g, ''));
  return unified().use(remarkParse).parse(body);
}

describe('content', () => {
  it('every code block has a language', () => {
    const missing: string[] = [];
    for (const file of markdownFiles()) {
      visit(parse(file), 'code', (node) => {
        if (!node.lang) missing.push(`${file}:${node.position?.start.line}`);
      });
    }
    expect(missing).toEqual([]);
  });

  it('every root-relative image and link target exists', () => {
    const broken: string[] = [];
    for (const file of markdownFiles()) {
      visit(parse(file), ['image', 'link'], (node) => {
        const url = (node as { url: string }).url;
        if (!/^\/(media|images|alarm|apps)\//.test(url)) return;
        if (!existsSync(join('public', decodeURI(url)))) {
          broken.push(`${file}:${node.position?.start.line} ${url}`);
        }
      });
    }
    expect(broken).toEqual([]);
  });
});
