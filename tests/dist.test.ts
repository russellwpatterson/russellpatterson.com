import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exists, htmlFiles, page } from './dist';

describe('post content', () => {
  it('the WCF post keeps its XML', () => {
    const text = page('/2015/02/wcf-logging-all-soap-messages/').text;
    expect(text).toContain('<system.serviceModel>');
    expect(text).toContain('<loggingBehavior />');
    expect(text).toContain('under <behaviorExtensions>');
  });
});

const PART4 = '/2018/04/new-in-c-7-0-part-4-expression-bodied-members/';
const PART3 = '/2018/03/new-in-c-7-0-part-3-ref-returns/';
const NEWEST = '/2020/02/site-updates/';
const OLDEST = '/2008/06/alarm-3-5-1-released/';
const PAGES = [
  { path: '/about/', title: 'About Me' },
  { path: '/things-i-work-on/', title: 'Things I Work On' },
  { path: '/contact/', title: 'Contact' },
];

describe('post page', () => {
  const doc = page(PART4);

  it('shows the title, date and categories', () => {
    expect(doc.querySelector('h1')?.text).toBe('New in C# 7.0: Part 4 - Expression-Bodied Members');
    expect(doc.querySelector('article time')?.text.trim()).toBe('April 1, 2018');
    expect(doc.querySelectorAll('article .chips .chip').map((chip) => chip.text.trim())).toEqual(['C#', 'Technical']);
  });

  it('links to the neighbouring posts', () => {
    expect(doc.querySelector('a[rel="prev"]')?.getAttribute('href')).toBe(PART3);
    expect(doc.querySelector('a[rel="next"]')?.getAttribute('href')).toBe(NEWEST);
  });

  it('has no next link on the newest post and no previous on the oldest', () => {
    expect(page(NEWEST).querySelector('a[rel="next"]')).toBeNull();
    expect(page(NEWEST).querySelector('a[rel="prev"]')).not.toBeNull();
    expect(page(OLDEST).querySelector('a[rel="prev"]')).toBeNull();
    expect(page(OLDEST).querySelector('a[rel="next"]')).not.toBeNull();
  });

  it('sets the browser title', () =>
    expect(doc.querySelector('title')?.text).toBe(
      'New in C# 7.0: Part 4 - Expression-Bodied Members · Russell Patterson',
    ));
});

describe('standalone pages', () => {
  it.each(PAGES)('$path has its title and marks its nav item current', ({ path, title }) => {
    const doc = page(path);
    expect(doc.querySelector('h1')?.text).toBe(title);
    const current = doc.querySelectorAll('.sidebar nav a[aria-current="page"]');
    expect(current.map((a) => a.getAttribute('href'))).toEqual([path]);
  });
});

describe('site frame', () => {
  it.each([PART4, '/about/', '/'])('%s has the sidebar and footer', (path) => {
    const doc = page(path);
    const sidebar = doc.querySelector('.sidebar');
    expect(sidebar?.text).toContain('Software Engineer / Tech Enthusiast / Ally');
    expect(sidebar?.querySelector('img')?.getAttribute('src')).toBe('/images/profile_picture.jpeg');
    expect(sidebar?.querySelectorAll('nav a').map((a) => [a.text.trim(), a.getAttribute('href')])).toEqual([
      ['Blog', '/'],
      ['Things I Work On', '/things-i-work-on/'],
      ['About Me', '/about/'],
      ['Contact', '/contact/'],
      ['GitHub', 'https://github.com/russellwpatterson/'],
    ]);
    const footer = doc.querySelector('footer')?.text ?? '';
    expect(footer).toContain('Not a strong bowler.');
    expect(footer).toContain(`© 2008–${new Date().getFullYear()}`);
    expect(doc.querySelector('link[rel="alternate"][type="application/rss+xml"]')?.getAttribute('href')).toBe('/index.xml');
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://russellpatterson.com${path}`);
  });

  it('has a 404 page', () => expect(exists('/404.html')).toBe(true));

  it('ships no scripts', () => {
    const withScripts = htmlFiles().filter((file) => /<script/i.test(readFileSync(file, 'utf8')));
    expect(withScripts).toEqual([]);
  });
});
