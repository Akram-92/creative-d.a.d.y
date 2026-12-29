import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://www.thecreativedady.com',
  build: { inlineStylesheets: 'always' },
  // Every page is still a ready-made file; only pages/api/contact.ts runs on the server. Worker settings: cloudflare.config.ts.
  // The site never resizes images on the server, so that tool stays off.
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: false, // no visitor sessions, so no Cloudflare storage is needed
  security: { checkOrigin: false }, // pages/api/contact.ts does its own check
});
