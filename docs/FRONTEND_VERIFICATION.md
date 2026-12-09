# Frontend verification

Status: 9 Dec 2026, branch `frontend/audit-and-repair`, run in the cloud sandbox against a fresh `npm run build`.

| Gate                                                   | Result                                                                                                                |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `npm run verify` (biome, `astro check`, Vitest, build) | Passed; 247 unit tests                                                                                                |
| Playwright, Chromium, full suite                       | 604 passed (6.0 min)                                                                                                  |
| `npm run knip`                                         | No findings                                                                                                           |
| `npm run size`                                         | 12 pages within the 15 KB inline-JS budget                                                                            |
| `npm run html`                                         | No errors                                                                                                             |
| `npm run links`                                        | 36 links scanned, none broken (DOI links answer 202)                                                                  |
| `npm run lhci`                                         | All assertions passed on 11 URLs (baseline lab scores: performance 98-100, accessibility, best practices and SEO 100) |

## Audit-time checks (read-only agents, Chromium)

- Nine widths (320 to 1920 px) on the home page and four widths on the other routes, both themes: no page-level horizontal scroll.
- axe, WCAG 2.2 AA plus best practice, 12 routes by 2 themes: 0 violations.
- Forced colours, reduced motion, JavaScript off, text-spacing override, 320 px reflow and emulated 200 percent zoom: one forced-colours and one script-off defect, both fixed (see `docs/FRONTEND_AUDIT.md`).
- Real-throttling performance (Slow 4G, 4x CPU): CLS 0.000, input delay at most 16 ms; the font-preload finding is recorded as a decision.

## Not verified

- **Firefox and WebKit.** Only Chromium runs here and the Playwright config defines one browser. The matrix recommends a small tagged WebKit and Firefox subset run nightly; that was not added in this pass.
- **Real phone, real screen reader, hover and disabled-state contrast.**
- **The CV PDF.** It is built only in CI with `INCLUDE_CV_PDF=1`; print styles were checked, the PDF was not opened.
- **The live sites.** Vercel is stale and its admin answers 404 until the owner's first deploy (ADR 0014). The Cloudflare mirror was only read with `curl`; nothing was deployed or changed there.
- **Screenshots.** Several were measured by script but not viewed; each agent said which.
