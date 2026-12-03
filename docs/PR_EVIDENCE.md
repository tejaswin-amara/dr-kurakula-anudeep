# PR Verification Evidence

- **Project:** Dr. Kurakula Anudeep — Academic & Research Portfolio
- **Linear Project:** `P-CAM-4` (`CAM-44`–`CAM-49`)
- **Live Edge Deployment:** https://dr-kurakula-anudeep-portfolio.tejaswinamara.workers.dev

## Completed Gates & Verified Metadata

- **Architecture:** `docs/adr/0001-astro-ssg.md`, `0002-cloudflare-workers-static-assets.md`, `0003-pii-redaction-and-public-cv.md`, `docs/STRIDE.md`, `docs/slo.yml`.
- **Verified External DOIs (5/5 Live):**
  - `10.1007/s13369-026-11127-y` — _Arabian Journal for Science and Engineering_ (Springer Nature, 2026)
  - `10.1002/est2.70436` — _Energy Storage_, Vol. 8, Issue 5 (Wiley, 2026; co-authored with Muzaffar Naveed)
  - `10.1002/ente.70569` — _Energy Technology_, Vol. 14 (Wiley, 2026)
  - `10.1007/978-3-032-10753-4_30` — _Data Science and Applications_ / ICDSA (Springer Nature Switzerland, 2026 — Best Paper Award)
  - `10.1109/IC363308.2025.10956600` — IEEE IC3 2025
- **Content & PII Hygiene:** Reconciled against official JNTUA/JNTUH/BITS/DRDO certificates and revised Ph.D. thesis; `.gitignore`, `.gitleaks.toml`, and `tests/bibtex.test.ts` block sensitive identifiers.
- **Sanitized Public CV Export:** Printable `/cv` route (`src/pages/cv.astro`) + automated Playwright PDF export script (`scripts/export-cv-pdf.mjs`, run by `npm run build`).
- **Supply Chain:** `.github/workflows/ci.yml` pins `actions/checkout` (`3d3c42e5aac5ba805825da76410c181273ba90b1` / v7.0.1) and `actions/setup-node` (`8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` / v7.2.0).
- **Cloudflare Workers Deployment:** Active Worker `dr-kurakula-anudeep-portfolio` (100% traffic, `workers.dev` subdomain enabled, 12 static assets, strict CSP/security `_headers`).
