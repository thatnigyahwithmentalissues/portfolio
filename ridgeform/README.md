# Ridgeform: sample gym website

A one-page, mobile-first website for a fictional strength gym. It is built with Astro (static output), plain CSS with custom properties and about 3 KB of vanilla JavaScript. It has no backend: the enquiry form opens WhatsApp with the visitor's details filled in.

## Run it

You need Node.js 22.23 or newer, which is what Astro 7 requires (built and tested with v24). Run these from this `ridgeform` folder.

Live sample: https://thatnigyahwithmentalissues.github.io/portfolio/ridgeform/

```powershell
npm install
npm run dev
```

Open http://localhost:4321. To check the production version:

```powershell
npm run build
npm run preview
```

The finished site goes into `dist/`, which is plain HTML, CSS, JS and images.

## Rebrand it for a new gym

You only need to touch three places:

1. **`src/data/site.js`** holds all the content: name, tagline, phone, WhatsApp number (digits only, with country code, such as `919812345678`), email, address, Google Maps link, landmark directions, opening hours (used for the live "Open now" status in India time), batches, training types, day-one steps, coaches, plans and prices, FAQs and form options.
2. **`src/styles/tokens.css`** holds the colours, fonts, corner radii, shadows, spacing and motion timings.
3. **`src/assets/images/`** holds the photos. Replace the files and keep the same names, or change the `import` lines at the top of `site.js`. Use JPGs at least 2000 px on the long side (1100 px for coach portraits). Astro creates resized WebP versions at build time.
   - `og.jpg` (1200 × 630) is the preview image WhatsApp shows when someone shares the link. Make a new one with the gym's name on it.

Also update:
- `public/favicon.svg`: the tab icon. Its colours are written inside the file.
- The live URL: set the `SITE_URL` environment variable on your host (or edit the fallback in `astro.config.mjs`) so the WhatsApp/Open Graph preview image link is absolute. Set `BASE_PATH` only if the site lives in a sub-folder.
- `sampleNotice` in `site.js`: delete the "Sample website" line for a real client.
- `noindex`: remove `<meta name="robots" content="noindex, nofollow">` from `src/layouts/Layout.astro` when the site should appear on Google.
- The drawn map in the Visit section is a simple schematic. Edit `mapLandmarkLabel` and `mapRoadLabel` in `site.js`, and adjust the paths in `src/components/Visit.astro` if the route is different.

To change fonts, put the new `.woff2` files in `public/fonts/`, update `src/styles/fonts.css` and the two `<link rel="preload">` tags in `Layout.astro`, then set `--font-heading` and `--font-body` in `tokens.css`.

## Project layout

```
src/
  data/site.js          all business content
  styles/tokens.css     design tokens
  styles/global.css     base styles, buttons, motion
  styles/fonts.css      self-hosted font faces
  components/           one file per section
  lib/hours.js          opening-hours logic (India time)
  scripts/main.js       menu, live hours, reveal on scroll, WhatsApp form
  assets/images/        photos (optimised at build time)
public/fonts/           Manrope and Figtree (OFL)
```

## Deploy it free

Any static host works. Two easy options:

**Netlify (drag and drop):** run `npm run build`, go to https://app.netlify.com/drop and drag the `dist` folder onto the page. You get a free `*.netlify.app` link, and you can connect a custom domain later.

**Cloudflare Pages or Vercel (from GitHub):** push the project to a GitHub repository, import it, and use these settings: build command `npm run build`, output folder `dist`. Every push redeploys automatically.

After deploying, set `SITE_URL` to the real URL and deploy again, so WhatsApp link previews show the image. In this portfolio repo, the GitHub Pages workflow sets `SITE_URL` and `BASE_PATH` for you.

## Notes

- Prices, phone number, address and coaches are placeholders. The plans section is labelled as example prices.
- The page respects `prefers-reduced-motion`, and all content stays visible if JavaScript does not run.
- Photo and font credits are in `CREDITS.md`.
