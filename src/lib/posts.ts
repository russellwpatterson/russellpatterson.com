import { getCollection, type CollectionEntry } from 'astro:content';
import { assertUniquePermalinks, permalinkFor } from './permalink';

export type Post = CollectionEntry<'posts'>;

export function postPath(post: Post): string {
  return permalinkFor(post.id, post.data.date, post.data.url);
}

/** Published posts, newest first. Drafts are visible only in dev. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  assertUniquePermalinks(posts.map((post) => ({ id: post.id, path: postPath(post) })));
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'America/New_York',
});

export function formatDate(date: Date): string {
  return dateFormat.format(date);
}
