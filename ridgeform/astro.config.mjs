import { defineConfig } from 'astro/config';

/*
  Site URL and base path.
  - SITE_URL: the domain, e.g. https://ridgeform.netlify.app (default below).
  - BASE_PATH: the folder the site lives in, e.g. /portfolio/ridgeform (default "/").
  The GitHub Pages workflow sets both, so the portfolio build needs no edits.
  For a client site at its own domain, set SITE_URL and leave BASE_PATH out.
*/
const site = process.env.SITE_URL || 'https://ridgeform.example.com';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  build: { inlineStylesheets: 'always' },
  image: { responsiveStyles: false },
  devToolbar: { enabled: false },
});
