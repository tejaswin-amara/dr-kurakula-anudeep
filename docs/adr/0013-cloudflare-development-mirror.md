# ADR 0013: Cloudflare as a development mirror, Vercel stays stable

- **Status:** Accepted (owner decision, 7 Dec 2026)
- **Date:** 2026-12-07
- **Amends:** [ADR 0007](0007-hosting-on-vercel-only.md). Vercel remains the production host and the canonical origin; since 9 Dec 2026 that is a choice recorded in [ADR 0014](0014-hosting-decision-after-vercel-only-withdrawn.md), not a "only" rule.

## Context

ADR 0007 removed Cloudflare from the repository, but the Cloudflare Workers Builds integration stayed connected. It built every push and every pull request, failed ("Not deployed"; the preview command `wrangler preview` needs a `previews` block that no longer existed), and its production deploy kept `workers.dev` current while Vercel went stale. The two hosts named each other as canonical (`docs/HOSTING_RECONCILIATION.md`, H1 to H4). The owner chose to keep Cloudflare for development and Vercel as the stable version.

## Decision

- **Vercel is stable and canonical.** `site` in `astro.config.mjs`, the sitemap, `og:url`, JSON-LD, the headers in `vercel.json`, the admin Functions and the `deploy-vercel` job are unchanged.
- **Cloudflare is a development mirror**, with a minimal `wrangler.jsonc`: `dist/` as static assets, `previews: {}` (so Workers Builds pull-request previews work), `html_handling: drop-trailing-slash` (so canonical URLs stop redirecting), and a small Worker, `cloudflare/worker.mjs`.
- **The Worker keeps the mirror out of search and out of the admin:** `X-Robots-Tag: noindex, nofollow` and the security headers on every response, `robots.txt` that disallows everything, and 404 for `/admin`, `/_admin` and `/api`. Every page already carries a canonical link to the Vercel origin.
- **No secrets, variables or bindings** other than `ASSETS`. The admin does not run on Cloudflare. No `wrangler` dependency; Workers Builds supplies Wrangler. GitHub Actions has no Cloudflare step (`tests/audit.test.ts`).
- **Dashboard settings stay with the owner:** the Workers Builds build command must be `npm ci && npm run build`, the deploy and preview commands `npx wrangler deploy` and `npx wrangler preview`. The three pre-ADR Worker secrets (`ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `GITHUB_TOKEN`) should be deleted from the Worker.

## Options considered

1. Retire Cloudflare (disconnect Workers Builds): simplest, but removes the preview host the owner wants.
2. Development mirror (chosen): small, reversible, ends the canonical loop for crawlers because the mirror is noindex.
3. Cloudflare production: reverses ADR 0007, needs a new origin, headers and an admin port. Rejected.

## Consequences

- The red Cloudflare check should turn green once the dashboard commands above are set; this was verified here only with `wrangler deploy --dry-run` (config valid, 46 assets, one binding) and unit tests of the Worker.
- The mirror lacks Vercel's three 301 redirects and the CV PDF when built without Chromium. It is for development review only.
- `workers.dev` is a documented, non-canonical address again; `tests/audit.test.ts` still keeps its URL out of source.
- To undo: delete `wrangler.jsonc` and `cloudflare/`, restore the "Cloudflare is gone" test, and disconnect Workers Builds.
