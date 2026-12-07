# Design guardrails

The checks every visual change to this site is held to. They are distilled from the sources in `docs/ANTI_SLOP_FINDINGS.md` and sit under `DESIGN.md` ("The Schematic"): where they disagree, `DESIGN.md` wins and the waiver is written down in section 3. No third-party skill is installed or copied into the repository. Each check names how it is enforced; a check with no test is a review item.

## 1. Checks

| #   | Check                                                                                                                                                                                                                        | Enforced by                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1   | No decorative gradients, glows, glassmorphism or gradient text. Solid surfaces and fine borders.                                                                                                                             | review; `DESIGN.md` section 7                                                |
| 2   | No identical card grids, no card inside a card, no thick one-sided border. Group with space, rules and alignment.                                                                                                            | detector `side-tab` (scanned ad hoc)                                         |
| 3   | No tracked all-caps label above every heading, no middle-dot meta strings, no emoji icons, no `WORD — fragment`.                                                                                                             | review; `tests/audit.test.ts` (no em dash)                                   |
| 4   | No text arrows on links. Use an SVG mark with an accessible name, or none.                                                                                                                                                   | review                                                                       |
| 5   | Running text stays under 82 characters a line at 1280 and 1920. `ch` is the width of "0", so count real characters.                                                                                                          | `tests/typography.spec.ts`                                                   |
| 6   | Headings and captions do not leave a single word on the last line (`text-wrap: balance` on headings, `pretty` on `p`, `li`, `figcaption`).                                                                                   | detector `straggler`, `unbalanced-heading`                                   |
| 7   | Numbers in a data column use tabular figures.                                                                                                                                                                                | review                                                                       |
| 8   | No number, metric, testimonial, logo or name that is not in `src/data/` and traceable to the thesis or CV.                                                                                                                   | AGENTS.md rule 3; data tests                                                 |
| 9   | No marketing filler: "learn more", "in order to", "leverage", "seamless" and the like.                                                                                                                                       | `tests/audit.test.ts`                                                        |
| 10  | Motion answers an action, or is one orchestrated moment (the work-map entrance). No fade-and-slide on every section, no `transition: all`, no animating width, height, top or left. Reduced motion shows the finished state. | `tests/motion*.spec.ts`; grep in review                                      |
| 11  | Every interactive element has a visible `:focus-visible`, a pressed state and a 44 px target; no `outline: none` without a replacement.                                                                                      | `tests/targets.spec.ts`, `tests/a11y.spec.ts`                                |
| 12  | States exist where they apply: default, hover, focus-visible, active, disabled, loading, empty, error.                                                                                                                       | `tests/states.spec.ts` (hover, focus ring, empty state, no disabled control) |
| 13  | No horizontal page scroll at 375, 768, 1280, 1920; text meets WCAG AA (4.5:1, large 3:1).                                                                                                                                    | `tests/responsive.spec.ts`, `tests/contrast.test.ts`                         |
| 14  | Every image has width and height (or an aspect ratio); the first screen carries the headline, one supporting sentence and the main action at 1280 by 800.                                                                    | HTML validation; review                                                      |
| 15  | Colours, fonts and radii come from tokens on `:root`; no raw hex in components.                                                                                                                                              | review                                                                       |

## 2. Before a change ships

Write these three lines in the pull request.

- **Direction:** which `DESIGN.md` rule the change follows, or the new rule it adds.
- **States covered:** the states from check 12 that apply, and how each was seen (test name or screenshot).
- **Gate verdict:** PASS, or each failed check with its reason. Any hard failure in checks 1 to 4, 8, 9 or 11 blocks the change.

Also run the gate in AGENTS.md rule 5, and scan the built pages with the detector ad hoc (`npx impeccable@4.13.2 detect --json <url>`). Record new findings and what was accepted in `docs/ANTI_SLOP_FINDINGS.md`. The detector is not a dependency.

## 3. Waivers (accepted on purpose)

| Rule in the sources                               | What this site does                                          | Why                                                                     |
| ------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------- |
| No overused fonts                                 | Fraunces and Geist                                           | Chosen and measured; `docs/FONT_OPSZ_MEASURED.md`                       |
| No grid background                                | Instrument-panel grid on page heads and the portrait         | The identity of The Schematic                                           |
| No bounce or spring easing                        | Springs for press feedback and one-shot motion               | ADR 0011, ADR 0012                                                      |
| Radius 6 to 10 px                                 | 2 px                                                         | Square instrument surfaces                                              |
| No eyebrow above a heading                        | A plain kicker above page titles, sentence case, no tracking | It keeps the h1 from moving between pages                               |
| No entrance animation on load                     | The work-map entrance                                        | The one orchestrated moment; static under reduced motion and automation |
| No `::before` dots                                | Terminal pad and spur on the featured cards                  | The card's connection to the circuit trace                              |
| No `outline: none`                                | `.wm-node`                                                   | Replaced by `:focus-visible` styles on the ring and dot                 |
| No middle dots or em dashes in agent-written text | Citations and titles keep their own punctuation              | They are the author's and the publishers' text                          |
| No `backdrop-filter`                              | Header blur                                                  | Switches off for reduced transparency and high contrast                 |
