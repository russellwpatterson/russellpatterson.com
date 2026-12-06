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

/**
 * Fails the build when two category names would share a page ("C" and "C#"
 * both become "c"), or when a name leaves nothing to build an address from.
 */
export function assertUniqueCategorySlugs(names: Iterable<string>): void {
  const seen = new Map<string, string>();
  for (const name of names) {
    const slug = categorySlug(name);
    if (slug === '') throw new Error(`Category "${name}" has no letters or digits to make an address from`);
    const other = seen.get(slug);
    if (other !== undefined && other !== name) {
      throw new Error(`Categories "${other}" and "${name}" would share the address /categories/${slug}/`);
    }
    seen.set(slug, name);
  }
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
  assertUniqueCategorySlugs(groups.keys());
  return groups;
}
