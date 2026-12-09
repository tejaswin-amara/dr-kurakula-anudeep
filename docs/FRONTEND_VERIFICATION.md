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

## Post-PR #83 follow-up (branch `hardening/post-pr83-followup`, 9 Dec 2026)

Baseline: PR #83 merged as 586f50d. GitHub Actions on that commit: CI #194, CodeQL #140, Scorecard #66 and Pages build #52 all completed with success (checked through the API, not assumed).

| Check                                                                                                                                        | Result                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify` (biome, `astro check`, Vitest, build)                                                                                       | PASS; 263 unit tests                                                                                                                               |
| Playwright, Chromium, full suite (`pw.local.config.ts`, 668 tests)                                                                           | PASS, 668 passed (11.6 min), run before the last wording changes                                                                                   |
| Playwright, Chromium, re-run of the specs that the last changes touch (counts, quality, meta, xbrowser, layout, touch, no-script; 129 tests) | PASS, on a fresh build                                                                                                                             |
| Playwright, Firefox + WebKit + mobile WebKit, `@xbrowser` smoke (87 tests)                                                                   | PASS, run for real; one WebKit `networkidle` timeout under load was fixed at the test level (4 of 4 repeat runs had passed alone)                  |
| `npm run knip`                                                                                                                               | PASS (Geist package ignored: loaded by `url()` in `fonts.css`)                                                                                     |
| `npm run size`                                                                                                                               | PASS, 12 pages within 15 KB                                                                                                                        |
| `npm run html`                                                                                                                               | PASS                                                                                                                                               |
| `npm run links`                                                                                                                              | PASS, 35 links                                                                                                                                     |
| `npm run lhci`                                                                                                                               | NOT RUN on the final tree (passed on the PR #83 baseline)                                                                                          |
| `npm audit` (full and production)                                                                                                            | PASS, 0 vulnerabilities                                                                                                                            |
| CV print and PDF                                                                                                                             | PASS: `build:pdf` wrote a 5-page tagged PDF; no withheld title or word in its text (needs a local symlink for the Chromium headless shell version) |
| Admin authentication and authorization                                                                                                       | PASS: `tests/admin*.test.ts` in the 263 unit tests                                                                                                 |
| Consent regression                                                                                                                           | PASS: whole-title and word hashes over every tracked text file, built pages, and the CV text                                                       |
| Canonical origin and headers                                                                                                                 | PASS: `tests/audit.test.ts` (28 tests, including 4 on the built pages), worker header drift test, redirect checks                                  |
| Gitleaks                                                                                                                                     | NOT RUN locally (not installed); CI runs it                                                                                                        |
| Agent-safety scan (pipeline)                                                                                                                 | NOT RUN                                                                                                                                            |
| CI on the new branch                                                                                                                         | See the PR                                                                                                                                         |

Environment notes: Firefox and WebKit needed system libraries (`apt`, via `playwright install-deps`) and a browser download; both worked here. The Playwright bundled shell version differs from the preinstalled one, so a symlink was used for the PDF export only.

### Font loading (controlled)

Six configurations, five runs each, three routes, Slow 4G (400 ms RTT, 180 KB/s) and 4x CPU, fresh context per run. Preloading only Fraunces is 110-330 ms faster than preloading both fonts and avoids the heading swap that no preload at all shows; CLS is 0.000 everywhere. Details and caveats (simulated network, no compression, one machine) in `docs/FONT_LOADING.md`.

### Not verified

- GitHub Actions for the new branch and the first run of `cross-browser.yml` on GitHub's runners.
- Real devices, a real screen reader, hover and disabled-state contrast.
- Touch targets at 1280 px touch viewports (35-39 px).
- The live Vercel deploy (still stale; owner action).
- Research values that exist only in the thesis (the file is not in the repository).
