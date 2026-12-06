import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { assertUniqueCategorySlugs, categoryPath, categorySlug } from '../src/lib/categories';
import { postsByCategory } from './posts';

const categoryNames = () => [...postsByCategory().keys()];

const livePaths = readFileSync('tests/fixtures/live-urls.txt', 'utf8')
  .split('\n')
  .filter((path) => /^\/categories\/[^/]+\/$/.test(path));

describe('category slugs', () => {
  it('keep every category address the live site had', () => {
    expect(livePaths.length).toBeGreaterThan(0);
    expect(categoryNames().map(categoryPath)).toEqual(expect.arrayContaining(livePaths));
  });

  it.each([
    ['Alarm 3', 'alarm-3'],
    ['C#', 'c'],
    ['Windows Communication Foundation', 'windows-communication-foundation'],
    ['  Mixed   Case & Symbols! ', 'mixed-case-symbols'],
  ])('%s becomes %s', (name, slug) => expect(categorySlug(name)).toBe(slug));

  it('accepts the categories in use today', () =>
    expect(() => assertUniqueCategorySlugs(categoryNames())).not.toThrow());

  it('refuses two categories that would share an address', () =>
    expect(() => assertUniqueCategorySlugs(['C#', 'Ruby', 'C'])).toThrow(/"C#".*"C"|"C".*"C#"/));

  it('refuses a category with nothing usable in its name', () =>
    expect(() => assertUniqueCategorySlugs(['!!!'])).toThrow(/"!!!"/));
});
