# Dr. Kurakula Anudeep — Academic & Research Portfolio

Static academic portfolio built with **Astro** and deployed on **Cloudflare Workers Static Assets**.

## Quick Start

```bash
npm install
npm run dev
```

## Quality Gates

```bash
npm run lint     # Biome lint & format check
npm run check    # Astro + TypeScript strict typecheck
npm test         # Vitest unit & data-integrity / PII-absence tests
npm run build    # Static production build to ./dist
```

## Deployment (Cloudflare Workers Static Assets)

```bash
npx wrangler deploy
```

## Architecture Decisions
- [ADR 0001: Astro SSG & Typed Content Collections](docs/adr/0001-astro-ssg.md)
- [ADR 0002: Cloudflare Workers Static Assets](docs/adr/0002-cloudflare-workers-static-assets.md)
- [ADR 0003: Zero-PII Public Data Policy](docs/adr/0003-pii-redaction-and-public-cv.md)
- [STRIDE Threat Model](docs/STRIDE.md)
- [CI Workflow Template](docs/ci.workflow.yml) (copy to `.github/workflows/ci.yml` locally once Actions are enabled)
