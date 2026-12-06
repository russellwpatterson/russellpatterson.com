import type { Post } from './posts';

/**
 * URL slug for a category name. Matches the addresses the site has always
 * used: lower case, punctuation dropped ("C#" is "c"), spaces to hyphens.
 */
export function categorySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-');
}

export function categoryPath(name: string): string {
  return `/categories/${categorySlug(name)}/`;
}

/** Posts by category name, keeping the order of `posts` within each. */
export function groupByCategory(posts: Post[]): Map<string, Post[]> {
  const groups = new Map<string, Post[]>();
  for (const post of posts) {
    for (const name of post.data.categories) {
      const group = groups.get(name);
      if (group) group.push(post);
      else groups.set(name, [post]);
    }
  }
  return groups;
}
