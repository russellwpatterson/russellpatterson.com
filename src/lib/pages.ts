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
