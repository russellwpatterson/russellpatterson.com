# Move russellpatterson.com from Hugo to Astro, with a redesign

Date: 2026-12-06

## Intent

Russell no longer wants the site on Hugo and wants something more robust.
"Robust" was not spelled out further; this design reads it as: a build that
fails on content mistakes, dependencies pinned in a lockfile, and site code
that lives in the repo instead of in a borrowed theme submodule. (That reading
was stated to Russell and not corrected.)

He also wants a general redesign so the site looks better: a blog with some
other content alongside it. It must remain a static site. He is interested in
React where it makes sense.

## Current state

- Hugo site using the `hugo-coder` theme as a git submodule. No custom
  layouts, no shortcodes, no math in content.
- `content/posts/`: 77 Markdown posts, 2008 to 2020. Each has front matter
  `author`, `date`, `draft`, `title`, `url`, `categories`. The `url` is the
  post's public path, e.g. `/2018/04/new-in-c-7-0-part-4-expression-bodied-members/`.
- Three pages: `content/about/`, `content/things-i-work-on/`, `content/contact/`.
- `static/`: Alarm installer at `/alarm/alarm-latest.exe` and
  `/apps/alarm/alarm-latest.exe`, images under `/media/`, profile photo at
  `/images/profile_picture.jpeg`.
- 17 posts contain code as indented blocks with no language. None use fences.
- A few posts reference thumbnail files that do not exist in `static/media/`
  (for example `powershellwithgit-300x35.png`); those images are broken today.
- Deployed to GitHub Pages by `.github/workflows/gh-pages.yml` on push to
  `main`; pull requests build without deploying. Dependabot watches GitHub
  Actions and the theme submodule.

## Goals

1. The site builds with Astro to plain static files and deploys to GitHub
   Pages as it does today.
2. Every public URL that exists today keeps working (see URL rules).
3. The site has the new look Russell picked (see Design).
4. Post front matter is validated at build time; a bad or missing field fails
   the build.
5. Hugo, the theme submodule and their config are gone from the repo.

## Non-goals

- Rewriting or pruning post content.
- Comments, search, analytics, newsletter.
- Surfacing post series ("Pattern of the Week", "New in C# 7.0") as projects.
  This was floated in a mockup and not picked up.
- Adding React now. Nothing in this design needs client-side interactivity.
  Astro's React integration can be added later in one step when a real use
  appears. (Builder's call, flagged to Russell.)

## Anti-goals

- Shipping JavaScript to readers for what is a text site, beyond the one
  small inline script the theme toggle needs.
- Breaking inbound links or the Alarm download links, which are referenced
  from outside the site.
- Depending on a third-party theme again.

## Approaches considered

1. **Astro (picked by Russell).** Markdown in a typed content collection,
   layouts as components in the repo, no JavaScript shipped by default, React
   available per component when wanted. Most moving parts of the three.
2. **Eleventy.** Simplest and closest to Hugo, but no built-in content
   validation and React is a bolt-on. Less robust in the sense above.
3. **Next.js static export.** React everywhere, but ships a React runtime on
   every page and needs a hand-built Markdown pipeline. Heavy for a blog.

## Design (decided with Russell, from mockups)

Mockups are in `.superpowers/brainstorm/2913776-1796580720/content/`
(`home-directions.html` option B, then `sidebar-excerpts.html`). They show
structure and feel; exact colours and fonts are the builder's to refine.

**Layout: profile sidebar.** A fixed left panel holds the profile photo,
name, the tagline "Software Engineer / Tech Enthusiast / Ally", and
navigation: Blog, Things I Work On, About Me, Contact, and an external GitHub
link (`https://github.com/russellwpatterson/`). Content sits in a readable
column to the right. Light, clean, blue-grey accents.

**Blog list is the homepage.** Posts newest first. Each entry shows date,
category chips, title, and a preview of the post's opening content,
including code if that comes first. The preview fades out and is followed
by a "Read more →" link.

**"Read more" goes to the post's own page.** It does not expand in place.

**Short posts show in full** on the list with no fade and no link. Many
Alarm release posts are two sentences.

**Paging:** 10 posts per page with Newer/Older links and "Page N of M".

## Design (builder's calls, not yet confirmed by Russell)

- **Small screens:** the sidebar collapses to a compact header with the
  navigation, above the content.
- **Dark mode:** follows the reader's system setting by default, with a
  toggle in the sidebar to switch. (Toggle requested by Russell after the
  first build; the choice is remembered in the browser, and toggling back to
  the system's own theme returns to following the system.)
- **Previews are cut at build time**, not clamped with CSS, so list pages do
  not carry every post's full text and no script is needed to decide whether
  "Read more" appears. Take leading blocks of the rendered post up to a
  budget (start around 80 words or 6 code lines, tune by eye against the
  mockup); if the whole post fits, show it whole.
- **Post page:** title, date, category chips, body, and previous/next post
  links at the bottom.
- **Category chips link** to a page listing posts in that category.
- **Footer:** "Not a strong bowler." and "© 2008–<current year>".
- **Favicon:** a simple generated one (initials). The current ones belong to
  the theme.
- **Styling:** plain CSS inside Astro components. No CSS framework.
- **Code highlighting:** Astro's built-in highlighter. Convert the indented
  code blocks in the 17 affected posts to fenced blocks with a language tag,
  so they highlight. This is the one permitted content edit, along with
  pointing the broken thumbnail references at the files that do exist (for
  the Chuckie photo that is only the 660x880 version).
- **TypeScript** in strict mode.

## URL rules

- Posts stay at their existing `url` paths. The front matter `url` remains
  the source of truth for existing posts. For new posts it is optional and
  defaults to `/YYYY/MM/<file-slug>/`.
- `/about/`, `/things-i-work-on/`, `/contact/` stay.
- `/` is page 1 of the blog. Later pages are `/page/2/` and so on.
- `/posts/` and Hugo's `/posts/page/N/` redirect to the new equivalents
  (static redirect pages; GitHub Pages has no server-side redirects).
- Category pages stay at `/categories/<slug>/`, using the same slugs the
  live site uses today.
- The RSS feed stays at `/index.xml`, and the same feed is also served at
  `/posts/index.xml`, which is the one the current Blog page advertises.
  Both are real feed files, since a feed reader cannot follow an HTML
  redirect page. (Builder's call.)
- `/categories/` becomes an index of all categories.
- A category page lists all of its posts on one page as date and title,
  without previews. Hugo's `/categories/<slug>/page/N/` paths redirect to
  the category page. (Builder's call.)
- Hugo's `/posts/page/N/` (20 per page) redirects to the new page holding
  the same posts' starting point, or to `/` if simpler.
- A 404 page exists.
- **Deliberately dropped** (live today, not in the sitemap except `/tags/`):
  per-category feeds at `/categories/<slug>/index.xml`,
  `/categories/index.xml`, and the empty `/tags/` page. (Builder's call:
  about 15 extra feeds for a blog last updated in 2020 is not worth
  carrying. Russell to confirm.)
- A sitemap is generated at `/sitemap.xml`.
- Everything in `static/` moves to `public/` unchanged, so `/alarm/`,
  `/apps/alarm/`, `/media/` and `/images/` paths are identical.
- Trailing slashes as today.

**Check:** fetch the live `https://russellpatterson.com/sitemap.xml` before
the switch and confirm every URL in it resolves in the new build, either as a
page or a redirect. Any URL deliberately dropped must be listed and shown to
Russell.

## Content model

One `posts` collection with a schema: `title` (required), `date` (required),
`categories` (list, default empty), `draft` (default false), `url`
(optional), `author` (optional). Drafts are left out of production builds.
The three pages are a `pages` collection or plain Markdown pages, builder's
choice. Page text carries over unchanged.

## Build and deploy

- Replace the Hugo and Dart Sass steps in the workflow with Node setup,
  `npm ci`, type and content checks (`astro check`), and the Astro build.
  Upload `dist/` to Pages. Keep the existing behaviour: deploy on push to
  `main`, build-only on pull requests, manual trigger available.
- Site URL is `https://russellpatterson.com`.
- Dependabot: drop the submodule entry, add npm.
- Remove `hugo.toml`, `archetypes/`, `themes/`, `.gitmodules`, and the
  Hugo entries in `.gitignore`. Add `node_modules/`, `dist/`, `.astro/`.
- Use the current stable Astro release and a current Node LTS; check the
  docs for both instead of assuming versions.

## Where the work stops

A push to `main` deploys to the live domain and there is no preview
environment. So the work happens on a branch and stops there, with a local
preview Russell can open (`npm run dev` or `npm run preview`) and the URL
check report. Nothing is committed, pushed, opened as a pull request or
merged unless Russell asks for it. (Builder's call, flagged to Russell.)

## Left to the builder

Exact colours, type, spacing and the preview budget; the repo's internal
file layout; how the URL check is scripted; whether pages are a collection.

## Done when

- `npm run build` and `astro check` pass locally and in CI.
- The sitemap URL check passes with no unexplained gaps.
- Home, a code-heavy post, a two-sentence post, a category page, and the
  three pages look right at desktop and phone widths, in light and dark.
- The Alarm download links return the installer.
