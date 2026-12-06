import { describe, expect, it } from 'vitest';
import { formatDate } from '../src/lib/dates';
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

describe('post paths that clash with the rest of the site', () => {
  it('throws when a post takes the address of a page', () =>
    expect(() =>
      assertUniquePermalinks([{ id: 'page about', path: '/about/' }, { id: '2027-01-01-me', path: '/about/' }]),
    ).toThrow(/page about.*2027-01-01-me/));

  it.each(['/', '/categories/c/', '/posts/', '/posts/page/2/', '/page/3/', '/index.xml/'])(
    'throws when a post is placed at the reserved address %s',
    (path) => expect(() => assertUniquePermalinks([{ id: '2027-01-01-x', path }])).toThrow(/2027-01-01-x.*reserved/),
  );
});

describe('dates', () => {
  // The site has always shown the date as written in the post (UTC).
  it('shows the calendar day written in the post', () => {
    expect(formatDate(new Date('2018-04-01T23:00:33Z'))).toBe('April 1, 2018');
    expect(formatDate(new Date('2009-07-04T03:51:00Z'))).toBe('July 4, 2009');
    expect(formatDate(new Date('2009-01-01T03:00:00Z'))).toBe('January 1, 2009');
  });

  it('shows a date written without a time as that same day', () =>
    expect(formatDate(new Date('2027-03-01'))).toBe('March 1, 2027'));

  it('puts a post in the month its date is shown in', () => {
    expect(permalinkFor('2027-03-01-x', new Date('2027-03-01'))).toBe('/2027/03/x/');
    expect(permalinkFor('2027-03-01-x', new Date('2027-03-01T02:00:00Z'))).toBe('/2027/03/x/');
    expect(permalinkFor('2027-02-28-x', new Date('2027-02-28T23:30:00Z'))).toBe('/2027/02/x/');
  });
});
