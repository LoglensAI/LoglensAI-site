# LogLens AI review management — deployment checklist

This ZIP replaces the prior website ZIP. It preserves the existing interactive site and adds the Supabase-backed review platform and a live release publication check. It does not create any testimonial or sample in production.

## 1. Run the database migration (required before deploying)

Open https://supabase.com/dashboard/project/qmfuorzdtmwsltpdpqpv/sql/new.
Create a query, paste the complete contents of `supabase/001_reviews.sql`, and click **Run** once. The migration is transactional and rerunnable. It creates the private records, rate limits, audit, and approved public projection; it does not modify existing auth users. If an existing table has an incompatible schema, stop and review the error rather than deleting data.

Confirm `ll_review_records`, `ll_review_public`, `ll_review_rate`, and `ll_review_audit` exist. RLS is enabled on all four. The public projection alone grants ordinary roles SELECT. Only approved rows are put into that projection, and the Supabase Realtime publication is restricted to that table for this feature. No raw reviewer email, verification token, IP address or SMTP credential is stored in these tables. The token is randomly generated; only its hash is stored. Keyed hashes are used for deduplication and rate control.

## 2. Vercel environment

In the website project's Settings → Environment Variables, ensure these values exist for the intended environments. All private credentials belong in Vercel; never commit or send them to an assistant.

| Variable | Value |
|---|---|
| SUPABASE_URL | https://qmfuorzdtmwsltpdpqpv.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | Supabase public publishable key |
| SUPABASE_SECRET_KEY | Supabase server-only secret key |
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

If REVIEW_SECRET or GH_WEBHOOK_SECRET does not exist, generate a distinct random value for each with `openssl rand -hex 32`. Keep REVIEW_SECRET stable across releases; changing it breaks email deduplication identity. The older site's signed review links cannot be used in the new system. Ask anyone with an outstanding old link to resubmit. Approved old repository issues can be reconciled via the admin dashboard.

Turnstile must authorize the actual hostname used. For preview, add the exact Vercel Preview hostname to the widget (not a wildcard for every Vercel site) or use a separate development widget. The backend verifies the token, action and hostname. The production site uses the normal widget, not a testing key. Add the preview hostname if needed; don't use test keys in production.

## 3. Admin account

Your Supabase user already exists: paras@loglensai.com, UID above. Verify the email is confirmed and you know its password. Since website reviewers do not use Supabase Auth, disable public Auth signup in Authentication → Sign In / Providers if nobody else needs it. You may leave email/password sign-in enabled for your existing administrator.

After deployment, visit https://loglensai.com/reviews/admin. The page is public to load but has no private data or capabilities without administrator authentication. Backend checks both exact UID and confirmed email on every protected request. A secure, HttpOnly, SameSite=Strict cookie holds the session (expires within 30 minutes); authorization is checked with Supabase. Use a strong unique password. There is no registration route.

The dashboard lists pending, approved, rejected and private test records. Approve, reject, mark a submission as a private test, add a public response, retry GitHub synchronization, or reconcile GitHub issues. Rejections require a reason. A test record cannot be approved. Do not approve any fictional review.

## 4. Enable reverse GitHub synchronization (required for live repository → website updates)

The previous instruction to disable the GitHub App webhook was correct for the previous architecture. Now the inbound webhook is needed. The website → GitHub sync already runs immediately on approval; the reverse direction uses signed GitHub issue events.

1. In GitHub App settings, edit the LogLens Reviews app.
2. Enable **Webhook active**. URL: `https://loglensai.com/api/review-github-webhook`.
3. Enter the SAME random `GH_WEBHOOK_SECRET` you configured in Vercel.
4. Under Permissions & events, Issues read/write and Metadata read-only should already be present. Under Subscribe to events, select **Issues**. Keep repository installation restricted to LoglensAI/LogLens-AI.
5. After deploying, check the recent webhook deliveries; ping should return 200. Redeliver failed issue deliveries after fixing any errors.
6. In the dashboard click **Import / reconcile GitHub** for existing approved and pending repository-native reviews. This also repairs differences after a failed incoming delivery. No duplicate website mirrors are imported.

The optional `repository-patch/review-board-policy.patch` updates repository wording and policy for the new private-until-approved website flow. Apply from the separate LogLens-AI repository after reviewing:

```bash
git apply --check /absolute/path/to/review-board-policy.patch
git apply /absolute/path/to/review-board-policy.patch
```

Then review/commit/push yourself and run the existing Reviews workflow. It already regenerates issue #51 and lists only approved reviews without aggregate rating or total count. Do not unlock that generated board; a website visitor can submit without GitHub, or a GitHub user can use the existing issue form. Native GitHub issue submissions are publicly visible immediately, even if not approved for the official review listings.

## 5. Local regression and deployment

```bash
npm ci
npm run build:seo
npm run test:site
npm run test:review-db
npm run test:reviews
npm audit --omit=dev --audit-level=moderate
python3 scripts/preview.py
```

Visit http://localhost:8124/reviews, /reviews/admin, and /releases for the static/interactive UI. This Python server cannot execute Vercel functions. For a real integration preview, link to your Vercel project, use the appropriate Preview environment, and run `npx vercel dev` or deploy an isolated preview with `npx vercel`. Use a test database or private test submissions if preview and production share Supabase. Do not create real public endorsements during testing.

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

## 6. Live smoke checklist (not performed on your account)
- Submit a private test using your own verified mailbox, complete real Turnstile, receive the email through Brevo, click confirmation preview, and explicitly confirm.
- Check that the review is absent publicly before approval, and appears in the Pending dashboard. Mark it as **test** rather than approving a fabricated testimonial.
- Use a consenting actual reviewer for a real approval. Verify the site and repository issue #51, then verify a genuine public response and removal if requested.
- Verify native GitHub issue webhook delivery into the admin queue. Verify approved labels, and check that removing the published label removes the site listing.
- Simulate a sync failure and retry from the dashboard. The website stores approval even if GitHub is offline. Sync failures are visible, not hidden.
- Verify the actual release page shows independently reported GitHub and PyPI versions. 1.0.0 is marked published only when both verify 1.0.0; otherwise the site asks you to verify.
- Confirm the admin page is noindex and the sitemap stays at 441 indexable routes. No public rating aggregate or number of reviews is rendered.

## Operational limits

- Server-to-GitHub sync is retryable, not a cross-system transaction. A five-minute claim and UUID marker avoid ordinary repeated creates; an ambiguous external timeout requires reconciliation and if necessary manual duplicate cleanup. No webhook is assumed working until you enable and test it.
- The public website uses Supabase Realtime subscriptions plus a 20-second polling fallback for reconnect/removal. The real cloud Realtime connection was not exercised with your keys. Website reviews have no email stored for later replies. Native GitHub responses added from the website admin are displayed on the website; use the native issue to reply there as needed.
- Supabase free projects may pause and email quotas are finite. Database rate limits are fixed windows, global 120 verification attempts/day, 8 per IP/hour and 3 per email/hour, with confirmed delivery notifications. Review requests fail closed if Turnstile or database services cannot verify. An administrator can see failure status and retry GitHub delivery. Expired unconfirmed rows and stale rate buckets are cleaned on traffic; configure scheduled cleanup/backups for long idle periods.
- Withdrawal removes public projection and published labels, and rewrites a website mirror body. GitHub historical revisions, third-party caches, or mail provider logs cannot be guaranteed erased. For formal erasure requests, contact the relevant providers.
- Email verification is not evidence of actual product use; admin moderation and policy remain essential. Raw review text is escaped for the site and GitHub, but moderators must also reject sensitive data and abuse. The website is an independent marketing/community system, not a change to LogLens engine detection.
