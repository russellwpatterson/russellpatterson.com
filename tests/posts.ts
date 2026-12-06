// Reads post front matter straight from the Markdown files, so tests can
// work out what the site should contain without hardcoding today's posts.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { permalinkFor } from '../src/lib/permalink';

const POSTS_DIR = 'src/content/posts';

export interface PostInfo {
  id: string;
  title: string;
  date: Date;
  draft: boolean;
  categories: string[];
  path: string;
}

export function allPosts(): PostInfo[] {
  return readdirSync(POSTS_DIR)
    .filter((name) => name.endsWith('.md'))
    .map((name) => {
      const source = readFileSync(join(POSTS_DIR, name), 'utf8');
      const data = parse(source.slice(4, source.indexOf('\n---\n', 4))) as Record<string, unknown>;
      const id = name.replace(/\.md$/, '');
      const date = new Date(String(data.date).replace(' ', 'T'));
      return {
        id,
        title: String(data.title),
        date,
        draft: data.draft === true,
        categories: (data.categories as string[] | undefined) ?? [],
        path: permalinkFor(id, date, data.url as string | undefined),
      };
    });
}

/** What the built site shows: no drafts, newest first. */
export function publishedPosts(): PostInfo[] {
  return allPosts()
    .filter((post) => !post.draft)
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

export function postsByCategory(): Map<string, PostInfo[]> {
  const groups = new Map<string, PostInfo[]>();
  for (const post of publishedPosts()) {
    for (const name of post.categories) groups.set(name, [...(groups.get(name) ?? []), post]);
  }
  return groups;
}
