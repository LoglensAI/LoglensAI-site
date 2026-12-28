# LogLens AI website — v1.0.0 release preparation

This is the existing LogLens AI 3D website, with generated, direct-route static HTML and the original interactive experience. It is a complete project root for a Vercel **Other** (no framework) deployment. Do not place this folder inside another public folder. The `api/` directory must remain at the project root for Vercel Functions.

## Deploy

1. Unzip into a new directory and back up your previous site. Apply the Supabase migration and environment setup in REVIEW_SETUP.md before deploying. Copy any missing film assets as described below.
2. Use Node.js 22 or 24. Install and run the release gates:
   ```bash
   npm ci
   npm run build:seo
   npm run test:site
   npm run test:reviews
   npm run test:review-db
   npm run test:review-pagination
   npm run test:review-recovery
   npm audit --omit=dev --audit-level=moderate
   ```
   The HTML is already generated in the ZIP. The SEO rebuild regenerates it from the shared content files and detects restored film files. The offline validation script uses Python 3 and its standard library.
3. In Vercel, select **Other** as the framework, the extracted project's root as root directory, and leave build/output overrides unset. No compilation is needed; Vercel serves the root HTML and builds the root `api/` functions. Keep existing domain and environment settings. For a preview from your terminal:
   ```bash
   npx vercel
   ```
   Test the preview, then deploy production:
   ```bash
   npx vercel --prod
   ```
4. Verify that `/`, `/core`, `/apex`, `/benchmarks`, `/pricing`, `/docs/cli/analyze`, `/learn/install-and-demo`, `/reviews`, and `/sitemap.xml` return 200; a made-up route must return 404. Verify a tutorial image and playback, the reviews API on an isolated test database without relying on outbound email. Do not publish a fake endorsement.
5. Publish the LogLens 1.0.0 package, container and GitHub release before presenting it as published. At the time of this website work GitHub reported v0.13.1 as the latest published release. The website uses 1.0.0 release-candidate documentation, including recorded output from the supplied site. The interactive release page automatically checks latest GitHub and PyPI publication. Once published, update any remaining static release-candidate wording and regenerate. Review legal terms and commercial promises before changing them into active offers.

## Video assets

All 58 tutorial MP4s were present and have a matching JPEG poster made from a representative frame. The input ZIP did not contain these two optional promotional videos:

- `assets/videos/overview.mp4`
- `assets/videos/walkthrough.mp4`

Their original poster and captions remain. The shelf displays the poster plus transcript link rather than pointing at a missing file. Restore the original, authorized MP4s to those exact paths and run `npm run build:seo`; the shelf will automatically enable playback. All 58 tutorial recordings remain available now.

## Search Console and SEO

- 449 generated routes, including 441 unique sitemap URLs; 8 private confirmation/admin/plan request routes excluded from the sitemap and marked noindex.
- HTML is directly crawlable without executing JavaScript. The original DC/React scene loads progressively and replaces the static content when ready. React dependencies are served locally with the same integrity hashes as their original CDN references.
- Each indexable route has a title, unique description, canonical, actual OG image, Twitter metadata, and structured page/article/breadcrumb data. No invented Review or AggregateRating markup.
- `vercel.json` uses clean URLs and explicit legacy redirects; the old catch-all homepage rewrite is removed. Source components and generated fragments carry noindex. Unknown URLs are real 404s.
- Use the canonical production domain `https://loglensai.com`. Preview deployment URLs intentionally canonicalize to production; do not use them for Search Console indexing.
- In Google Search Console, verify the Domain property via DNS, submit `https://loglensai.com/sitemap.xml`, and Inspect URL / Request indexing for Home, Core, Apex, Benchmarks, Pricing, Docs and Reviews after production deploy. Inspect the rendered page and check indexing/canonical statuses. Search engines decide the crawl and ranking schedule; instant indexing cannot be guaranteed.

## Review platform installation and configuration

Follow **REVIEW_SETUP.md** for the required Supabase `003_reviews_repair.sql` migration, environment variables, administrator login, signed GitHub webhook, test workflow and companion repository policy patch. These replace the previous GitHub-first review service. New valid website submissions appear automatically without email confirmation; previous private/native GitHub reviews can be approved separately. Only published reviews are listed, and no total count or aggregate rating is shown. The raw reviewer email is not retained in the Supabase review tables.

## Content ownership and maintenance

- `LogLens AI.dc.html`, `page-*.dc.html`, `world.js`: existing interactive site and themed 3D background.
- `release-content.json`, `page-apex.dc.html`, `page-pricing.dc.html`: deduplicated proposed Apex roadmap and tiers. Current figures are indicative, not active offers. The current licence is source-available; prior MIT releases retain MIT rights.
- `page-benchmarks.dc.html`, `benchmark-content.html`, `docs-data.js`: measured Core evidence and historical Go M0 benchmark, targets clearly separate. Do not claim a current speedup until a like-for-like end-to-end run exists. Keep the static benchmark fragment synchronized with its interactive counterpart; rebuild after revisions.
- `docs-cli.js`, `docs-data.js`, `docs-demos.js`, `learn-data.js`, `errors-data.js`, `lessons.js`, `legal-data.js`: data modules used by both static and interactive pages. Re-record command outputs after CLI changes; legal statements require owner and legal review.
- `scripts/build-seo.mjs`: deterministic static generation. `scripts/validate-site.py`: route, metadata, links, assets, hashes and JavaScript syntax validation. `scripts/test-reviews.cjs` and `scripts/test-review-db.cjs`: review integration regression tests. `seo-enhance.js`: progressive interactive enhancement and clean-route metadata.
- `api/`: serverless handlers; `server/`: private shared backend modules; `supabase/`: migration; credentials remain in the deployment environment.

### Optional browser regression checks
Install Playwright in a development environment (`python -m pip install playwright`, then `python -m playwright install chromium`). Run `python scripts/preview.py` in one terminal, then `python scripts/browser-smoke.py` in another. You can set `CHROMIUM_PATH` for an existing Chromium binary. The script checks every generated route, the 404, interactive navigation, charts, thumbnails, pricing and mobile layout. External browsing and review submissions are not needed.
