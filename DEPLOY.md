# LogLens AI website — deploy notes

## Structure
- `LogLens AI.dc.html` — site shell: persistent 3D canvas, nav, footer, router, themes, TV mode, GA4, Organization/Person/SoftwareApplication JSON-LD.
- `page-*.dc.html` — one Design Component per route (home, apex, how, open-source, compare, compare-vendor, pricing, academy, lesson, docs, about, founder, reviews, audit, errors).
- `world.js` — the single three.js world: log stream (GPU, 24k filaments FULL / 8k REDUCED), lens, boundary, incidents, vendor flow, log store, memory rings, integration ports, graphs (dependency + founder stack). Camera stations in `STATIONS`. Tiers: full / reduced / static (one still frame) / none (CSS fallback). `?tier=` overrides.
- `lessons.js` — Academy catalogue and full lesson bodies.
- `api/review.js`, `api/audit.js`, `api/_mail.js` — Vercel functions relaying via Brevo SMTP (STARTTLS 587). Honeypot, minimum fill time, per-IP rate limit.
- `vercel.json` — clean URLs; every route rewrites to the shell, which reads the pathname.

## Environment variables (Vercel → Settings → Environment Variables)
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=<brevo login>
SMTP_PASS=<brevo SMTP key>
MAIL_FROM="LogLens AI <no-reply@loglensai.com>"
MAIL_TO=paras@loglensai.com

## Before launch — required
1. Pre-render: every route must ship its full text in static HTML (no-JS readable, per brief §5.5). Run a headless prerender over sitemap.xml (e.g. Playwright → write /<route>/index.html) and change the catch-all rewrite to only the routes not prerendered.
2. Per-route <title>, meta description, canonical and OG image in the prerendered HTML (OG images: capture each camera station at 1200×630).
3. Replace bracketed placeholders: 299-alert dataset source, measured reduction, Apex price, star count, lensd + benchmark repo URLs, founder employment history, supported-source list, docs flags.
4. Reviews: add Review / AggregateRating schema ONLY for approved, published reviews.
5. Confirm Apex feature statuses (memory, evidence layer, investigation marked IN TESTING).
