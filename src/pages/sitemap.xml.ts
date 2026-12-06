import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { categoryPath, groupByCategory } from '../lib/categories';
import { listPath, pageCount } from '../lib/pages';
import { getPosts, postPath } from '../lib/posts';
import { SITE } from '../lib/site';

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts();
  const pages = await getCollection('pages');
  const listPages = Array.from({ length: pageCount(posts.length) }, (_, index) => listPath(index + 1));
  const paths = [
    ...listPages,
    ...pages.map((entry) => `/${entry.id}/`),
    '/categories/',
    ...[...groupByCategory(posts).keys()].map(categoryPath),
    ...posts.map(postPath),
  ];
  const urls = paths.map((path) => `  <url><loc>${escapeXml(new URL(path, site ?? SITE.url).href)}</loc></url>`);
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
