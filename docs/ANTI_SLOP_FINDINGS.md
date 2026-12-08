# Anti-slop findings, 7 Dec 2026

Evidence for `docs/ANTI_SLOP_PLAN.md`. Detector: `impeccable` 4.13.2, run from a scratch folder against the built site (`astro preview`). Findings are reasons to look closer, not verdicts.

## Baseline (before changes), 11 built pages

| Page                                 | Findings                                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `/`                                  | 2 side-tab, 1 straggler ("Vehicles" alone on the last of 3 lines), 1 unbalanced heading, grid background |
| `/about`                             | 3 line-length (89 to 93 characters), grid background                                                     |
| `/accessibility`                     | 2 line-length (93 to 94), grid background                                                                |
| `/cv`                                | 10 line-length (88 to 95), grid background                                                               |
| `/publications`                      | 2 unbalanced headings (27 and 31 percent), grid background                                               |
| `/research/hess-protection`          | 11 line-length (89 to 98), grid background                                                               |
| `/research/embedded-iot`             | 4 line-length (89 to 91), grid background                                                                |
| `/research/component-digital-twin`   | 8 line-length (87 to 111), grid background                                                               |
| `/research`, `/teaching`, `/contact` | grid background only                                                                                     |

The earlier plan listed the home page, `/research`, `/teaching` and `/cv` as unscanned. They are scanned now.

## Root cause of the line-length findings

`--measure` was `64ch` with a comment saying "about 70 characters". `ch` is the width of the digit zero, and Geist's zero is wide (about 0.66em), so 64ch drew about 90 real characters at 17 px. The unit, not the pages, was wrong. Several prose blocks also used fixed 44 to 52 rem widths (about 85 to 95 characters).

## Changes in this branch

| Finding                                         | Change                                                                                                                                                                                                                | Guard                                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Line length 87 to 111                           | `--measure` 50ch (about 70 characters), new `--measure-lead` 52ch; `.lead`, `.case-head .lead`, `.figure figcaption`, `.circuit-item p`, `.pfig figcaption`, `.pd-take`, `.pd-note`, `.pd-text`, `.bp-howto` use them | `tests/typography.spec.ts` counts real characters per line at 1280 and 1920 on nine pages |
| Side-tab (`border-left: 6px` on featured cards) | Full 1px border; the card hangs on the wire through the existing terminal pad plus a short amber spur (`.feat::after`)                                                                                                | Detector re-run: 0                                                                        |
| Straggler on a figure caption                   | `figcaption` joins `p, li` in `text-wrap: pretty`                                                                                                                                                                     | Detector re-run                                                                           |
| Text `→` in the before/after pair               | Inline SVG arrow, `aria-hidden` (the pair is already labelled Before and After)                                                                                                                                       | Visual check                                                                              |

## After, same detector

`/`, `/about`, `/cv`: grid background only. `/research/hess-protection` had one new straggler in a figure caption, fixed by the `figcaption` rule above.

## Accepted, with reasons (DESIGN.md "The Schematic" wins)

| Detector flag                               | Decision                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| Grid-line gradient background on every page | Keep. It is the instrument-panel identity (DESIGN.md). Advisory only.   |
| Overused fonts (Fraunces, Geist)            | Keep. Chosen and measured in `docs/FONT_OPSZ_MEASURED.md`.              |
| Bounce or spring easing                     | Keep for press feedback and one-shots (ADR 0011, 0012). Reviewed in W6. |
| 2 px radius (sources suggest 6 to 10 px)    | Keep. Square instrument surfaces.                                       |

## Source reading, with limits

| Source                              | Read                                                                                                                                           |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| LeoStehlik/no-slop-ui               | README, `SKILL.md` v0.8.0, `references/banned-patterns.md`, `examples/review-checklist.md`. Not read: `colour-palettes.md`, `stack-recipes.md` |
| miqdadbadjuber/anti-slop            | README in full; `antislop.md` first 39,915 of 62,870 characters verbatim, the rest as a summary. Not read: `rules/`, `skills/`                 |
| Nutlope/hallmark                    | README and `SKILL.md` 2.0.0. Not read: `references/gates.md`, themes, scripts                                                                  |
| github/awesome-copilot anti-ui-slop | `SKILL.md` only. It points to playbooks that were not read                                                                                     |
| yzhao062/agent-style                | README table; `RULES.md` first 40k of 110k characters verbatim. Scope excludes marketing copy                                                  |
| anthropics/skills frontend-design   | Full                                                                                                                                           |
| modeinspect.com article             | Full. Vendor marketing; its claims about open pull requests were not checked                                                                   |
| Medium, Reddit, YouTube             | Not read (blocked)                                                                                                                             |

## Checks the sources raised that this site should still be measured against

- hallmark Floor: `transition: all`, animating width or height, `overflow-x: hidden` or `100vw`, missing `:focus-visible`, missing reduced-motion fallback (W4, W6).
- no-slop-ui: transform hover animations, entrance animations on page load, a `::before` status dot (W6). The work-map entrance and the dot on `.feat::before` are deliberate; see the waivers in `docs/DESIGN_GUARDRAILS.md`.
- anti-slop: em dashes in agent-written text (R-02), numbers without a source (R-17), every control has behaviour (R-26), images carry width and height (R-40) (W1).
- agent-style: no "in order to", "utilize", "leverage", "due to the fact that" (RULE-04 to 06) (W1). Applies to docs and prose, not to the author's published titles.
- modeinspect: a skill cannot see the design system, so the rules must live in the repository (W8).

## Motion review (W6)

Spring or overshoot easing is used at five sites: the mini-diagram `pop` (`diagrams-mini.css:252`), a pointer-card transition (`global.css:2261`), `row-in` on results rows (`global.css:2867`), `stamp-land` (`global.css:2895`) and the theme icon swap (`theme-toggle.css:54`), plus one at `global.css:2120`. Each plays once in answer to a state change or a first view, none loops, and all are off under reduced motion and in automation (`canMove()`). They follow ADR 0011 and 0012, so they stay. Static greps found no `transition: all`, no animated width, height, top or left, no `overflow-x: hidden` or `100vw`, and one `outline: none` (`.wm-node`) with a `:focus-visible` replacement. Changing any of these would need a new ADR, so none was changed.

## Interactive states and first screen (W4, W5)

Probe of nine control types at 1280 by 800. Hover, keyboard focus ring and pressed state were present on all but two: the search field and `details > summary` had no hover. Both now have one (`.filter-bar input[type="search"]:hover` darkens the border; `details summary:hover` underlines). The `.btn` hover and press are drawn on `::before` and `::after`, so the test reads the pseudo-elements. The test failed on exactly those two controls before the fix. The empty publications state already existed. First screen: all 11 routes show the headline and the supporting sentence within 800 px; home, research and contact also show their main action.

## Mockups (W7)

Reviewed again against the live site: the Research output tiles in the mockup are the site's own; the About headline is the same wording; the glow background and the social-icon row (links not in the data) are not adopted. Nothing was imported.
