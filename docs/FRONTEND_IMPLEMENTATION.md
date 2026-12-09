# Frontend implementation

Status: 9 Dec 2026, branch `frontend/audit-and-repair`. Findings and their IDs are in `docs/FRONTEND_AUDIT.md`. Each fix was test-first: the new check failed on `main`, then passed.

## Changes

| Change                                                                                                                                                                                           | Files                                                                            | Test                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Controls that need script are hidden with `@media (scripting: none)`: publication filter bar, search and "Copy BibTeX" buttons, and "Copy email address". Papers, DOIs and the e-mail link stay. | `src/styles/global.css`                                                          | `tests/no-script-forced.spec.ts`                                  |
| Work-graph patent labels follow `CanvasText` in forced colours (the earlier rule had lower specificity).                                                                                         | `src/styles/workmap.css`                                                         | `tests/no-script-forced.spec.ts`                                  |
| Diagram text alternatives keep acronyms and units ("6 A", "LSTM", "EV traction") with `lowerKeepingAcronyms` instead of lowercasing whole phrases.                                               | `src/components/diagrams/layout.ts`, `HessLayers.astro`, `SensorsToHealth.astro` | `tests/diagram-text.test.ts`                                      |
| "real-time" no longer breaks at the hyphen in the hero lead.                                                                                                                                     | `src/pages/index.astro`                                                          | existing layout specs                                             |
| Biography says "recent journal papers" because two of the five journals are neither Springer Nature nor Wiley.                                                                                   | `src/data/profile.json`                                                          | existing facts tests                                              |
| Table captions use `text-wrap: pretty`, which removes the one-word last line on `/teaching`.                                                                                                     | `src/styles/tables.css`                                                          | existing typography specs                                         |
| Hosting decision: ADR 0014 (Vercel stays production, Cloudflare stays the noindex mirror, migration blockers recorded). ADR 0007 gains an "Amended by" line.                                     | `docs/adr/0014-*.md`, `docs/adr/0007-*.md`                                       | `tests/audit.test.ts` still holds because the host did not change |
| Reference matrix for the 19-category index.                                                                                                                                                      | `docs/REFERENCE_REPO_MATRIX.md`                                                  | none (document)                                                   |

## Not changed, on purpose

- **Font preloads.** Two preloads cost about 0.5 s of first paint on Slow 4G with 4x CPU (1.37-1.56 s against 0.82-0.94 s with none, three runs each). Dropping the Fraunces one is probably right, but it makes the heading swap in visibly, and `tests/startup.spec.ts` asserts the preload as a design decision. It needs the owner's call and a visual check, so it is left.
- **Page-head schematic (U1), header gap at 768 px (U2), touch hit areas (A6-01).** Design-contract or layout choices that need a visual decision.
- **Research numbers that do not trace to the data files (A4-02)** and **consent-pending papers (S7, A5-03).** Owner decisions; no academic value was changed or invented.
- **Admin hardening for other hosts (S2, S9).** Not needed while Vercel is the host. Recorded in ADR 0014.
- **Dependencies.** None added or removed.
- **Frameworks.** No migration.
