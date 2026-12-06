import { describe, expect, it } from 'vitest';
import { assertUniquePermalinks, permalinkFor } from '../src/lib/permalink';

describe('permalinkFor', () => {
  it('uses the front matter url when present', () =>
    expect(permalinkFor('2018-04-01-x', new Date('2018-04-01T23:00:33Z'), '/2018/04/x/')).toBe('/2018/04/x/'));
  it('adds missing slashes to a url', () =>
    expect(permalinkFor('a', new Date('2020-01-01T00:00:00Z'), '2020/01/a')).toBe('/2020/01/a/'));
  it('derives a path from the date and file name when url is absent', () =>
    expect(permalinkFor('2027-03-09-hello-again', new Date('2027-03-09T12:00:00Z'))).toBe('/2027/03/hello-again/'));
});

describe('assertUniquePermalinks', () => {
  it('throws naming both files when two posts share a path', () =>
    expect(() => assertUniquePermalinks([{ id: 'a', path: '/x/' }, { id: 'b', path: '/x/' }])).toThrow(/a.*b|b.*a/));
  it('accepts distinct paths', () =>
    expect(() => assertUniquePermalinks([{ id: 'a', path: '/x/' }, { id: 'b', path: '/y/' }])).not.toThrow());
});
