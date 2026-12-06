import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exists, htmlFiles, page, read } from './dist';
import { postsByCategory, publishedPosts } from './posts';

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
const SITE_UPDATES = '/2020/02/site-updates/';
const posts = publishedPosts();
const newest = posts[0]!;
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

  it('shows the same date the old site did for a post written late at night', () =>
    expect(page('/2009/07/alarm-3-5-9-released-other-news/').querySelector('article time')?.text.trim()).toBe(
      'July 4, 2009',
    ));

  it('links to the neighbouring posts', () => {
    expect(doc.querySelector('a[rel="prev"]')?.getAttribute('href')).toBe(PART3);
    expect(doc.querySelector('a[rel="next"]')?.getAttribute('href')).toBe(SITE_UPDATES);
  });

  it('has no next link on the newest post and no previous on the oldest', () => {
    expect(page(newest.path).querySelector('a[rel="next"]')).toBeNull();
    expect(page(newest.path).querySelector('a[rel="prev"]')).not.toBeNull();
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
      ['Patterson Software', 'https://pattersonsoftware.com/'],
    ]);
    const footer = doc.querySelector('footer')?.text ?? '';
    expect(footer).toContain('Not a strong bowler.');
    expect(footer).toContain(`© 2008–${new Date().getFullYear()}`);
    expect(doc.querySelector('footer .year')?.text).toBe(String(new Date().getFullYear()));
    expect(doc.querySelector('link[rel="alternate"][type="application/rss+xml"]')?.getAttribute('href')).toBe('/index.xml');
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://russellpatterson.com${path}`);
  });

  it('marks the external sidebar links with an icon, set apart from the site links', () => {
    const links = page('/').querySelectorAll('.sidebar nav a');
    const external = links.filter((a) => a.getAttribute('href')?.startsWith('http'));
    const internal = links.filter((a) => a.getAttribute('href')?.startsWith('/'));
    expect(external.map((a) => a.text.trim())).toEqual(['GitHub', 'Patterson Software']);
    for (const a of external) expect(a.querySelectorAll('svg.icon-external[aria-hidden="true"]')).toHaveLength(1);
    for (const a of internal) expect(a.querySelector('svg')).toBeNull();
    const grouped = page('/').querySelectorAll('.sidebar nav .external-links a');
    expect(grouped.map((a) => a.text.trim())).toEqual(['GitHub', 'Patterson Software']);
  });

  it('has a 404 page', () => expect(exists('/404.html')).toBe(true));

  it('ships no script files, only the inline theme script', () => {
    const jsFiles = readdirSync('dist', { recursive: true }).filter((file) => /\.m?js$/.test(String(file)));
    expect(jsFiles).toEqual([]);
    for (const file of htmlFiles()) {
      const html = readFileSync(file, 'utf8');
      expect(html, file).not.toMatch(/<script[^>]*\ssrc=/i);
      expect(html.match(/<script/gi)?.length ?? 0, file).toBeLessThanOrEqual(1);
    }
  });

  it('has a sun/moon theme toggle in the footer, hidden until the script enables it', () => {
    const doc = page('/');
    const button = doc.querySelector('footer button.theme-toggle');
    expect(button).not.toBeNull();
    expect(button?.hasAttribute('hidden')).toBe(true);
    expect(button?.getAttribute('type')).toBe('button');
    expect(button?.querySelector('svg.icon-sun')).not.toBeNull();
    expect(button?.querySelector('svg.icon-moon')).not.toBeNull();
    expect(button?.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2);
    expect(doc.querySelector('.sidebar .theme-toggle')).toBeNull();
  });

  it('styles an explicit theme choice as well as the system setting', () => {
    const css = readdirSync('dist/_astro')
      .filter((file) => file.endsWith('.css'))
      .map((file) => readFileSync(`dist/_astro/${file}`, 'utf8'))
      .join('');
    expect(css).toMatch(/\[data-theme=["']?dark["']?\]/);
    expect(css).toMatch(/:not\(\[data-theme=["']?light["']?\]\)/);
    expect(css).toContain('prefers-color-scheme:dark');
  });
});

describe('blog list', () => {
  const postCount = posts.length;
  const pageCount = Math.ceil(postCount / 10);
  const listPath = (n: number) => (n === 1 ? '/' : `/page/${n}/`);
  /** The list page a post's preview is on. */
  const listPageOf = (path: string) => page(listPath(Math.floor(posts.findIndex((post) => post.path === path) / 10) + 1));
  const home = page('/');
  const last = page(listPath(pageCount));
  const preview = (doc: ReturnType<typeof page>, path: string) =>
    doc.querySelectorAll('main article').find((article) => article.querySelector('h2 a')?.getAttribute('href') === path);

  it('shows ten posts on the homepage, newest first', () => {
    const articles = home.querySelectorAll('main article');
    expect(articles).toHaveLength(Math.min(10, postCount));
    expect(articles[0]?.querySelector('h2')?.text.trim()).toBe(newest.title);
    const dates = articles.map((article) => article.querySelector('time')?.getAttribute('datetime') ?? '');
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('splits every published post across the list pages', () => {
    expect(exists('/page/1/')).toBe(false);
    expect(exists(listPath(pageCount + 1))).toBe(false);
    let total = 0;
    for (let n = 1; n <= pageCount; n++) total += page(listPath(n)).querySelectorAll('main article').length;
    expect(total).toBe(postCount);
  });

  it('links between list pages', () => {
    expect(home.querySelector('.pager a[rel="next"]')?.getAttribute('href')).toBe('/page/2/');
    expect(home.querySelector('.pager a[rel="prev"]')).toBeNull();
    expect(home.querySelector('.pager')?.text).toContain(`Page 1 of ${pageCount}`);
    expect(page('/page/2/').querySelector('.pager a[rel="prev"]')?.getAttribute('href')).toBe('/');
    expect(last.querySelector('.pager a[rel="next"]')).toBeNull();
    expect(last.querySelector('.pager a[rel="prev"]')?.getAttribute('href')).toBe(listPath(pageCount - 1));
    expect(last.querySelector('.pager')?.text).toContain(`Page ${pageCount} of ${pageCount}`);
  });

  it('shows a short post whole, without a Read more link', () => {
    const article = preview(listPageOf(OLDEST), OLDEST);
    expect(article?.text).toContain('Go get it!');
    expect(article?.querySelector('a.read-more')).toBeNull();
  });

  it('cuts a long post and links to the rest', () => {
    const article = preview(listPageOf(SITE_UPDATES), SITE_UPDATES);
    expect(article?.text).toContain('I wanted to spend a few minutes');
    expect(article?.text).not.toContain('Avery (8), Polly (8)');
    expect(article?.querySelector('a.read-more')?.getAttribute('href')).toBe(SITE_UPDATES);
    expect(article?.querySelector('a.read-more')?.text).toContain('Read more');
  });

  it('shows code in a preview as text, not markup', () => {
    const article = preview(listPageOf(PART3), PART3);
    expect(article?.querySelector('pre')?.text).toContain('private static string[] strings');
  });

  it('marks Blog as the current section on every list page', () =>
    expect(page('/page/2/').querySelector('.sidebar nav a[aria-current="page"]')?.getAttribute('href')).toBe('/'));
});

describe('categories', () => {
  const groups = postsByCategory();

  it('lists every category with its post count', () => {
    const items = page('/categories/').querySelectorAll('main li');
    expect(items).toHaveLength(groups.size);
    const alarm = items.find((li) => li.querySelector('a')?.getAttribute('href') === '/categories/alarm-3/');
    expect(alarm?.text).toContain('Alarm 3');
    expect(alarm?.text).toContain(`${groups.get('Alarm 3')?.length} posts`);
  });

  it('lists a category as dates and titles, without previews', () => {
    const doc = page('/categories/alarm-3/');
    expect(doc.querySelector('h1')?.text).toContain('Alarm 3');
    expect(doc.querySelectorAll('main li')).toHaveLength(groups.get('Alarm 3')?.length ?? -1);
    expect(doc.querySelector('main li a')?.getAttribute('href')).toMatch(/^\/20\d\d\/\d\d\/.+\/$/);
    expect(doc.querySelector('main li time')).not.toBeNull();
    expect(doc.querySelector('.excerpt')).toBeNull();
  });

  it('links chips to their category pages', () => {
    const chips = page(PART4).querySelectorAll('article a.chip');
    expect(chips.map((chip) => chip.getAttribute('href'))).toEqual(['/categories/c/', '/categories/technical/']);
  });
});

describe('feeds, sitemap and redirects', () => {
  const postCount = posts.length;

  it('serves the same feed at both addresses, one item per post', () => {
    const feed = read('/index.xml');
    expect(read('/posts/index.xml')).toBe(feed);
    expect(feed.startsWith('<?xml')).toBe(true);
    expect(feed.match(/<item>/g)).toHaveLength(postCount);
    expect(feed.indexOf(SITE_UPDATES)).toBeLessThan(feed.indexOf(OLDEST));
  });

  it('keeps special characters in feed titles and absolute links', () => {
    const feed = read('/index.xml');
    expect(feed).toContain('<title>New in C# 7.0: Part 4 - Expression-Bodied Members</title>');
    expect(feed).toContain(`<link>https://russellpatterson.com${PART4}</link>`);
    expect(feed).toContain(`<guid isPermaLink="true">https://russellpatterson.com${PART4}</guid>`);
    expect(feed).not.toContain('<description></description>');
  });

  it('describes posts in the feed with text, not highlighter markup', () => {
    const feed = read('/index.xml');
    expect(feed).not.toContain('&lt;span');
    expect(feed).not.toContain('class=&quot;');
  });

  it('lists every real page in the sitemap, and no redirects', () => {
    const sitemap = read('/sitemap.xml');
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    for (const path of ['/', '/page/2/', PART4, '/about/', '/categories/', '/categories/c/']) {
      expect(locs).toContain(`https://russellpatterson.com${path}`);
    }
    expect(locs.filter((loc) => loc?.includes('/posts/'))).toEqual([]);
    expect(new Set(locs).size).toBe(locs.length);
  });

  it.each([
    ['/posts/', '/'],
    ['/posts/page/1/', '/'],
    ['/posts/page/2/', '/page/3/'],
    ['/posts/page/4/', '/page/7/'],
    ['/categories/alarm-3/page/1/', '/categories/alarm-3/'],
    ['/categories/alarm-3/page/2/', '/categories/alarm-3/'],
    ['/categories/tv/page/1/', '/categories/tv/'],
  ])('redirects %s to %s', (from, to) => {
    const doc = page(from);
    expect(doc.querySelector('meta[http-equiv="refresh"]')?.getAttribute('content')).toBe(`0; url=${to}`);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://russellpatterson.com${to}`);
    expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
    expect(doc.querySelector('a')?.getAttribute('href')).toBe(to);
  });

  it('does not create redirects for old pages that never existed', () => {
    expect(exists('/posts/page/5/')).toBe(false);
    expect(exists('/categories/technical/page/2/')).toBe(false);
  });
});
