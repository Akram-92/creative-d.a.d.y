import { defineConfig, passthroughImageService } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: 'https://www.thecreativedady.com',
  build: { inlineStylesheets: 'always' },
  // Every page is still a ready-made file; only pages/api/contact.ts runs on the server.
  adapter: node({ mode: 'standalone' }),
  image: { service: passthroughImageService() }, // the site never resizes images on the server, so that tool stays off
  security: { checkOrigin: false }, // pages/api/contact.ts does its own check
});
