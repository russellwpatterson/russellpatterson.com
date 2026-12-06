import { SITE } from './site';

/** Address of a blog list page. Page 1 is the homepage. */
export function listPath(page: number): string {
  return page === 1 ? '/' : `/page/${page}/`;
}

export function pageCount(itemCount: number, pageSize: number = SITE.pageSize): number {
  return Math.max(1, Math.ceil(itemCount / pageSize));
}

/** The items on a 1-based page. */
export function pageSlice<T>(items: T[], page: number, pageSize: number = SITE.pageSize): T[] {
  return items.slice((page - 1) * pageSize, page * pageSize);
}

/** Page size of the old Hugo site, whose paged addresses still redirect. */
export const LEGACY_PAGE_SIZE = 20;

/** Page numbers the old site served for a list: 1..N. It kept /page/1/ too. */
export function legacyPageNumbers(itemCount: number): number[] {
  const total = pageCount(itemCount, LEGACY_PAGE_SIZE);
  return Array.from({ length: total }, (_, index) => index + 1);
}

/** The new list page that starts with the same post as an old one. */
export function listPageForLegacy(legacyPage: number): number {
  return Math.floor(((legacyPage - 1) * LEGACY_PAGE_SIZE) / SITE.pageSize) + 1;
}
