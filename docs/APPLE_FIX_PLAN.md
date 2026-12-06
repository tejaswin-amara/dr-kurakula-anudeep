# Plan: fix everything the two Apple-design reviews left open

Status: F2, F3, F4 and F6 done on `feat/fix-y` (see "Outcome of F2, F3, F4, F6" at the end); F1 and F7 are not part of that branch. Written 6 Dec 2026 from `docs/APPLE_HIG_REVIEW.md` (HIG review, 0 Critical, 1 High, 6 Medium, 5 Low) and `docs/APPLE_MOTION_REVIEW.md` (motion and type review). Already fixed and merged in PR #67: the 200% text overflow (H1), Increase Contrast tokens (M1), reduced-transparency header (M2), 44 px standalone links (M3), press feedback, interruptible underline and bar, lost filter click, physics jumps, cross-fades, tracking tokens. This plan covers what is **left**.

## Open items, grouped

| ID  | Finding                                                                                     | Source          | Severity                | Needs owner?            | Package             |
| --- | ------------------------------------------------------------------------------------------- | --------------- | ----------------------- | ----------------------- | ------------------- |
| M4  | Theme toggle has no way back to "follow the system"                                         | HIG M4          | Medium                  | Yes (behaviour change)  | F1                  |
| M5  | Home graph "Connections as a list" links are 18 px high                                     | HIG M5          | Medium                  | No                      | F2                  |
| M6  | `/accessibility` says links are at least 24 px; inline DOI and email links measure 19-22 px | HIG M6          | Medium                  | Yes (copy)              | F3                  |
| L1  | DOI links in reference lists are 19 px high and can split across lines                      | HIG L1          | Low                     | No                      | F2                  |
| L2  | Phone nav labels are 13 px                                                                  | HIG L2          | Low                     | Yes (brand/nav)         | F4                  |
| L3  | MathML prime mark renders at 9.7 px                                                         | HIG L3          | Low                     | No                      | F4                  |
| L4  | "Sem I / Sem II" chips on `/teaching` are shorthand                                         | HIG L4          | Low                     | Yes (copy)              | F3                  |
| L5  | Physical `left`/`right` in layout rules (RTL readiness)                                     | HIG L5          | Low, not a defect today | No                      | F5 (optional)       |
| H1b | At 200% text on a 390 px phone, h2/h3 still break a long word (88 px trace indent)          | HIG H1 "Left"   | Low                     | No                      | F4                  |
| A1  | Graph node links have no press state                                                        | Motion review   | Low                     | Yes (graph is ADR 0011) | F2                  |
| A2  | `font-optical-sizing: auto` is inert: neither font has an `opsz` axis                       | Motion review 9 | Low                     | No                      | F6                  |
| A3  | +0.01em small-text tracking adds one wrapped line in a few phone spots                      | Motion review 9 | Low                     | No                      | F4                  |
| A4  | View-transition and cross-fade frame cost not measured on a real phone                      | Motion review   | Unknown                 | Needs a device          | F7                  |
| A5  | Cross-document page transition is off under reduced motion (test-pinned)                    | Motion review 8 | Decision                | Yes                     | none unless changed |

## Work packages

- **F1. Theme follows the system again (M4). Done in `feat/fix-x` (owner approved; also the reduced-motion page cross-fade and `docs/DEVICE_TEST.md`).** Second press that matches the system setting clears the stored value, so the page tracks the OS again; `aria-pressed`, the tooltip/label and the `/accessibility` sentence stay truthful. Touches `src/lib/theme.ts`, the inline `theme-init` script and its CSP hash, `tests/theme.spec.ts`. Test: press twice returns to "no stored value" and follows `prefers-color-scheme` changes; the hash test stays green. Needs owner yes.
- **F2. Target sizes in lists (M5, L1, A1).** `.wm-text a { display: inline-flex; min-height: 28px; align-items: center }` in `workmap.css` (28 px, not 44, so the closed-by-default list stays compact); `.ref-meta a { display: inline-block; padding-block: .25rem }` so a DOI neither falls under 28 px nor splits; a pressed state for graph node links (opacity or ring, no layout change). Graph layout, wires and animation untouched. Test: computed heights of the link kinds, graph metrics test unchanged, the scan tests unchanged.
- **F3. Copy the reviews flagged (M6, L4).** Proposed wording, for owner approval only: `/accessibility`: "Visible keyboard focus, and controls and standalone links at least 24 px (links inside a sentence follow the line height)." `/teaching`: write "Semester I" and "Semester II" in the chips, or add a one-line legend. No other copy changes.
- **F4. Large-text and small-text polish (L2, L3, H1b, A3).** Reduce `--trace-pad` at large text so headings stop breaking mid-word at 200%; raise the phone nav label from 13 to 14 px if the five labels still fit one row at 390 px (verify at 320 and 390, default and 150% text), else leave and document; give the MathML prime a `font-size` floor of 11 px or leave as a glyph inside an equation (verify the equation baseline does not shift); cap the extra small-text tracking where it adds a wrapped line (measure line counts at 390 before and after, accept only zero new wraps on the six main pages). Tests extend `tests/large-text.spec.ts` with a "no mid-word break for h2/h3 at 200% and 390 px" check.
- **F5. Logical properties (L5, optional).** Replace physical `left`/`right` layout rules with logical ones only if a translation is ever planned. Owner already answered "no second language" (docs/CATALOGUE_PLAN.md), so this is closed unless that changes.
- **F6. Optical sizing (A2).** Measure whether Fraunces with its `opsz` axis (instead of today's `wght` + `SOFT` subset) is worth the bytes: compare subset size, LCP and the look of the hero at 40-60 px and the 21 px headings. Adopt only if the added bytes are at most about 6 KB gzip with no LCP change; otherwise delete the inert `font-optical-sizing` declaration and its test so the CSS says what is true.
- **F7. Real-device verification (A4).** Record view-transition and cross-fade frames on a mid-range Android phone (Chrome performance trace) and a recent iPhone; if a frame cost over 16 ms shows up, shorten the fade or skip it below a width. Needs the owner or a device farm; cannot be done from this session.

## Order and rules

1. F2 and F4 (no owner input, low risk, one branch each); 2. F1, F3 and F6 after the owner answers; 3. F7 on devices. Each package: its own branch and PR, tests added first, `npm run verify`, knip, size, build, full Playwright and Lighthouse with filesystem output; nothing that changes the home graph layout or its animation (ADR 0011), the paper counts, or factual copy without sign-off.

## Owner decisions needed

1. F1: yes or no to "second press follows the system again".
2. F3: approve the `/accessibility` and `/teaching` wording above.
3. F4: nav label 13 -> 14 px if it fits.
4. A5: keep the page transition off under reduced motion (current), or allow a short cross-fade.
5. F7: who runs the device test.

## Outcome of F2, F3, F4, F6 (branch `feat/fix-y`, 6 Dec 2026)

Owner decisions taken: targets (A), copy (B), nav and text (C), optical sizing measured (D).

- **F2 / A.** Home graph "Connections as a list" links are `inline-flex`, 28 px high (was 18), rows without the old 0.25 rem gap, so the closed list stays compact. DOI links in `.ref-meta` are `inline-block`, about 34 px high, kept whole on one line (`overflow-wrap: anywhere` only if longer than the line), with the padding cancelled by a negative margin so no line moves; title links in `.plain-list` get the same padding (32 px per line). The hover underline is positioned against the content box so it stays at the text. Graph node links dim the mark and label on pointer-down (opacity only, nothing moves, an underline in forced colours); layout, wires, metrics and the scan are untouched. Tests: `tests/targets.spec.ts`.
- **F3 / B.** `/accessibility`: "Visible keyboard focus, and controls and standalone links at least 24 px (links inside a sentence follow the line height)." and "Last reviewed 6 December 2026". `/teaching` chips read "Semester I" and "Semester II" (the data in `profile.json` now says so; the caption sentence that explained the abbreviations uses the same words). Between 40 and 55 rem the matrix is the card list (it did not fit five full-width chips and scrolled the page sideways at 768 px). No other claim in the statement is contradicted by the two reviews.
- **F4 / C.** Phone header: 14 px labels (0.875 rem, scales with the text setting), one row from 19.75 rem wide (320 px at the default size, 400 px at 125%), a 3 + 2 grid from 16.6 rem, two columns from 11.9 rem, one column below; brand, CV and theme toggle stay on one row until 15 rem, then the name takes its own row. Below 20 rem wide (a 390 px phone at 200%) the gutters, `--trace-pad` and the heading steps close up, so no heading word is wider than its line; below 12 rem headings hyphenate. The prime mark is at least 11 px with the equation unmoved. The small-text tracking is dropped for the stat captions and mini-figure captions on phones (the only places it added a line). Tests: `tests/large-text.spec.ts`.
- **F6 / D.** Measured and not adopted: `docs/FONT_OPSZ_MEASURED.md`. The inert `font-optical-sizing` declaration and its test are deleted.
