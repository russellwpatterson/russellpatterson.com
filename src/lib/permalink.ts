/** Public path of a post, always with a leading and trailing slash. */
export function permalinkFor(id: string, date: Date, url?: string): string {
  if (url) return `/${url.replace(/^\/+|\/+$/g, '')}/`;
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const slug = id.replace(/^\d{4}-\d{2}-\d{2}-/, '');
  return `/${year}/${month}/${slug}/`;
}

/** Fails the build when two posts would be written to the same path. */
export function assertUniquePermalinks(entries: { id: string; path: string }[]): void {
  const seen = new Map<string, string>();
  for (const { id, path } of entries) {
    const other = seen.get(path);
    if (other !== undefined) {
      throw new Error(`Posts "${other}" and "${id}" both resolve to ${path}`);
    }
    seen.set(path, id);
  }
}
