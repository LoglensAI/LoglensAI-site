# LogLens AI review management — deployment checklist

This guide covers the Supabase-backed review platform and recovery of existing installations. No sample testimonials are created in production.

## 1. Run the database migration (required before deploying)

Open https://supabase.com/dashboard/project/qmfuorzdtmwsltpdpqpv/sql/new.
For a fresh database, run `supabase/001_reviews.sql` first. For an existing database, do not repeat that initial migration. Run the complete `supabase/003_reviews_repair.sql` in the SQL editor (do not select only a fragment). This replaces the need to run 002 separately. It works both before and after 002, removes the email-verification publication constraint, repairs the public projection, grants, trigger and Realtime publication, and refreshes PostgREST schema metadata. It preserves all original reviews and puts previously unconfirmed records in Pending for approval without email verification. The migration is transactional and rerunnable. It creates the private records, rate limits, audit, and approved public projection; it does not modify existing auth users. If an existing table has an incompatible schema, stop and review the error rather than deleting data.

Confirm `ll_review_records`, `ll_review_public`, `ll_review_rate`, and `ll_review_audit` exist. RLS is enabled on all four. The public projection alone grants ordinary roles SELECT. Only approved rows are put into that projection, and the Supabase Realtime publication is restricted to that table for this feature. No raw reviewer email, verification token, IP address or SMTP credential is stored in these tables. The token is randomly generated; only its hash is stored. Keyed hashes are used for deduplication and rate control.

## 2. Vercel environment

In the website project's Settings → Environment Variables, ensure these values exist for the intended environments. All private credentials belong in Vercel; never commit or send them to an assistant.

| Variable | Value |
|---|---|
| SUPABASE_URL | https://qmfuorzdtmwsltpdpqpv.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | Supabase public publishable key (`sb_publishable_…`, or legacy anon JWT) |
| SUPABASE_SECRET_KEY | Supabase server-only secret key (`sb_secret_…`, or legacy service_role JWT) |
| SMTP_HOST | smtp-relay.brevo.com |
| SMTP_PORT | 587 (STARTTLS) |
| SMTP_USER | Brevo SMTP login |
| SMTP_PASS | Brevo SMTP key |
| MAIL_FROM | Your authenticated sender, e.g. LogLens AI <no-reply@loglensai.com> |
| MAIL_TO | paras@loglensai.com |
| GH_APP_ID | Your GitHub App ID |
| GH_APP_KEY | Full private PEM file |
| GH_REPO | LoglensAI/LogLens-AI |
| TURNSTILE_SITE_KEY | Cloudflare public sitekey |
| TURNSTILE_SECRET_KEY | Cloudflare server-only secret |
| SITE_URL | https://loglensai.com |
| REVIEW_SECRET | Stable random secret, at least 32 characters |
| REVIEW_ADMIN_EMAIL | paras@loglensai.com (default already configured in backend) |
| REVIEW_ADMIN_UID | c6712a6d-eb46-4edc-9332-4ee16e3ff472 (default already configured in backend) |
| GH_WEBHOOK_SECRET | Random secret for inbound GitHub synchronization; see step 4 |

SMTP/Brevo configuration is no longer required for review submission; keep it if you use the audit form or legacy notifications. Reviewers do not need to verify email.

If REVIEW_SECRET or GH_WEBHOOK_SECRET does not exist, generate a distinct random value for each with `openssl rand -hex 32`. Keep REVIEW_SECRET stable across releases; changing it breaks email deduplication identity. Older confirmation links are no longer needed. Previous unconfirmed submissions are kept in Pending; approve a genuine review without email verification, or mark tests/duplicates appropriately. Approved old repository issues can be reconciled via the admin dashboard.

Turnstile must authorize the actual hostname used. For preview, add the exact Vercel Preview hostname to the widget (not a wildcard for every Vercel site) or use a separate development widget. The backend verifies the token, action and hostname. The production site uses the normal widget, not a testing key. Add the preview hostname if needed; don't use test keys in production.

## 3. Admin account

Your Supabase user already exists: paras@loglensai.com, UID above. Verify the email is confirmed and you know its password. Since website reviewers do not use Supabase Auth, disable public Auth signup in Authentication → Sign In / Providers if nobody else needs it. You may leave email/password sign-in enabled for your existing administrator.

After deployment, visit https://loglensai.com/reviews/admin. The page is public to load but has no private data or capabilities without administrator authentication. Backend checks both exact UID and confirmed email on every protected request. A secure, HttpOnly, SameSite=Strict cookie holds the session (expires within 30 minutes); authorization is checked with Supabase. Use a strong unique password. There is no registration route.

New website submissions are automatically published after validation, explicit consent and Turnstile. No administrator action or email confirmation is required. The dashboard lists pending historical/native GitHub reviews, approved, rejected and private test records. Approve, reject, mark a submission as a private test, add a public response, retry GitHub synchronization, or reconcile GitHub issues. Rejections require a reason. A test record cannot be approved. Do not approve any fictional review.

## 4. Enable reverse GitHub synchronization (required for live repository → website updates)

The previous instruction to disable the GitHub App webhook was correct for the previous architecture. Now the inbound webhook is needed. The website → GitHub sync runs on direct publication or administrator approval; the reverse direction uses signed GitHub issue events.

1. In GitHub App settings, edit the LogLens Reviews app.
2. Enable **Webhook active**. URL: `https://loglensai.com/api/review-github-webhook`.
3. Enter the SAME random `GH_WEBHOOK_SECRET` you configured in Vercel.
4. Under Permissions & events, Issues read/write and Metadata read-only should already be present. Under Subscribe to events, select **Issues**. Keep repository installation restricted to LoglensAI/LogLens-AI.
5. After deploying, check the recent webhook deliveries; ping should return 200. Redeliver failed issue deliveries after fixing any errors.
6. In the dashboard click **Import / reconcile GitHub** for existing approved and pending repository-native reviews. This also repairs differences after a failed incoming delivery. No duplicate website mirrors are imported.

Apply the review policy and board synchronization changes in the companion LogLens-AI documentation patch. Run the existing Reviews workflow after pushing that repository yourself. The generated board lists eligible reviews without an aggregate rating or total count; it remains locked, while both submission routes are accessible. Native GitHub issue submissions are immediately public as issues, even if not approved for the official listings.

## 5. Local regression and deployment

```bash
npm ci
npm run build:seo
npm run test:site
npm run test:review-db
npm run test:reviews
npm run test:review-pagination
npm run test:review-recovery
npm audit --omit=dev --audit-level=moderate
python3 scripts/preview.py
```

Visit http://localhost:8124/reviews, /reviews/admin, and /releases for the static/interactive UI. This Python server cannot execute Vercel functions. For a real integration preview, link to your Vercel project, use the appropriate Preview environment, and run `npx vercel dev` or deploy an isolated preview with `npx vercel`. Use a separate test database for preview integration tests; new website submissions are public immediately. Do not create real public endorsements during testing.

Optional browser checks (no live mail or GitHub requests):

```bash
python -m pip install playwright
python -m playwright install chromium
# Keep python3 scripts/preview.py running in a different terminal
python scripts/browser-smoke.py
python scripts/review-browser-smoke.py
```

Production after verifying SQL, variables and preview:

```bash
npx vercel --prod
```

## 6. Verify the production review feed

After running 003 and redeploying the website, request the JSON endpoint directly:

```bash
curl -i 'https://www.loglensai.com/api/reviews-public?page=0'
```

Expected: HTTP 200, a JSON `reviews` array with at most five approved rows, `hasMore`, `page` and public Realtime configuration. An empty array means no eligible reviews, not a transport failure. A 503 with `setup` means the production URL or public key is missing or invalid. A 502 with `service` requires inspecting the Vercel function's `review listing failed` log for its sanitized stage, HTTP status and database error code. A `legacy-projection` log followed by HTTP 200 means older schema compatibility worked. Do not log API keys, tokens, email addresses or full upstream error bodies.

Check the retained private records in the Supabase SQL editor:

```sql
SELECT r.id, r.display_name, r.status, r.verified_at,
       (p.id IS NOT NULL) AS publicly_visible
FROM public.ll_review_records r
LEFT JOIN public.ll_review_public p ON p.id = r.id
ORDER BY r.created_at DESC;
```

Approved rows should have a projection; legacy private/pending records require a one-time decision in the admin dashboard (no email verification). Do not approve duplicate or fictional submissions. If the public array is empty, reconcile native GitHub issues using the admin dashboard.

## 7. Live smoke checklist (not performed on your account)
- On a separate test deployment and database, complete real Turnstile and submit a clearly identified test. Verify that the review is public immediately, without any email or administrator action. Verify removal, duplicate prevention and five-review pagination.
- For production smoke testing, use genuine consenting feedback only. Disclose any founder/contributor affiliation; do not publish fictitious endorsements. Verify the site and repository issue #51, and retry GitHub synchronization if needed.
- Previous private submissions can be approved in Pending without email confirmation; do not automatically publish historical tests or duplicates.
- Verify native GitHub issue webhook delivery into the admin queue. Verify approved labels, and check that removing the published label removes the site listing.
- Simulate a sync failure and retry from the dashboard. The website stores approval even if GitHub is offline. Sync failures are visible, not hidden.
- Verify the actual release page shows independently reported GitHub and PyPI versions. 1.0.0 is marked published only when both verify 1.0.0; otherwise the site asks you to verify.
- Confirm the admin page is noindex and the sitemap stays at 441 indexable routes. No public rating aggregate or number of reviews is rendered.

## Operational limits

- Server-to-GitHub sync is retryable, not a cross-system transaction. A five-minute claim and UUID marker avoid ordinary repeated creates; an ambiguous external timeout requires reconciliation and if necessary manual duplicate cleanup. No webhook is assumed working until you enable and test it.
- The public website uses Supabase Realtime subscriptions plus a 20-second polling fallback for reconnect/removal. The real cloud Realtime connection was not exercised with your keys. Website reviews have no email stored for later replies. Native GitHub responses added from the website admin are displayed on the website; use the native issue to reply there as needed.
- Supabase free projects may pause and email quotas are finite. Database rate limits are fixed windows, global 120 accepted rate-limited attempts/day, 8 per IP/hour and 3 per email/hour. Review requests fail closed if Turnstile or database services cannot verify. An administrator can see failure status and retry GitHub delivery. Stale rate buckets are cleaned on traffic; configure scheduled cleanup/backups for long idle periods.
- Withdrawal removes public projection and published labels, and rewrites a website mirror body. GitHub historical revisions, third-party caches, or mail provider logs cannot be guaranteed erased. For formal erasure requests, contact the relevant providers.
- New submissions are self-reported, not email-verified. Admin moderation and policy remain essential. Raw review text is escaped for the site and GitHub, but moderators must also reject sensitive data and abuse. The website is an independent marketing/community system, not a change to LogLens engine detection.
