# Astro Migration and Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Hugo site with an Astro static site that keeps every live URL working and has the new profile-sidebar design with post previews.

**Architecture:** Posts and pages are Markdown in Astro content collections with a validated schema. Small pure functions in `src/lib/` (permalinks, excerpts, category slugs) carry the logic and are unit-tested with Vitest; Astro pages and components only compose them. A script checks the built `dist/` against a fixture of the live site's URLs.

**Tech Stack:** Astro (current stable), TypeScript strict, Vitest, `@astrojs/rss`, `node-html-parser`, `unified` + `remark-parse` (tests only), plain CSS, GitHub Pages via Actions.

**Spec:** `docs/superpowers/specs/2026-12-06-astro-migration-redesign-design.md`. Mockups: `.superpowers/brainstorm/2913776-1796580720/content/sidebar-excerpts.html` (the picked design) and `home-directions.html` (option B).

## Global Constraints

- Work on a branch named `astro-migration`. Never push, open a pull request, or merge. A push to `main` deploys to the live domain.
- Commit only if Russell has said commits on the branch are OK. If he has, commit at the end of each task with a one-line message. If not, leave changes in the working tree and skip the commit step.
- Use the current stable Astro and a current Node LTS. Read the Astro docs for the installed version before using content collections, Shiki config, pagination and endpoints; do not rely on remembered APIs.
- Output is static only. No client-side JavaScript in the built pages. No React, no CSS framework.
- Site URL `https://russellpatterson.com`. Every page URL ends in a trailing slash (`trailingSlash: 'always'`, directory-style output).
- Post text is not rewritten. The only content edits allowed are Task 2's code fences and broken image references, and moving files.
- Dates are displayed in the `America/New_York` time zone, set explicitly in the formatter so output does not depend on the machine.
- Exact copy: title `Russell Patterson`; tagline `Software Engineer / Tech Enthusiast / Ally`; description `Russell Patterson's personal website`; footer `Not a strong bowler.` and `© 2008–<current year>`; nav labels `Blog`, `Things I Work On`, `About Me`, `Contact`, and `GitHub` linking to `https://github.com/russellwpatterson/`.
- Page size is 10 posts. Preview budget starts at 80 words and 6 code lines.

## Review Focus

1. **A post whose code contains angle brackets** (`2015-02-16-wcf-logging-all-soap-messages.md`, which once had its XML tags stripped): the XML must appear literally on the post page and in its preview. Test in Task 2.
2. **A preview cut inside a structure** (mid-list, mid-code-block, before an image): the preview HTML must stay balanced and never leave an unclosed `<pre>` or `<ul>`. Test in Task 3.
3. **A category name with characters that do not survive in a URL** (`C#`), and a post with no categories: slugs must match the live site and a chip-less post must render. Tests in Task 6.
4. **A new post with no `url`, and two posts that resolve to the same path:** the first gets `/YYYY/MM/<slug>/`; the second fails the build with a message naming both files. Tests in Task 1.
5. **An internal link or image that points at nothing** (three thumbnail references are already broken today): every root-relative `href` and `src` in the built HTML must resolve to a file in `dist/`. Check in Task 7.

---

## File Structure

```
astro.config.mjs            site, trailingSlash, Shiki light/dark themes
tsconfig.json               extends astro/tsconfigs/strict
vitest.config.ts
package.json                scripts: dev, build, preview, check, test, check:urls
public/                     everything from static/, plus favicon.svg, .nojekyll
src/content.config.ts       posts and pages collections with schemas
src/content/posts/*.md      the 77 posts (moved with git mv)
src/content/pages/*.md      about.md, things-i-work-on.md, contact.md
src/lib/site.ts             SITE and NAV constants
src/lib/permalink.ts        permalinkFor, assertUniquePermalinks
src/lib/posts.ts            getPosts, postPath, formatDate
src/lib/excerpt.ts          makeExcerpt
src/lib/categories.ts       categorySlug, categoryPath, groupByCategory
src/lib/feed.ts             buildFeed
src/styles/global.css       colour variables (light and dark), type, layout
src/layouts/Base.astro      html shell, sidebar, footer
src/layouts/Redirect.astro  meta-refresh redirect page
src/components/             Sidebar, CategoryChips, PostPreview, Pager
src/pages/index.astro                 blog page 1
src/pages/page/[page].astro           blog pages 2..N
src/pages/[...path].astro             post pages
src/pages/[slug].astro                the three pages
src/pages/categories/index.astro      category index
src/pages/categories/[slug]/index.astro
src/pages/categories/[slug]/page/[n].astro   redirects
src/pages/posts/index.astro           redirect to /
src/pages/posts/page/[n].astro        redirects
src/pages/index.xml.ts, src/pages/posts/index.xml.ts, src/pages/sitemap.xml.ts
src/pages/404.astro
scripts/check-urls.mjs      dist/ versus live URL fixture, plus internal links
tests/*.test.ts             unit and content tests
tests/fixtures/live-urls.txt, tests/fixtures/dropped-urls.txt
```

---

### Task 1: Astro project, content collections, permalinks; Hugo removed

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `src/content.config.ts`, `src/lib/site.ts`, `src/lib/permalink.ts`, `src/lib/posts.ts`, `src/pages/index.astro` (placeholder list of titles), `tests/permalink.test.ts`, `tests/fixtures/live-urls.txt`
- Move: `content/posts/*.md` → `src/content/posts/`; `content/{about,things-i-work-on,contact}/index.md` → `src/content/pages/<name>.md`; `static/*` → `public/`; `.nojekyll` → `public/.nojekyll`
- Delete: `hugo.toml`, `archetypes/`, `themes/`, `.gitmodules`, `content/` (including `content/posts/_index.md`)
- Modify: `.gitignore` (remove `public/`, `resources/**`, `.hugo_build.lock`; add `node_modules/`, `dist/`, `.astro/`; keep `.superpowers/`)

**Interfaces:**
- Produces:
  - `SITE: { title, tagline, description, url, github, footer, since: 2008, pageSize: 10 }` and `NAV: { label: string; href: string }[]` from `src/lib/site.ts`, values from Global Constraints.
  - `permalinkFor(id: string, date: Date, url?: string): string`: returns a path with leading and trailing slash. With `url`, returns it normalised. Without, returns `/YYYY/MM/<id minus its leading YYYY-MM-DD- prefix>/` using the UTC year and month.
  - `assertUniquePermalinks(entries: { id: string; path: string }[]): void`: throws an `Error` whose message contains both ids when two share a path.
  - `type Post = CollectionEntry<'posts'>`; `getPosts(): Promise<Post[]>` (drafts excluded in production builds, newest first, calls `assertUniquePermalinks`); `postPath(post: Post): string`; `formatDate(d: Date): string` giving `February 22, 2020` style in `America/New_York`.
  - `posts` schema: `title` string required; `date` date required; `categories` string array default `[]`; `draft` boolean default `false`; `url` string optional; `author` string optional. `pages` schema: `title` string required; other existing keys (`date`, `draft`, `type`, `url`, `author`) optional.

- [ ] **Step 1:** Create branch `astro-migration` from `main`.
- [ ] **Step 2: Capture the live URL fixture before anything changes.** Fetch `https://russellpatterson.com/sitemap.xml`, write every URL's path, one per line, sorted, to `tests/fixtures/live-urls.txt`. Append these paths, which are live but not in the sitemap: `/index.xml`, `/posts/index.xml`, `/alarm/alarm-latest.exe`, `/apps/alarm/alarm-latest.exe`, `/images/profile_picture.jpeg`, `/categories/alarm-3/page/2/`, and `/posts/page/2/` through `/posts/page/4/`. Send no identifying headers. If the fetch fails, stop and report; do not invent the list.
- [ ] **Step 3:** Initialise the project by hand (not the interactive wizard): install `astro`, and dev dependencies `typescript`, `@astrojs/check`, `vitest`. Scripts: `dev`, `build` (`astro build`), `preview`, `check` (`astro check`), `test` (`vitest run`). Commit the lockfile with the task.
- [ ] **Step 4:** Do the moves and deletions listed under Files with `git mv` / `git rm`. `themes/hugo-coder` is a submodule: remove it with `git rm` and delete `.gitmodules`.
- [ ] **Step 5: Write the failing tests** in `tests/permalink.test.ts`:

```ts
it('uses the front matter url when present', () =>
  expect(permalinkFor('2018-04-01-x', new Date('2018-04-01T23:00:33Z'), '/2018/04/x/')).toBe('/2018/04/x/'));
it('adds missing slashes to a url', () =>
  expect(permalinkFor('a', new Date('2020-01-01T00:00:00Z'), '2020/01/a')).toBe('/2020/01/a/'));
it('derives a path from the date and file name when url is absent', () =>
  expect(permalinkFor('2027-03-09-hello-again', new Date('2027-03-09T12:00:00Z'))).toBe('/2027/03/hello-again/'));
it('throws naming both files when two posts share a path', () =>
  expect(() => assertUniquePermalinks([{ id: 'a', path: '/x/' }, { id: 'b', path: '/x/' }])).toThrow(/a.*b|b.*a/));
```

- [ ] **Step 6:** Run `npm test`. Expected: FAIL, module not found.
- [ ] **Step 7:** Implement `src/lib/permalink.ts`, `src/lib/site.ts`, `src/content.config.ts`, `src/lib/posts.ts`, and `astro.config.mjs` (`site`, `trailingSlash: 'always'`).
- [ ] **Step 8:** Write `src/pages/index.astro` as a bare list of every post title linked to `postPath(post)`, and `src/pages/[...path].astro` rendering each post's body with no styling. These are replaced in Tasks 4 and 5; they exist so the build exercises the collection now.
- [ ] **Step 9:** Run `npm test`, `npm run check`, `npm run build`. Expected: all pass; `dist/2018/04/new-in-c-7-0-part-4-expression-bodied-members/index.html` and `dist/apps/alarm/alarm-latest.exe` exist.
- [ ] **Step 10:** Prove validation works: temporarily delete `title` from one post, run `npm run build`, confirm it fails naming that file, then restore it.

---

### Task 2: Code fences and broken image references

**Files:**
- Modify: the 17 posts in `src/content/posts/` that contain indented code blocks; the posts referencing missing thumbnails
- Modify: `astro.config.mjs` (Shiki light and dark themes)
- Test: `tests/content.test.ts`

**Interfaces:**
- Consumes: nothing from code; reads `src/content/posts/*.md` and `public/` directly.

- [ ] **Step 1: Write the failing tests** in `tests/content.test.ts` (dev dependencies `unified`, `remark-parse`, `unist-util-visit`):
  - `every code block has a language`: parse each post body to mdast; assert no `code` node has `lang` null or empty. Failure message lists `file:line`.
  - `every root-relative image and link target exists`: for each `image` and `link` node whose URL starts with `/media/`, `/images/`, `/alarm/` or `/apps/`, assert the file exists under `public/`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL, listing blocks in 17 posts and the missing files `powershellwithgit-300x35.png`, `months-cte-results-287x300.png`, `2014-02-20-18.36.08-225x300.jpg` (and any others the test finds).
- [ ] **Step 3:** Convert each indented block to a fenced block. Choose the language from the code itself: `csharp`, `sql`, `ruby`, `powershell`, `objc`, `swift`, `xml`, `bash`; use `text` for console output. Remove the stray whitespace-only lines the WordPress export left at the top of each block. Do not change any character of the code.
- [ ] **Step 4:** Point each broken thumbnail reference at the file that exists: the full-size image of the same name, and `2014-02-20-18.36.08-660x880.jpg` for the Chuckie photo.
- [ ] **Step 5:** Configure Shiki with one light and one dark theme using the dual-theme option in the installed Astro version's docs.
- [ ] **Step 6: Review Focus 1.** Add a test `the WCF post keeps its XML`: after `npm run build`, read `dist/2015/02/wcf-logging-all-soap-messages/index.html` (confirm the path from the post's `url`) and assert its text content contains `<system.diagnostics>` or, if that tag is not in the post, the first XML opening tag that appears in the post's source. Put build-dependent tests in `tests/dist.test.ts` and have `npm test` run after `npm run build` in the `check:all` script: `astro check && astro build && vitest run`.
- [ ] **Step 7:** Run `npm run check:all`. Expected: PASS.

---

### Task 3: Preview excerpts

**Files:**
- Create: `src/lib/excerpt.ts`
- Test: `tests/excerpt.test.ts`

**Interfaces:**
- Produces: `makeExcerpt(html: string, opts?: { words?: number; codeLines?: number }): { html: string; truncated: boolean }`. Defaults `words: 80`, `codeLines: 6`.

Rule, applied to the top-level blocks of the rendered post in order:
1. Always include the first block.
2. Keep including blocks while the running word count of included text is under `words`.
3. A `<pre>` block is included cut to its first `codeLines` lines and ends the excerpt.
4. `truncated` is true when anything was left out, including lines cut from a `<pre>`.
5. Output is well-formed: every opened element is closed.

- [ ] **Step 1: Write the failing tests:**

```ts
const p = (n: number) => `<p>${Array(n).fill('word').join(' ')}</p>`;
it('returns a short post whole and untruncated', () =>
  expect(makeExcerpt(p(20) + p(5))).toEqual({ html: p(20) + p(5), truncated: false }));
it('stops once the word budget is reached', () => {
  const r = makeExcerpt(p(50) + p(50) + p(50));
  expect(r.html).toBe(p(50) + p(50)); expect(r.truncated).toBe(true); });
it('always includes a long first block', () =>
  expect(makeExcerpt(p(300) + p(10)).html).toBe(p(300)));
it('cuts a code block to six lines and stops', () => {
  const pre = `<pre><code>${Array(10).fill('<span class="line">x</span>').join('\n')}</code></pre>`;
  const r = makeExcerpt(p(5) + pre + p(5));
  expect(r.html.match(/class="line"/g)).toHaveLength(6);
  expect(r.html.endsWith('</code></pre>')).toBe(true);
  expect(r.html).not.toContain('<p>word word word word word</p><p>'); expect(r.truncated).toBe(true); });
it('does not mark a short code block as truncated', () =>
  expect(makeExcerpt(`<pre><code><span class="line">x</span></code></pre>`).truncated).toBe(false));
it('never splits a list', () => {
  const ul = `<ul>${Array(30).fill('<li>one two three four</li>').join('')}</ul>`;
  expect(makeExcerpt(p(10) + ul + p(10)).html).toBe(p(10) + ul); });
it('handles an empty body', () =>
  expect(makeExcerpt('')).toEqual({ html: '', truncated: false }));
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement with `node-html-parser`. Check how the installed Shiki marks lines in its output (`span.line` separated by newlines) and cut on that; fall back to splitting text on `\n` when there are no line spans.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.

---

### Task 4: Layout, sidebar, post page, the three pages, 404

**Files:**
- Create: `src/styles/global.css`, `src/layouts/Base.astro`, `src/components/Sidebar.astro`, `src/components/CategoryChips.astro`, `src/pages/[slug].astro`, `src/pages/404.astro`, `public/favicon.svg`
- Modify: `src/pages/[...path].astro`
- Test: `tests/dist.test.ts`

**Interfaces:**
- Consumes: `SITE`, `NAV`, `getPosts`, `postPath`, `formatDate`.
- Produces:
  - `Base.astro` props `{ title?: string; description?: string; current?: string }`; `current` is the nav `href` to mark active. `<title>` is `<title> · Russell Patterson`, or just `Russell Patterson` when `title` is absent. Head includes `<link rel="alternate" type="application/rss+xml" href="/index.xml">`, canonical URL and favicon.
  - `CategoryChips.astro` props `{ categories: string[]; link?: boolean }`. Renders nothing for an empty list. Until Task 6, chips are plain text; Task 6 turns them into links.

- [ ] **Step 1: Write the failing tests** in `tests/dist.test.ts` (parse built files with `node-html-parser`):
  - post page `/2018/04/new-in-c-7-0-part-4-expression-bodied-members/` has an `h1` with the post title, a `time` reading `April 1, 2018`, chips `C#` and `Technical`, and previous/next links whose `href`s are the neighbouring posts' paths;
  - the newest post has no "next" link and the oldest no "previous";
  - `/about/`, `/things-i-work-on/`, `/contact/` each have their title in an `h1` and the sidebar marks the matching nav item with `aria-current="page"`;
  - every page's sidebar contains the tagline, five nav links, and an `img` whose `src` is `/images/profile_picture.jpeg`;
  - the footer contains `Not a strong bowler.` and `© 2008–`;
  - `dist/404.html` exists;
  - no built `.html` file contains a `<script` tag.
- [ ] **Step 2:** Run `npm run check:all`. Expected: FAIL on the new tests.
- [ ] **Step 3:** Build the layout to match mockup option B: fixed left sidebar about 230px wide with photo (round, 72px), name, tagline, nav; content column with a readable maximum width (about 720px). Below about 760px the sidebar becomes a compact header (small photo, name, nav in a wrapping row) above the content. Colours as CSS variables with a `prefers-color-scheme: dark` override; wire the Shiki dark theme to the same media query. System font stack; monospace stack for code; code blocks scroll horizontally instead of widening the page.
- [ ] **Step 4:** Post page: title, date, chips, body, previous/next links (previous = older). Pages: title and body. 404: a short message and a link home. `favicon.svg`: the initials `RP` on the accent colour.
- [ ] **Step 5:** Run `npm run check:all`. Expected: PASS.
- [ ] **Step 6:** Run `npm run dev` and look at a code-heavy post, a two-sentence post and `/about/` at 1280px and 390px wide, in light and dark. Fix anything that overflows or is hard to read.

---

### Task 5: Blog list homepage with previews and paging

**Files:**
- Create: `src/components/PostPreview.astro`, `src/components/Pager.astro`, `src/pages/page/[page].astro`
- Modify: `src/pages/index.astro`
- Test: `tests/dist.test.ts`

**Interfaces:**
- Consumes: `getPosts`, `postPath`, `formatDate`, `makeExcerpt`, `SITE.pageSize`, `CategoryChips`, `Base`.
- Produces: `PostPreview.astro` props `{ post: Post }`; `Pager.astro` props `{ page: number; total: number }` where page 1's URL is `/` and page N's is `/page/N/`.

- [ ] **Step 1: Write the failing tests:**
  - `/` lists exactly 10 `article`s, the first titled `Site Update`, in descending date order;
  - there are `Math.ceil(postCount / 10)` list pages, `/page/2/` exists, `/page/1/` does not;
  - `/` has an `Older` link to `/page/2/` and no `Newer` link; the last page has `Newer` and no `Older`; each shows `Page N of M`;
  - the preview for `Alarm 3.5.1 Released` (find its page by computing its index) contains `Go get it!` and has no `Read more` link;
  - the preview for `Site Update` has a `Read more` link whose `href` is that post's path, and does not contain text from late in the post (pick a sentence from its final paragraph);
  - every preview title links to the post's path.
- [ ] **Step 2:** Run `npm run check:all`. Expected: FAIL on the new tests.
- [ ] **Step 3:** Implement. Get each post's rendered HTML the way the installed Astro version documents for collection entries, and pass it through `makeExcerpt`. A truncated preview gets a fade over its last lines and a `Read more →` link; an untruncated one gets neither. Use Astro's own pagination for pages 2..N and render page 1 at `/` from the same component so the two cannot drift.
- [ ] **Step 4:** Run `npm run check:all`. Expected: PASS.
- [ ] **Step 5:** In `npm run dev`, compare `/` against `sidebar-excerpts.html`. Adjust the budget defaults in `makeExcerpt` only if previews are clearly too long or too short, and update Task 3's tests to match if you do.

---

### Task 6: Categories

**Files:**
- Create: `src/lib/categories.ts`, `src/pages/categories/index.astro`, `src/pages/categories/[slug]/index.astro`
- Modify: `src/components/CategoryChips.astro` (chips become links)
- Test: `tests/categories.test.ts`, `tests/dist.test.ts`

**Interfaces:**
- Consumes: `Post`, `getPosts`, `postPath`, `formatDate`.
- Produces: `categorySlug(name: string): string`; `categoryPath(name: string): string` returning `/categories/<slug>/`; `groupByCategory(posts: Post[]): Map<string, Post[]>` keyed by category name, each list newest first.

- [ ] **Step 1: Write the failing tests** in `tests/categories.test.ts`:
  - `slugs match the live site`: collect every distinct category name from the posts (15 today, including `C#`, `Alarm 3`, `Windows Communication Foundation`); assert the set of `categoryPath(name)` values equals the set of `/categories/<slug>/` lines in `tests/fixtures/live-urls.txt` (excluding `/categories/` itself and `/page/` paths);
  - `Alarm 3` → `/categories/alarm-3/`;
  - two names never produce the same slug.
  In `tests/dist.test.ts`: `/categories/` links to all category pages with post counts; `/categories/alarm-3/` lists 37 posts as date and title with no preview bodies; chips on a post page link to their category pages; a post with `categories: []` renders with no chip container (unit-render `CategoryChips` or assert on a fixture post added under `tests/fixtures/` and loaded only in test, whichever the installed Astro supports more simply).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `categorySlug` to reproduce the live slugs exactly. Derive the rule from the fixture (how the live site rendered `C#` is the case to look at); do not guess.
- [ ] **Step 4:** Build the two pages and link the chips.
- [ ] **Step 5:** Run `npm run check:all`. Expected: PASS.

---

### Task 7: Feeds, sitemap, redirects, and the URL check

**Files:**
- Create: `src/lib/feed.ts`, `src/pages/index.xml.ts`, `src/pages/posts/index.xml.ts`, `src/pages/sitemap.xml.ts`, `src/layouts/Redirect.astro`, `src/pages/posts/index.astro`, `src/pages/posts/page/[n].astro`, `src/pages/categories/[slug]/page/[n].astro`, `scripts/check-urls.mjs`, `tests/fixtures/dropped-urls.txt`
- Modify: `package.json` (`check:urls` script; append it to `check:all`)

**Interfaces:**
- Consumes: `getPosts`, `postPath`, `SITE`, `groupByCategory`, `categoryPath`.
- Produces: `buildFeed(context: APIContext): Promise<Response>`; `Redirect.astro` props `{ to: string }`, emitting `<meta http-equiv="refresh" content="0; url=...">`, a canonical link, `noindex`, and a visible link.

- [ ] **Step 1: Write `scripts/check-urls.mjs` first.** For each path in `tests/fixtures/live-urls.txt` not listed in `tests/fixtures/dropped-urls.txt`: a path ending in `/` must have `dist/<path>index.html`; any other path must exist as a file. Then, for every `.html` file in `dist/`, every root-relative `href` and `src` must resolve the same way (Review Focus 5). Print each failure and exit 1 if there are any; print the counts checked and exit 0 otherwise.
- [ ] **Step 2:** Create `tests/fixtures/dropped-urls.txt` containing `/tags/` and nothing else. (Per-category feeds are not in the fixture, so they need no entry; they are dropped per the spec.)
- [ ] **Step 3:** Run `npm run build && npm run check:urls`. Expected: FAIL, listing `/posts/`, `/posts/page/N/`, `/categories/alarm-3/page/2/`, `/index.xml`, `/posts/index.xml`, `/sitemap.xml`.
- [ ] **Step 4:** Feeds with `@astrojs/rss`: both endpoints call `buildFeed`. All posts, newest first; item `link` and `guid` are the absolute post URL; item `description` is the plain text of the post's excerpt.
- [ ] **Step 5:** `sitemap.xml.ts`: every post, the three pages, `/`, the list pages, `/categories/` and each category page, as absolute URLs. Redirect pages are not listed.
- [ ] **Step 6:** Redirects: `/posts/` → `/`. `/posts/page/N/` for N from 2 to `ceil(postCount / 20)` → `/page/(2N-1)/` (the new page that starts with the same post). `/categories/<slug>/page/N/` for every category with more than 20 posts, N from 2 to `ceil(count / 20)` → `/categories/<slug>/`.
- [ ] **Step 7:** Add to `tests/dist.test.ts`: `/index.xml` and `/posts/index.xml` are byte-identical, parse as XML, and have one `item` per post; an item title containing `C#` and one containing an apostrophe survive intact; `/posts/page/2/index.html` contains a refresh to `/page/3/`.
- [ ] **Step 8:** Run `npm run check:all`. Expected: PASS, with the URL check reporting zero failures. If any live URL still fails, either make it resolve or add it to `dropped-urls.txt` and report it to Russell in the final summary.

---

### Task 8: CI, Dependabot, final verification

**Files:**
- Modify: `.github/workflows/gh-pages.yml`, `.github/dependabot.yml`
- Create: `README.md` (how to run, build, check, and add a post: file name pattern, front matter fields, where images go)

- [ ] **Step 1:** Workflow: keep triggers, permissions, concurrency and the deploy job as they are. In the build job, replace the Dart Sass and Hugo steps with: Node setup at the LTS major used locally with npm caching, `npm ci`, `npm run check:all`. Upload `./dist`. Rename the workflow `Build and Deploy Site`. Remove `submodules: recursive`, `HUGO_VERSION`, `DART_SASS_VERSION`; keep `TZ`. Check the current major versions of the actions used rather than assuming.
- [ ] **Step 2:** Dependabot: remove the `gitsubmodule` entry; add `npm`, monthly, with minor and patch updates grouped into one pull request.
- [ ] **Step 3:** From a clean state (`rm -rf node_modules dist .astro && npm ci && npm run check:all`). Expected: PASS.
- [ ] **Step 4:** Confirm nothing Hugo remains: search the repo for `hugo` (case-insensitive) outside `docs/` and `.superpowers/`. Expected: no matches except historical post text.
- [ ] **Step 5:** `npm run preview`, then check against the spec's "Done when": home, a code-heavy post, a two-sentence post, a category page and the three pages at 1280px and 390px, light and dark; download `/apps/alarm/alarm-latest.exe` and `/alarm/alarm-latest.exe` from the preview server and confirm each is byte-identical to the file in `public/`.
- [ ] **Step 6:** Stop. Report to Russell: the preview command, the URL check counts, the contents of `dropped-urls.txt`, the 17 posts whose code blocks were converted, and anything that differs from the spec. Do not push or merge.
