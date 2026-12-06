import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { categoryPath, categorySlug } from '../src/lib/categories';

const POSTS_DIR = 'src/content/posts';

/** Category names read straight from the posts' front matter. */
function categoryNames(): string[] {
  const names = new Set<string>();
  for (const file of readdirSync(POSTS_DIR)) {
    const frontMatter = readFileSync(join(POSTS_DIR, file), 'utf8').split('\n---\n')[0] ?? '';
    const block = frontMatter.match(/^categories:\n((?:- .*\n?)*)/m)?.[1] ?? '';
    for (const line of block.split('\n')) {
      if (line.startsWith('- ')) names.add(line.slice(2).trim().replace(/^(['"])(.*)\1$/, '$2'));
    }
  }
  return [...names];
}

const livePaths = readFileSync('tests/fixtures/live-urls.txt', 'utf8')
  .split('\n')
  .filter((path) => /^\/categories\/[^/]+\/$/.test(path));

describe('category slugs', () => {
  it('match the live site', () =>
    expect(categoryNames().map(categoryPath).sort()).toEqual([...livePaths].sort()));

  it.each([
    ['Alarm 3', 'alarm-3'],
    ['C#', 'c'],
    ['Windows Communication Foundation', 'windows-communication-foundation'],
    ['  Mixed   Case & Symbols! ', 'mixed-case-symbols'],
  ])('%s becomes %s', (name, slug) => expect(categorySlug(name)).toBe(slug));

  it('never gives two categories the same address', () => {
    const paths = categoryNames().map(categoryPath);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
