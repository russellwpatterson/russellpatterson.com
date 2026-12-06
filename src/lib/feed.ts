import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { parse } from 'node-html-parser';
import { makeExcerpt } from './excerpt';
import { getPosts, postPath } from './posts';
import { SITE } from './site';

/** The RSS feed of every post. Served at more than one address. */
export async function buildFeed(context: APIContext): Promise<Response> {
  const posts = await getPosts();
  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      link: postPath(post),
      description: parse(makeExcerpt(post.rendered?.html ?? '').html).text.replace(/\s+/g, ' ').trim(),
    })),
  });
}
