import { siteYearMonth } from './dates';

/** Public path of a post, always with a leading and trailing slash. */
export function permalinkFor(id: string, date: Date, url?: string): string {
  if (url) return `/${url.replace(/^\/+|\/+$/g, '')}/`;
  const { year, month } = siteYearMonth(date);
  const slug = id.replace(/^\d{4}-\d{2}-\d{2}-/, '');
  return `/${year}/${month}/${slug}/`;
}

// Addresses the site itself uses; a post placed here would be silently lost.
const RESERVED_PATHS = new Set(['/', '/index.xml/', '/sitemap.xml/', '/404/']);
const RESERVED_PREFIXES = ['/categories/', '/posts/', '/page/'];

/**
 * Fails the build when two entries would be written to the same path, or
 * when one sits on an address the site reserves for its own pages.
 */
export function assertUniquePermalinks(entries: { id: string; path: string }[]): void {
  const seen = new Map<string, string>();
  for (const { id, path } of entries) {
    if (RESERVED_PATHS.has(path) || RESERVED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
      throw new Error(`"${id}" uses the reserved address ${path}`);
    }
    const other = seen.get(path);
    if (other !== undefined) {
      throw new Error(`"${other}" and "${id}" both resolve to ${path}`);
    }
    seen.set(path, id);
  }
}
