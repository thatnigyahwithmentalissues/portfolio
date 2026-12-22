import { defineConfig } from 'astro/config';
// The GitHub Pages demo sets SITE_URL and BASE_PATH. A real client site on Cloudflare uses "/".
export default defineConfig({
  site: process.env.SITE_URL || 'https://velora.example.com',
  base: process.env.BASE_PATH || '/',
  output: 'static',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
