# LogLens AI — v1.0.0 website release QA

**Prepared 28 December 2026.** Scope: the supplied website and its review functions, not a new end-to-end engine certification. No production deployment, issue publication, or repository push performed.

## Validation results

| Check | Result |
| --- | --- |
| Static generator | 448 physical HTML routes; 441 sitemap entries; 7 noindex routes |
| HTTP preview | 448/448 routed pages returned HTTP 200; nonexistent route returned 404 |
| Static validation | All route titles, canonical URLs, unique descriptions, internal links, local assets, 58 posters and tutorial files, JavaScript and component syntax passed |
| Interactive browser | 9 representative direct routes passed; clean navigation, canonical updates, pricing period switch, WebGL canvas, 20 benchmark bars, mobile layout and six visible video thumbnails verified |
| Review regression suite | 12 tests with mock email and GitHub integrations |
| Dependencies | npm ci completed, Nodemailer 11.4.1 pinned, local JSON transport checked; npm audit --omit=dev reported 0 known vulnerabilities at test time |

Re-run: `npm ci && npm run build:seo && npm run test:site && npm run test:reviews`. The local static preview is `python3 scripts/preview.py`. See DEPLOY.md for deployment and live acceptance checks.

## Evidence boundaries

* Benchmarks: Core figures are measured prior enterprise-test evidence (49 public files, 32,209 lines; fast F1 .951, turbo .949; BGL-2k F1 .650; 250,000-record ingestion exercise), not measurements made by the website. The Go engine chart reports the earlier public M0 template-grouping scoreboard; its metric differs from detection F1. A current matched Core-vs-Apex throughput and accuracy run is not available. No speedup is asserted. Published dates, corpus, scope, targets and methodology limits are shown on the benchmark page.
* All 58 supplied tutorial MP4s have actual video-frame images. The original promotional files `assets/videos/overview.mp4` and `assets/videos/walkthrough.mp4` were absent. Their original imagery and transcripts remain; restore the MP4s and rebuild for playback.
* Website review flow shares GitHub review issues with the repository. Users without GitHub verify by email, preview, then explicitly publish. Moderator adds the published label for both listings. No real published reviews were found. Mock tests do not prove SMTP delivery, live GitHub App credentials or actual Vercel workflow execution. Instance-local throttling and concurrent duplicate checks require shared state for stronger abuse resistance.
* Core 1.0.0 is labeled release candidate until publication; latest published release at inspection was 0.13.1. The current repository licence is source-available (PolyForm Shield); previous MIT releases retain MIT rights.
* Apex entitlements, priorities, tier capacities and prices are proposals, not claims that all features ship today. The roadmap differentiates built, partial, planned, and historical benchmark evidence.
* SEO-ready HTML does not guarantee Google indexing or ranking. Use the live domain and Search Console after deployment.
* Browser checks used a local HTTP clean-URL simulation, no real Vercel deployment. Actual configured production integrations and live checks remain release acceptance gates.
