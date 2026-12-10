# Patch for the LogLens AI site

Changed files only. Copy these over your existing build, keeping the folder
structure, then delete the four files listed at the bottom.

136 files: 110 page files, 18 new images, and 8 root files.
Everything not in here — `vendor/`, `fonts/`, `api/`, `uploads/`, the
`*.dc.html` components, `vercel.json` — is unchanged.

## What changed

**1. Canonical host is now `https://www.loglensai.com`.**
All 110 canonical tags, `og:url`, the sitemap, robots.txt, `seo-map.js` and the
JSON-LD now point at the www host, matching your GA4 data stream.

**In Vercel: set `www.loglensai.com` as the primary domain** and let the apex
`loglensai.com` 301-redirect to it. Both answering without a redirect would
split the ranking signal for every page.

**2. Favicon and the logo in Google results.**
New: `favicon.ico` (16/32/48), `icon-16/32/48/96/192/512.png`,
`apple-touch-icon.png`, `logo-512.png` and `site.webmanifest`. The ring is
cropped tight to its own edges so it still reads at 16px rather than sitting in
a field of black.

The `Organization` schema now points `logo` at `/assets/logo-512.png` — a
512px square on the brand background, which is what Google uses for the
search-result logo. It needs to be crawlable, so don't block `/assets/` in
robots.txt.

Google refreshes favicons on its own schedule — expect days, not minutes, after
the site goes live.

**3. Real social preview cards.**
`og/` holds ten 1200×630 cards built with the ring and Hanken Grotesk: one per
section (home, apex, open-source, docs, pricing, founder, compare, academy,
reviews) plus a default. Every page now points at the right one. Previously all
of them pointed at a 256px logo, which renders as a small icon in a grey box on
LinkedIn and X.

**4. All 41 documentation gaps filled from the repositories.**
Real usage, arguments and flags for `analyze-multi`, `explain`, `explore`,
`train`, `bench`, `bench-suite`, `bench-fetch`, `bench-routineness`, `help`,
`lensd run`, `lensd replay`, and the six `ctoie` subcommands — plus the warm
daemon, the Python SDK classes, the Windows and Homebrew install commands, the
GitHub Action inputs, the Docker tags, and what `score` and `level` actually
mean. Taken from the source, not invented.

**Two corrections worth knowing about:**

- `loglens train` was documented as "build baselines for an environment". It is
  supervised: it learns from a log you have already labelled and writes a model
  file for `analyze --model`. Corrected.

- **Four Apex commands did not exist.** `lensd query`, `lensd init`,
  `lensd info` and `lensd backup` are not in lensd's command map — the real
  top-level set is mask, templates, rate, analyze, watch, replay, baseline,
  parsebench, rig, ctoie, run, verify, store, secrets and version. Those four
  pages have been removed rather than filled in. `lensd pipe` is kept but now
  says plainly that it is planned and not in the engine today.

## Files to delete

```
docs/apex/query/index.html
docs/apex/init/index.html
docs/apex/info/index.html
docs/apex/backup/index.html
```

Remove the empty folders too. They are already out of the sitemap.

## Still outstanding

- **Vercel environment variables** for the forms. Without them the review and
  audit endpoints return 502 in production:
  ```
  SMTP_HOST=smtp-relay.brevo.com
  SMTP_PORT=587
  SMTP_USER=<brevo login>
  SMTP_PASS=<brevo SMTP key>
  MAIL_FROM="LogLens AI <no-reply@loglensai.com>"
  MAIL_TO=paras@loglensai.com
  ```
- **The founder page** still has two `[Role, organisation and scope — to be
  supplied]` rows.
- **Search Console**: add the `www` property, submit `/sitemap.xml`.
- **Reciprocal links** from your GitHub org, PyPI page, Docker Hub and a
  LinkedIn company page back to `https://www.loglensai.com`. That loop is what
  actually separates LogLens AI from the other projects called "loglens";
  the schema on the site states the claim but cannot prove it alone.
