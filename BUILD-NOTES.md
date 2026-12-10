# LogLens AI website — indexing build

This is the deployable build. Every animation, 3D scene, style and page from the
original export is preserved byte-for-byte; what changed is how the site is
served and what the `<head>` of each page says.

## What was broken, and what was done

**1. Every URL canonicalised to the homepage.**
All 114 routes shipped `<link rel="canonical" href="https://loglensai.com/">`.
Google obeys canonical, so it would have indexed the homepage and discarded the
other 113 as duplicates. Every route now has its own canonical, title,
description, Open Graph tags and JSON-LD.

**2. The site was a single-page app with no static HTML per route.**
`vercel.json` rewrote every path to one shell file. Each route is now
prerendered to `/<route>/index.html` with a `<noscript>` copy of the page text,
so crawlers that do not execute JavaScript still read the content. The shell
remains as a fallback for unmatched paths.

**3. Deep links were dead.**
The shell loaded `./support.js`, so `/docs/cli/analyze` requested
`/docs/cli/support.js` and the app never booted — anyone arriving from search or
a shared link got a blank page. Fonts, logo and the founder portrait were
relative too. All asset paths are now root-absolute.

**4. Page components never loaded on nested routes.**
The runtime resolved components against the current directory
(`COMPONENT_DIR = "."`), so `/compare/datadog` fetched
`/compare/page-compare-vendor.dc.html`. `COMPONENT_DIR` is now `""`.

**5. React, React-DOM, Babel and Three.js were loaded from unpkg.com.**
Nothing rendered until a third-party CDN responded, which sits badly with a
product that sells offline operation. All four are vendored into `/vendor/` and
hash-match their published SRI exactly. Google Fonts links were removed; the
fonts were already self-hosted.

**6. Titles were overwritten on hydration.**
`/seo-map.js` holds the metadata for all 114 routes and `setTitle()` now keeps
title, canonical, `og:url` and description correct during client-side
navigation too.

**7. Brand disambiguation.**
Every title contains the full string "LogLens AI", never the bare word
"LogLens". A `WebSite` entity declares the canonical name with
`alternateName: ["LogLensAI", "LogLens", "loglensai"]` alongside the existing
`Organization` and `Person` entities.

## Required before launch

1. **Vercel environment variables** — the review and audit forms will not send
   without these:
   ```
   SMTP_HOST=smtp-relay.brevo.com
   SMTP_PORT=587
   SMTP_USER=<brevo login>
   SMTP_PASS=<brevo SMTP key>
   MAIL_FROM="LogLens AI <no-reply@loglensai.com>"
   MAIL_TO=paras@loglensai.com
   ```
   Then submit one review and one audit to confirm delivery.

2. **Google Search Console** — add the property, submit `/sitemap.xml`, and use
   "Request indexing" on the homepage, `/apex`, `/open-source` and `/docs`.

3. **Fill the placeholders** on `/about/paras-rajput`: two `[years]` /
   `[Role, organisation and scope — to be supplied]` rows.

4. **Reciprocal links**, which is what actually resolves the "loglens" ambiguity.
   Each of these must link back to `https://loglensai.com`:
   - GitHub organisation profile and the LogLens-AI repository
   - PyPI project page (`loglensai`)
   - Docker Hub repository
   - LinkedIn company page — create one if it does not exist, then add its URL
     to the `Organization.sameAs` array in the JSON-LD
   - Your personal LinkedIn and GitHub profiles

## Known issue, not introduced here

On the homepage hero, the 3D scene labels ("02 · THE LENS", "03 · INCIDENTS")
overlap the subheading paragraph at 1440px wide. Pre-existing in the export.

## Rebuilding

```
node tools/serve.js extracted 8787 &
node tools/prerender.cjs extracted out routes.txt
node tools/finalize.cjs extracted out routes.txt
node tools/patch-seo.cjs out extracted
node tools/patch-brand.cjs out extracted
```
