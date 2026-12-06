import type { APIRoute } from 'astro';
import { buildFeed } from '../../lib/feed';

// The old Blog page advertised the feed here, so subscribers may still use it.
export const GET: APIRoute = (context) => buildFeed(context);
