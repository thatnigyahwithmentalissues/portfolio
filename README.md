# Portfolio: website samples

Sample websites for local businesses. Each sample lives in its own folder and is published together on GitHub Pages.

**Live portfolio:** https://thatnigyahwithmentalissues.github.io/portfolio/

| Sample | Live | Code |
| --- | --- | --- |
| Ridgeform (gym) | [View site](https://thatnigyahwithmentalissues.github.io/portfolio/ridgeform/) | [`ridgeform/`](ridgeform/) |
| VELORA (salon with booking) | [View site](https://thatnigyahwithmentalissues.github.io/portfolio/velora/) | [`velora/`](velora/) |

## How it is published

Every push to `main` runs `.github/workflows/deploy.yml`, which builds each sample and publishes:

- `index.html` (this repo's root) as the portfolio landing page
- each sample under its own folder, for example `/portfolio/ridgeform/`

## Adding a new sample

1. Create a new folder next to `ridgeform/` with its own project.
2. Copy the "Build Ridgeform" step in the workflow for the new folder, and copy its `dist` output into `_site/<folder>/`.
3. Add a card for it in `index.html` and a row in the table above.
