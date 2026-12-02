# PR Verification Evidence

- **Project:** Dr. Kurakula Anudeep — Academic & Research Portfolio
- **Linear Project:** `P-CAM-4` (`CAM-44`–`CAM-49`)
- **Live Edge Deployment:** https://dr-kurakula-anudeep-portfolio.tejaswinamara.workers.dev

## Completed Gates & Artifacts
- **Architecture:** `docs/adr/0001-astro-ssg.md`, `0002-cloudflare-workers-static-assets.md`, `0003-pii-redaction-and-public-cv.md`, `docs/STRIDE.md`, `docs/slo.yml`.
- **Content & PII Hygiene:** Reconciled against official JNTUA/JNTUH/BITS/DRDO certificates and revised Ph.D. thesis; `.gitignore`, `.gitleaks.toml`, and `tests/bibtex.test.ts` block sensitive identifiers.
- **Supply Chain:** `docs/ci.workflow.yml` pins `actions/checkout` (`3d3c42e5aac5ba805825da76410c181273ba90b1` / v7.0.1) and `actions/setup-node` (`8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` / v7.2.0).
- **Cloudflare Workers Deployment:** Active Worker `dr-kurakula-anudeep-portfolio` (`version_id: 35b7f9ce-2d9f-44df-9801-8cc14b627e78`, 100% traffic, `workers.dev` subdomain enabled, 12 static assets, strict CSP/security `_headers`).

## Local Verification Commands (for `CAM-48`)
Run once in a local Node 22 environment to execute browser and CLI gates:

```bash
npm ci
npm run verify
npx playwright install chromium && npm run test:a11y
npx @lhci/cli autorun --config=lighthouserc.json
mkdir -p .github/workflows && git mv docs/ci.workflow.yml .github/workflows/ci.yml
```
