# TRNDK development guide

## Project layout

- The redesign is a static site built with Vite 5, Tailwind CSS 3.4, PostCSS with Autoprefixer, HTML, and vanilla JavaScript modules. Keep this stack unless the user approves a migration.
- The Vite HTML entry is `src/dev/index.html`. `src/js/main.js` initializes the homepage and calls `src/js/portfolio-gallery.js` to mount the gallery. Page behavior lives in `src/js/modules/` and content datasets in `src/js/data/`.
- `src/css/tailwind.css` loads Tailwind's layers. `src/css/main.css` contains shared styles, section effects, animations, and reduced-motion rules. Tailwind scans the redesign HTML and JS templates.
- Root HTML pages (including `index.html` and `portfolio.html`), root `js/`, and shared root `images/` belong to the original site. Preserve legacy files unless explicitly instructed otherwise. The redesign also uses images from root `images/`.
- Approved client and project assets are staged in `src/dev/assets/`. Original ZIPs live in the Git-ignored `assets-inbox/`. `scratch_extracted/` contains tracked copies of source assets. Preserve the originals.

## Development and release

- Run `npm run dev` from the repository root. Run `npm run build` after implementation and use `npm run preview` to check the production output. Use focused checks of changed paths, both languages, and responsive behavior where relevant.
- Vite uses `src/dev` as its root, `./` as its base, and root `dist/` as its output. The build clears that directory. The `serve-and-copy-images` plugin serves root `images/` in development and copies it to `dist/images/`. The build emits approved client SVGs individually and copies the inventory's project PDFs, WebP covers, and PDF.js runtime resources.
- The deployment target is the contents of a fresh `dist/` in Hostinger's `public_html`. Verify that each requested page and its local runtime assets resolve in the build. Account for any required Apache rules explicitly because the root `.htaccess` is outside the build. Keep ZIPs, scratch assets, and source files outside the release.
- Work in one approved increment at a time. Inspect and reuse existing code, preserve normal entry points and existing behavior, and keep unrelated changes out of the diff. Avoid unnecessary dependencies and report blockers with the checks performed.
- Commits, pushes, history rewrites, and Hostinger deployments require explicit user approval. Never force push. Keep `assets-inbox/` ignored. The onboarding branch still contains a 138,582,538-byte archive in commit `54e88ed`, despite its removal from the tracked files in `9571cf2`. Resolve that publication blocker separately with approval.

## Design, content, and navigation

- Keep the premium dark agency identity, black and neon-red background direction, responsive spacing, and subtle motion. The current site uses Cairo for Arabic and Inter for English.
- Arabic is the default. `language.js` sets document `lang` and `dir`, persists the locale in `trndk_lang`, and emits `trndk:languageChanged`. Add both translations to the dictionary or the existing bilingual datasets. Put `data-i18n` on text-only elements and use `data-i18n-aria` for localized ARIA labels.
- Preserve all 38 service entries in `services-data.js`, including names, descriptions, translations, and existing store URLs. Counts are 10 Creative Design, 4 Website & Store Design, 3 Video Production, 9 Rapid Growth, and 12 Business Solutions.
- The requested navigation order is Home, Our Clients, Services, About Us, Portfolio, Contact Us. Coordinate the desktop links, mobile drawer, and `navigation.js` section tracking when changing anchors. The approved client section title is `عملاؤنا` / `Our Clients`.
- Publish approved assets and supplied copy. Do not infer client names, project descriptions, testimonials, statistics, business claims, or associations between results screenshots and projects.

## Client and portfolio assets

- The 16 approved client logo IDs have PNG and SVG variants in `src/dev/assets/clients/`. `trusted-clients.js` reads `clientLogosInventory` and renders the approved SVGs. Use confirmed names when providing descriptive alt text.
- The existing featured work uses cards from `portfolio-data.js`. The homepage's pre-contact gallery uses the six project records from `portfolio-assets-data.js`. Portfolio links target its `#portfolio-gallery` anchor.
- The six approved project PDFs are Bateel Arabia, JOPAL Professional Product Catalogue, Mistika Visual Identity, Spartq Store, Third Energy Salla, and 3E Professional Catalog 2026. Keep the two standalone cover PDFs out of the project list.
- Verify filenames and asset hashes against the approved archive when updating the inventory. The JOPAL and 3E WebPs come from their standalone covers. The other four come from page one of their respective projects. The eight Mistika images and five results screenshots each have byte-identical filename aliases.
- Use optimized WebP or AVIF for suitable raster covers and lazy-load below-the-fold images. The gallery imports PDF.js and requests the selected PDF on demand. Test mobile page navigation, zoom, and returning to the gallery in RTL and LTR when changing the viewer.
