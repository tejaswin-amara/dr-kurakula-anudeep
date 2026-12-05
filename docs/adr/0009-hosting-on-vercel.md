# ADR 0009: Hosting on Vercel

- **Status:** Accepted (owner decision); code and config landed, first production deploy pending owner setup
- **Date:** 2026-12-05
- **Supersedes:** ADR 0002 (Cloudflare Workers Static Assets) once the migration lands

## Decision

- Vercel Hobby, canonical origin `https://dr-kurakula-anudeep.vercel.app`.
- No Astro adapter: Astro writes static `dist/`; server code is Vercel Functions in `api/` with shared logic in `server/`.
- Hash CSP stays in Astro's per-page meta tag; `vercel.json` adds `frame-ancestors`, `object-src`, `base-uri`, `form-action` and the other security headers.
- Rate limiting through Upstash Redis (Vercel Marketplace), failing closed when not configured.
- Production deploys from CI after all checks pass (`vercel deploy --prebuilt --prod`); Vercel builds previews for PRs; `git.deploymentEnabled.main` is false.
- The old `workers.dev` address answers with 301 redirects to the same path on Vercel for six months.

## Consequences

- `wrangler.jsonc`, `worker/`, `public/_headers`, `public/_redirects` and `scripts/csp-headers.mjs` are removed in Phase 5b.
- Admin saves go live after CI (about 10 minutes) instead of a direct Workers build.
