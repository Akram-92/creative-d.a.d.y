// The site's program on Cloudflare: Astro answers visitors, and the queue sends the forms' emails.
import { handle } from '@astrojs/cloudflare/handler';
import { deliver } from './lib/queue';

export default { fetch: handle, queue: deliver };
