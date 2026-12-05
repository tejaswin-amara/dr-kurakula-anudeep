# Dr. Kurakula Anudeep — Academic & Research Portfolio

Static academic portfolio built with **Astro** and deployed on **Cloudflare Workers Static Assets**.

- **Live URL:** https://dr-kurakula-anudeep.tejaswinamara.workers.dev
- **Vercel planned origin:** https://dr-kurakula-anudeep.vercel.app

The site is being rebuilt as v2 (new editorial design, a grounded research assistant, hosting on Vercel). See [the rebuild plan](docs/REBUILD_PLAN.md) and ADRs 0007 to 0009. Until the hosting migration lands, the Cloudflare address above stays live.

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

## Deployment (Cloudflare Workers Static Assets)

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

**Optional Vercel mirror.** `vercel.json` sets `outputDirectory` to `dist` plus baseline security and `noindex` headers for `/admin` and `/_admin/*`. Vercel ignores `dist/_headers`, so the hash-based CSP and the `/admin` Worker are Cloudflare-only. Canonical URLs, the sitemap and JSON-LD stay on the `workers.dev` origin (`site` in `astro.config.mjs`). Once a Vercel project is live, document its host on its own README line, `- **Vercel mirror:** https://<project>.vercel.app`; `tests/audit.test.ts` accepts only that host and fails on any other `vercel.app` hostname.

Cloudflare Workers Builds runs only the static build (`npm run build`: Astro plus CSP hashes). Its image has no Chromium libraries, so the CV PDF is not built there: the CV page offers "Print or save as PDF", and GitHub CI produces the PDF with `npm run build:pdf` and uploads it as the `cv-pdf` artifact. The Worker name in `wrangler.jsonc` (`dr-kurakula-anudeep`) must match the Worker connected in Cloudflare.

**Switching to CI deploys (one time, makes the CV PDF download live).** The `deploy` job in `.github/workflows/ci.yml` runs after the checks on every push to `main`, builds the PDF, and runs `wrangler deploy`. It stays off until you:

1. Add the GitHub secrets `CLOUDFLARE_API_TOKEN` (Workers edit permission) and `CLOUDFLARE_ACCOUNT_ID`.
2. Set the repository variable `CF_CI_DEPLOY` to `true`.
3. Turn off auto-deploy in Cloudflare Workers Builds, so the two do not both publish.

The CV page shows "Download PDF" only for builds made with `INCLUDE_CV_PDF=1`, which the deploy job sets.

## Content switches

- Student papers awaiting consent: `"listed": false` in `src/data/publications.json`. Set it to `true` (or delete the line) once the students agree; the group section on the Teaching page, which mentions the four 2026 papers, can then become a list again.

## Architecture & Governance

- [ADR 0001: Astro SSG & Typed Content Collections](docs/adr/0001-astro-ssg.md)
- [ADR 0002: Cloudflare Workers Static Assets](docs/adr/0002-cloudflare-workers-static-assets.md)
- [ADR 0004: Build-Time Charts and MathML Equations](docs/adr/0004-build-time-figures-and-mathml.md)
- [Open items needing author decisions](docs/OPEN_ITEMS.md)
- [ADR 0003: Zero-PII Public Data Policy](docs/adr/0003-pii-redaction-and-public-cv.md)
- [STRIDE Threat Model](docs/STRIDE.md)
- [SLO Specification](docs/slo.yml)
- [PR Verification Evidence](docs/PR_EVIDENCE.md)
- [SHA-pinned CI workflow](.github/workflows/ci.yml)
