# Dr. Kurakula Anudeep — Academic & Research Portfolio

Static academic portfolio built with **Astro**, hosted on **Vercel** (static `dist/` plus Vercel Functions for the assistant and the admin).

- **Live URL:** https://dr-kurakula-anudeep.vercel.app
- **Legacy address:** https://dr-kurakula-anudeep.tejaswinamara.workers.dev (the previous Cloudflare host; it answers with 301 redirects to the same path on Vercel for six months after launch, then is retired)

The site is being rebuilt as v2 (new editorial design, a grounded research assistant, hosting on Vercel). See [the rebuild plan](docs/REBUILD_PLAN.md) and ADRs 0007 to 0009. The Cloudflare deployment path below stays in the repository until the migration is finished.

## Quick Start

```bash
npm install
npm run dev
```

## Quality Gates

```bash
npm run verify      # Biome lint/format + Astro typecheck + Vitest unit/PII tests + production build
npm run test:e2e    # Playwright: axe WCAG 2.2 AA (light + dark), responsive, quality checks
npm run knip        # Dead file and unused export check
npm run size        # Inline JavaScript budget: 15 KB per built HTML page (run after build)
npm run og          # Regenerate public/og.png (needs Playwright Chromium)
npm run admin       # Local admin editor (127.0.0.1 only). Hosted version at /admin: see docs/ADMIN.md
npm run admin:hash  # Make the password hash and session secret for the hosted /admin
```

Node 22 or later is required (`.nvmrc` says 22; `engines` says `>=22`). `npm install` also installs lefthook, whose pre-commit hook runs Biome on staged files, Vitest and gitleaks.

## Deployment (Cloudflare Workers Static Assets, until the Vercel migration is finished)

One-time setup on your machine:

```bash
npm ci
npx playwright install chromium   # only for browser tests and the optional CV PDF
npx wrangler login                # opens Cloudflare in your browser
```

Each release:

```bash
npm run verify && npm run test:e2e   # all checks must pass
npm run deploy                       # builds, then publishes dist/ to
                                     # https://dr-kurakula-anudeep.tejaswinamara.workers.dev
```

If visitors on networks that filter `*.workers.dev` need another hostname, attach a Custom Domain under the Worker's Settings > Domains & Routes in Cloudflare, then update `site` in `astro.config.mjs` (the single source for canonical URLs) and the hostname in `README.md`, `SECURITY.md`, `public/robots.txt`, `public/.well-known/security.txt` and `docs/`.

Cloudflare Workers Builds runs only the static build (`npm run build`: Astro plus CSP hashes). Its image has no Chromium libraries, so the CV PDF is not built there: the CV page offers "Print or save as PDF", and GitHub CI produces the PDF with `npm run build:pdf` and uploads it as the `cv-pdf` artifact. The Worker name in `wrangler.jsonc` (`dr-kurakula-anudeep`) must match the Worker connected in Cloudflare.

**Switching to CI deploys (one time, makes the CV PDF download live).** The `deploy` job in `.github/workflows/ci.yml` runs after the checks on every push to `main`, builds the PDF, and runs `wrangler deploy`. It stays off until you:

1. Add the GitHub secrets `CLOUDFLARE_API_TOKEN` (Workers edit permission) and `CLOUDFLARE_ACCOUNT_ID`.
2. Set the repository variable `CF_CI_DEPLOY` to `true`.
3. Turn off auto-deploy in Cloudflare Workers Builds, so the two do not both publish.

The CV page shows "Download PDF" only for builds made with `INCLUDE_CV_PDF=1`, which the deploy job sets.

## Deployment (Vercel, ADR 0009)

The site moves to Vercel Hobby at `https://dr-kurakula-anudeep.vercel.app` (Phase 5b of the rebuild plan). Astro still writes static `dist/` (no adapter); the only server code is the Vercel Functions in `api/` (`/api/assistant`, `/api/assistant/health`, `/api/admin/*`, and `/admin` through a rewrite to `api/admin/ui`), with their logic in `server/`. `vercel.json` holds the build command, `functions.maxDuration` (30 s), region `bom1`, the `/admin` rewrite, redirects, the security headers (the header CSP carries `frame-ancestors`, `object-src`, `base-uri`, `form-action`; the per-page hash CSP stays in each page's meta tag) and `git.deploymentEnabled.main: false`, so production deploys come from CI only. `npm run vercel-build` is `npm run build`, plus the CV PDF when `INCLUDE_CV_PDF=1`. `tests/vercel-config.test.ts` checks the file.

One-time owner setup:

1. Create the Vercel project from this repository (Hobby, name `dr-kurakula-anudeep`, framework Astro; the repository's `vercel.json` overrides the build settings).
2. Add **Upstash Redis** from the Vercel Marketplace and connect it to the Production environment (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or the Marketplace's `KV_REST_API_URL` and `KV_REST_API_TOKEN`). Without it the assistant and the admin sign-in answer 503 on purpose (rate limiting fails closed).
3. Add the Production-only variables: `APP_GEMINI_API_KEY`, optional `GEMINI_MODEL` ([docs/ASSISTANT.md](docs/ASSISTANT.md)), and for the admin `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH` ([docs/ADMIN.md](docs/ADMIN.md)). Previews get none, so they never run the assistant or commit to `main`.
4. Create a Vercel token and add the GitHub secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, then set the repository variable `VERCEL_CI_DEPLOY` to `true`. The `deploy-vercel` job in `.github/workflows/ci.yml` then runs `vercel pull`, `vercel build --prod` (with Chromium for the CV PDF) and `vercel deploy --prebuilt --prod` after the checks pass on `main`; the token reaches only the pull and deploy steps.
5. Turn off Cloudflare Workers Builds auto-deploy, or unset `CF_CI_DEPLOY`, when you switch over. The Cloudflare deploy path stays in this repository until the migration is finished.

Local checks that do not need Vercel: `npm run verify`, `npm run test:e2e` (the assistant specs mock `/api/*`). The functions run in Vitest through their web-standard `Request` and `Response` handlers. Nothing in the repository holds a key.

## Research assistant

"Ask about the research" answers from the verified site data only, through a Gemini-backed Vercel Function. Setup, privacy, rate limits, the guards and how to turn it off are in [docs/ASSISTANT.md](docs/ASSISTANT.md). `GET /api/assistant/health` decides whether any Ask button is shown, so static hosts (and previews, or a missing key) show no assistant.

## Content switches

- Student papers awaiting consent: `"listed": false` in `src/data/publications.json`. Set it to `true` (or delete the line) once the students agree; the group section on the Teaching page, which mentions the four 2026 papers, can then become a list again.

## Architecture & Governance

- [ADR 0001: Astro SSG & Typed Content Collections](docs/adr/0001-astro-ssg.md)
- [ADR 0002: Cloudflare Workers Static Assets](docs/adr/0002-cloudflare-workers-static-assets.md)
- [ADR 0008: Grounded research assistant](docs/adr/0008-grounded-research-assistant.md) and [docs/ASSISTANT.md](docs/ASSISTANT.md)
- [ADR 0009: Hosting on Vercel](docs/adr/0009-hosting-on-vercel.md)
- [ADR 0004: Build-Time Charts and MathML Equations](docs/adr/0004-build-time-figures-and-mathml.md)
- [Open items needing author decisions](docs/OPEN_ITEMS.md)
- [ADR 0003: Zero-PII Public Data Policy](docs/adr/0003-pii-redaction-and-public-cv.md)
- [STRIDE Threat Model](docs/STRIDE.md)
- [SLO Specification](docs/slo.yml)
- [PR Verification Evidence](docs/PR_EVIDENCE.md)
- [SHA-pinned CI workflow](.github/workflows/ci.yml)
