# Little Lemon Chicago

A responsive restaurant landing page and table-booking form built with React, TypeScript, and Vite.

## Requirements

- Node.js 22
- npm

## Run locally

```bash
npm ci
npm run dev
```

Vite prints the local development URL in the terminal.

## Checks and production build

```bash
npm test       # Run booking validation and submission tests
npm run lint   # Run Oxlint
npm run build  # Type-check and create the production build in dist/
npm run preview
```

The booking form validates its fields and stores bookings in the browser's
local storage. It is a front-end demonstration and does not submit bookings to
a restaurant backend.

## Assets

The restaurant photography and rating icon used by the page are in
`src/assets/images/`. The Open Graph preview image and favicon are in `public/`.
The Figma design source and its preview remain under `src/assets/`.

## GitHub Pages deployment

The `Deploy to GitHub Pages` workflow in
`.github/workflows/deploy.yml` runs tests and builds the site on pushes to
`main`. Vite sets the repository subpath for the build in GitHub Actions.

1. In the repository, open **Settings → Pages** and set **Source** to
   **GitHub Actions**.
2. Push to `main`, or run the workflow manually from the **Actions** tab.
3. Wait for the workflow's build and deploy jobs to succeed. The site is
   published at <https://mayankkumar10.github.io/little-lemon-coursera/>.

If the site shows a 404, confirm the Pages source is **GitHub Actions**, then
check the latest workflow run in **Actions**. A failed build or deploy must be
fixed before Pages can publish the site; after changing Pages settings, rerun
the workflow or push another commit.
