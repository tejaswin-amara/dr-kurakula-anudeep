# Dr. Kurakula Anudeep — Academic & Research Portfolio

Static academic portfolio built with **Astro** and deployed on **Cloudflare Workers Static Assets**.

- **Live URL:** https://dr-kurakula-anudeep-portfolio.tejaswinamara.workers.dev

## Quick Start

```bash
npm install
npm run dev
```

## Quality Gates

```bash
npm run verify      # Biome lint/format + Astro typecheck + Vitest unit/PII tests + production build
npm run test:a11y   # Playwright + axe-core WCAG 2.2 AA audit across all 10 routes
npm run knip        # Dead file and unused export check
npm run og          # Regenerate public/og.png (needs Playwright Chromium)
```

## Deployment (Cloudflare Workers Static Assets)

```bash
npm run deploy
```

## Architecture & Governance

- [ADR 0001: Astro SSG & Typed Content Collections](docs/adr/0001-astro-ssg.md)
- [ADR 0002: Cloudflare Workers Static Assets](docs/adr/0002-cloudflare-workers-static-assets.md)
- [ADR 0004: Build-Time Charts, MathML Equations and Astro 6 Pin](docs/adr/0004-build-time-figures-and-mathml.md)
- [Open items needing author decisions](docs/OPEN_ITEMS.md)
- [ADR 0003: Zero-PII Public Data Policy](docs/adr/0003-pii-redaction-and-public-cv.md)
- [STRIDE Threat Model](docs/STRIDE.md)
- [SLO Specification](docs/slo.yml)
- [PR Verification Evidence](docs/PR_EVIDENCE.md)
- [SHA-Pinned CI Workflow Template](docs/ci.workflow.yml) (move to `.github/workflows/ci.yml` locally once Actions are enabled)
