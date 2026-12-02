# Dr. Kurakula Anudeep — Academic & Research Portfolio

Static academic portfolio built with **Astro** and deployed on **Cloudflare Workers Static Assets**.

- **Live URL:** https://dr-kurakula-anudeep.tejaswinamara.workers.dev

## Quick Start

```bash
npm install
npm run dev
```

## Quality Gates

```bash
npm run verify      # Biome lint/format + Astro typecheck + Vitest unit/PII tests + static production build
npm run test:e2e    # Playwright: axe WCAG 2.2 AA (light + dark), responsive, quality checks
npm run knip        # Dead file and unused export check
npm run og          # Regenerate public/og.png (needs Playwright Chromium)
```

The link check validates the generated local site and external DOI/ORCID links. It intentionally skips the portfolio's own `workers.dev` origin because pull-request checks run before the production Worker deploys the new build.

## Deployment (Cloudflare Workers Static Assets)

One-time setup on your machine:

```bash
npm ci
npx playwright install --with-deps chromium   # required only for local PDF generation / browser tests
npx wrangler login                             # opens Cloudflare in your browser
```

Each release:

```bash
npm run verify && npm run build:pdf && npm run test:e2e   # all checks must pass
npm run deploy                       # builds static assets, then publishes dist/ to
                                     # https://dr-kurakula-anudeep.tejaswinamara.workers.dev

Cloudflare Workers Builds runs only the static Astro build. Chromium PDF generation is kept in GitHub CI/local workflows because the Workers Builds Ubuntu image does not include Chromium's full set of shared libraries and does not permit installing OS packages as root. The CV page offers a browser print action so the deployed page can still be saved as PDF.
```

## Content switches

- Student papers awaiting consent: `"listed": false` in `src/data/publications.json`. Set it to `true` (or delete the line) once the students agree; the Group page sentence about the four 2026 papers can then become a list again.

## Architecture & Governance

- [ADR 0001: Astro SSG & Typed Content Collections](docs/adr/0001-astro-ssg.md)
- [ADR 0002: Cloudflare Workers Static Assets](docs/adr/0002-cloudflare-workers-static-assets.md)
- [ADR 0004: Build-Time Charts, MathML Equations and Astro 6 Pin](docs/adr/0004-build-time-figures-and-mathml.md)
- [Open items needing author decisions](docs/OPEN_ITEMS.md)
- [ADR 0003: Zero-PII Public Data Policy](docs/adr/0003-pii-redaction-and-public-cv.md)
- [STRIDE Threat Model](docs/STRIDE.md)
- [SLO Specification](docs/slo.yml)
- [PR Verification Evidence](docs/PR_EVIDENCE.md)
- [SHA-pinned CI workflow](.github/workflows/ci.yml)
