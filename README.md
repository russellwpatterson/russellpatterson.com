# russellpatterson.com

Personal site and blog, built with [Astro](https://astro.build) and deployed
to GitHub Pages as static files.

## Commands

| Command             | What it does                                             |
| ------------------- | -------------------------------------------------------- |
| `npm install`       | Install dependencies (Node 26 or newer)                  |
| `npm run dev`       | Local site with live reload                              |
| `npm run build`     | Build the site into `dist/`                              |
| `npm run preview`   | Serve the built `dist/`                                  |
| `npm run check:all` | Type check, build, run tests, then check every old URL   |

`check:all` is what CI runs. A push to `main` deploys; pull requests only build.

## Writing a post

Add a Markdown file to `src/content/posts/` named `YYYY-MM-DD-some-title.md`:

```markdown
---
title: Some Title
date: 2027-03-09 12:00:00+00:00
categories:
  - Technical
---

Post text.
```

- `title` and `date` are required; the build fails without them.
- `categories` is optional.
- `draft: true` keeps a post out of the published site (it still shows in `npm run dev`).
- `url` is optional. Without it the post is published at `/YYYY/MM/some-title/`.
  Older posts set it to keep the addresses they have always had.
- Code blocks must be fenced and name a language (use `text` for plain output).
- Images go in `public/media/` and are referenced as `/media/name.png`.

The blog list shows the opening of each post, cut at build time by
`src/lib/excerpt.ts`. Short posts are shown whole.

## Pages

About, Things I Work On and Contact are Markdown files in `src/content/pages/`.
Navigation, tagline and footer text are in `src/lib/site.ts`.

## Old addresses

`tests/fixtures/live-urls.txt` lists every address the site served before it
moved to Astro. `npm run check:urls` fails if one stops working, and also if
any internal link or image in the built site points at nothing. Addresses
given up on purpose are listed in `tests/fixtures/dropped-urls.txt`.
