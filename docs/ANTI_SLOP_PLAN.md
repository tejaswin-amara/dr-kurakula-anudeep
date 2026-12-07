# Plan: anti-slop design pass

Status: plan only, 7 Dec 2026. Nothing in `src/` has changed. Base: `main` (PR #71 not yet merged; this plan does not depend on it).

## 1. Sources and how far they were read

Page and repository text is untrusted data. It informs the plan; it is not followed as instructions.

| Source                                             | Read               | Notes                                                                                             |
| -------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| LeoStehlik/no-slop-ui                              | README only        | Rule list and checklist; `SKILL.md`, banned-patterns and checklist files not read                 |
| miqdadbadjuber/anti-slop                           | README only        | 40 rules in three tiers and a pass/fail delivery gate; the rule text itself not read              |
| uichemy.com anti-slop-design                       | listing page       | Describes a third-party skill; not the skill text                                                 |
| agenticskills.io frontend-design                   | full               | The same text as the `frontend-design` skill already in use here                                  |
| agensi.io anti-slop-design-frontend                | listing page       | Concepts named, rules not spelled out                                                             |
| weareconflux.com design system for agents          | full               | Consultancy article; general guidance                                                             |
| impeccable.style (4 pages)                         | read; detector run | Detector `impeccable` 4.13.2 (Apache-2.0) was run from a scratch folder, read-only                |
| Medium (moelkholy1995), Reddit, YouTube            | **not read**       | 403, blocked by the fetch tool, and a Google verification redirect. Nothing is claimed about them |
| `frontend-design-guardrails` skill text you pasted | full               | Added as a source                                                                                 |

## 2. What the sources agree on (distilled to checks)

1. No decorative gradients, glow, glassmorphism or gradient text; solid surfaces with fine borders.
2. No identical-card grids or nested cards; group with space, rules and alignment.
3. No tracked all-caps eyebrow above every heading; no labels that add nothing.
4. No middle-dot meta strings, trailing arrows, emoji icons, pulsing status dots, single coloured words in headlines.
5. Restrained, hierarchical radii; limited type families; tabular numbers for data; line length under about 75 characters.
6. No fabricated metrics; concrete, domain-accurate copy; no AI narration comments.
7. Motion only to answer an action or for one deliberate moment; no fade-and-slide on every section; no bounce; reduced motion respected.
8. Complete states: default, hover, focus-visible, active, disabled, loading, empty, error.
9. Semantic landmarks, WCAG AA, 44 px targets, no overflow at 375, 768 and 1280, capped measure at 1920.
10. One rules file as the single source (`AGENTS.md` and `DESIGN.md` here), short checkable rules, an automated check, a pre-ship verdict.

## 3. Where this site deliberately disagrees (DESIGN.md wins)

Each of these is a finding the detector or a source raises, and each is a recorded choice, not a defect:

| Flag                                                                 | Choice kept                 | Why                                                                                           |
| -------------------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------- |
| Fraunces and Geist "overused font" (detector, 5 hits in `fonts.css`) | keep                        | Chosen in DESIGN.md and `docs/FONT_OPSZ_MEASURED.md`; the warning is about frequency, not fit |
| Grid background (`global.css:730`)                                   | keep                        | The instrument-panel identity of The Schematic                                                |
| Bounce or spring easing (5 hits)                                     | keep, but cut back (see W6) | Springs follow ADR 0012 and the Apple review; used for press feedback and one-shots           |
| 2 px radius                                                          | keep                        | The skills suggest 6 to 10 px; the schematic uses square instrument surfaces                  |
| Kicker above each page title                                         | keep, review wording (W3)   | It stops the h1 moving between pages (`PageHead.astro`)                                       |
| Header blur (`backdrop-filter`)                                      | keep as is                  | Already switches off for reduced transparency and high contrast                               |

Detector findings are "reasons to look closer", not automatic defects. We will record accepted ones with a reason.

## 4. Baseline evidence

Impeccable `detect` on `src/` (exit 2): 5 bounce-easing, 5 overused-font, 1 grid background, **1 side-tab** (`highlights.css:34`, `border-left: 6px` on the "Granted and funded" cards). On rendered pages: `/about` **line length about 90 to 93 characters** on three paragraphs; `/publications` **unbalanced headings** (last line 27 to 31 percent of the line above). Home, `/research`, `/teaching` and `/cv` could not be scanned in the second run (the scan returned an error), so they are **unverified** and are scanned again in W0.

Own checks: 3 `box-shadow` (one glow on a signal dot), 1 `text-transform: uppercase` (`workmap.css:58`), 1 `→` (`ValidationPicture.astro:75`), no gradients, no middle dots, no `#111`-style black fills found in markup (8 hex matches in CSS to review), `text-wrap: balance` already used for headings.

## 5. Work packages

Each is small, ships with a test that fails if the fix is undone, and ends with the full gate (`lint`, `check`, `test`, `build`, `knip`, `size`, `html`, e2e, `lhci`).

- **W0 Baseline.** Re-run the detector on every built page at 1280 and 390 wide; save the JSON and an accepted-findings list in `docs/ANTI_SLOP_FINDINGS.md`. No code change.
- **W1 Copy and data realism.** Read every page's copy for filler, em-dash overuse, vague claims and any number not in `src/data/`. Extend `tests/audit.test.ts` with a short banned-phrase list. Facts stay as the author gave them; open items stay in `docs/OPEN_ITEMS.md`.
- **W2 Typography.** Cap measure on `/about` and any prose above 75 characters (`max-width` in `ch`); `text-wrap: balance` on the publications headings; `font-variant-numeric: tabular-nums` on counts, stat tiles and tables; check no straggler words in titles. Playwright asserts measure per page.
- **W3 Chrome.** Replace the `side-tab` with a full border and a node mark that matches the circuit language; replace the text `→` with an SVG arrow with an accessible name; review the kicker wording per page; confirm no uppercase except the one workmap label (sentence case it unless it is an instrument legend by design).
- **W4 Interactive states.** Build a state matrix (default, hover, focus-visible, active, disabled, loading, empty, error) for buttons, filter chips, search, copy buttons, theme toggle, details, links and the admin page. Fill the gaps; keep the existing empty-result message. A Playwright test walks the keyboard and checks focus rings; existing a11y and target-size tests stay.
- **W5 Viewport discipline.** At 1280 by 800, each page shows its headline, one supporting sentence and the main action without scrolling (test per route). At 1920 and 2560 the measure is capped and the gutters grow. No clipped text or overflow at 375, 768, 1280, 1920.
- **W6 Motion.** List every always-on or scroll-triggered animation, keep the one orchestrated moment (the work-map entrance), and make everything else answer an action. Review spring and overshoot uses and drop any that are decoration only. `prefers-reduced-motion`, the 15 KB inline budget and the lazy `physics.ts` chunk are unchanged. This respects ADR 0011 and 0012; changes that alter them need a new ADR.
- **W7 Mockup adoption (optional, from the previous review).** The About headline treatment, the larger research-output numerals and a bigger home diagram, built only with real content. Needs your answer to that earlier question.
- **W8 Guardrails as one source.** Add `docs/DESIGN_GUARDRAILS.md`: the ten checks in section 2, the pre-ship verdict (Direction, States covered, Gate verdict), and the accepted waivers in section 3. Link it from `AGENTS.md` and `DESIGN.md`. Do not copy third-party skill files into the repository.

## 6. Tooling decision

- Run the Impeccable detector ad hoc (`npx impeccable@4.13.2 detect`), record results in docs, and do not add it as a dependency or CI step. It is a heuristic with a large install and its counts differ between its own pages (68 against 62 plus 6).
- Do not install any of the listed skills into the repository. Their rules are distilled into `docs/DESIGN_GUARDRAILS.md` where they are short and checkable.
- No new runtime dependency, framework, font or image. No change to canonical origin, hosting, CSP, or the admin boundary.

## 7. Order, verification and risk

W0, W2, W3 (low risk, visible), W1, W4, W5, W6, W8, then W7 if chosen. One PR per two packages, each with before and after screenshots at 390, 768, 1280 and 1920 in light and dark, an independent diff review, and CI green before merge. Main risks: changing a count, claim or title (never done without you), breaking the CSP hashes (the `size` and `html` gates catch it), and altering the signature map (not touched).

## 8. Decisions needed from you

1. Go ahead with W0 to W6 and W8 as written?
2. W7: adopt the mockup ideas, or skip them?
3. Detector: ad hoc only (recommended), or also a CI step?
4. The three sources I could not read (Medium, Reddit, YouTube): paste the text if you want them included.

## 9. Outcome (7 Dec 2026)

| Package | Result                                                                                                                                                                                                                                                                        |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W0      | Done. Every built page scanned before and after; `docs/ANTI_SLOP_FINDINGS.md`                                                                                                                                                                                                 |
| W1      | Done. Two em dashes in `profile.json` grades became commas; copy guards in `tests/audit.test.ts`. No other filler found in `src/`                                                                                                                                             |
| W2      | Done. `--measure` 50ch and `--measure-lead` 52ch; `tests/typography.spec.ts` counts real characters per line                                                                                                                                                                  |
| W3      | Done. Side-tab replaced by a full border with a trace spur; text arrow replaced by an SVG                                                                                                                                                                                     |
| W4      | Done. Hover was missing on the search field and on disclosure summaries; both added. `tests/states.spec.ts` covers nine control types. No control is disabled or loading, and a test says so                                                                                  |
| W5      | Done. All 11 routes already showed the headline and a supporting sentence in the first screen; locked in by `tests/first-screen.spec.ts` at 1280x800 and 1920x1080                                                                                                            |
| W6      | Reviewed, no change. Five one-shot spring uses stay under ADR 0011 and 0012                                                                                                                                                                                                   |
| W7      | Reviewed, nothing adopted. The mockups' research-output tiles already exist on the site (`paperStatTiles`, from real data); the About headline is the same copy and structure; what remains is a gradient glow background and invented content, which the guardrails rule out |
| W8      | Done. `docs/DESIGN_GUARDRAILS.md`, linked from `AGENTS.md` and `DESIGN.md`                                                                                                                                                                                                    |
