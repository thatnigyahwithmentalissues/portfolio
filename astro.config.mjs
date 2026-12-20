import { defineConfig } from 'astro/config';

/*
  Site URL and base path.
  On GitHub Actions, GITHUB_REPOSITORY ("owner/repo") is set automatically, so the build
  works for GitHub Pages at https://owner.github.io/repo/ with no edits.
  For any other host, set SITE_URL (for example https://ridgeform.netlify.app) or edit the fallback below.
*/
const repo = process.env.GITHUB_REPOSITORY;
const [owner, name] = repo ? repo.split('/') : [];
const isUserSite = owner && name && name.toLowerCase() === `${owner.toLowerCase()}.github.io`;

const site = process.env.SITE_URL || (owner ? `https://${owner}.github.io` : 'https://ridgeform.example.com');
const base = !process.env.SITE_URL && owner && !isUserSite ? `/${name}` : '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  build: { inlineStylesheets: 'always' },
  image: { responsiveStyles: false },
  devToolbar: { enabled: false },
});
