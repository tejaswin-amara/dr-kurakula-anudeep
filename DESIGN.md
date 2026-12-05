# DESIGN.md: Research journal, monochrome (v3)

The design contract for the rebuilt site (ADR 0007, superseded in colour and motion by the Proposed ADR 0010, `docs/REBUILD_PLAN.md` section 7). Tokens live in `src/styles/tokens.css`, the Tailwind mapping in `src/styles/site.css`, variants in `src/design/recipes.ts`. Pages not yet rebuilt follow `docs/DESIGN-legacy.md` ("The Schematic") until they move.

## 1. Direction

Written before any screen, in the five lines unslop asks for (heydamir/unslop, CC BY 4.0, Damir Sokolovsky).

- **Product.** The research record of an electrical engineer who protects electric-vehicle energy storage, for hiring committees, collaborators and prospective students.
- **Character.** Exact, unhurried, quietly technical.
- **World.** The doctoral thesis and the lab bench: circuit schematics, measured tables, figure captions with their sources.
- **Moments.** The work graph in the home hero (three research territories) (`WorkGraphHero.astro`); later, the efficiency figures on the case studies. Contrast, line weight and detail go there, not into the chrome.
- **Signature.** The signal node: one ink dot on a hairline that opens each section, and the same dot in the wordmark. The interface has no hue at all (ADR 0010).

Mode (Impeccable): Experience and Read. The work leads; chrome recedes; precision and restraint over effects.

## 2. Colour roles (monochrome, ADR 0010)

Every token has zero chroma. Names are kept from v2 so components follow; the meaning below is the new one. Hierarchy comes from size, weight, serif against sans, line weight, dash pattern, node shape, tone and spacing, never from hue. Photographs keep their own colour.

| Role        | Light                                     | Dark            | Use                                                     |
| ----------- | ----------------------------------------- | --------------- | ------------------------------------------------------- |
| paper       | oklch(0.99 0 0)                           | oklch(0.15 0 0) | Page background                                         |
| surface     | oklch(0.96 0 0)                           | oklch(0.2 0 0)  | Callouts, figure plates, the footer                     |
| ink         | oklch(0.18 0 0)                           | oklch(0.95 0 0) | Text                                                    |
| muted       | oklch(0.45 0 0)                           | oklch(0.72 0 0) | Meta, captions                                          |
| rule        | oklch(0.88 0 0)                           | oklch(0.3 0 0)  | Hairlines                                               |
| signal      | oklch(0.18 0 0)                           | oklch(0.95 0 0) | Links, focus, primary button, series 1 (the strong one) |
| signal-soft | oklch(0.93 0 0)                           | oklch(0.28 0 0) | Selected states, the controller block                   |
| battery     | oklch(0.42 0 0) text, oklch(0.6 0 0) fill | oklch(0.78 0 0) | Awards, series 2 (the lighter one)                      |
| danger      | oklch(0.3 0 0)                            | oklch(0.88 0 0) | Errors, the Danger health state, always with text       |

`tests/contrast.test.ts` measures every text pair (4.5:1) and fills (3:1) in both themes. Two chart series are told apart by tone (ink against mid grey) and by label or direct value, not by hue. A state such as Danger always carries its word.

## 3. Typography

- Source Serif 4 (optical sizes) for headings, the statement and reading text; Geist for navigation, labels, captions and numbers (tabular figures). No web monospace font.
- Semantic scale: caption 14, ui 15, body 18, lead 21, title 24, h2 32, h1 36 to 52, display 44 to 76 (fluid). Body line height 1.6, headings 1.02 to 1.25, measure 68ch.
- Sentence case everywhere. No all-caps labels, no single accented word in a headline.

## 4. Layout

12 columns, 1200 px content, fluid 20 to 48 px gutter (`frame` utility). Sections open with the signal node and separate by space first. Radii 6 (controls), 10 (cards), 16 (panels). Cards use layered transparent shadows; borders only for structure (dividers, tables).

## 5. Motion (ADR 0010)

One language on every route, built from CSS, the Web Animations API, IntersectionObserver and native cross-document view transitions; no animation library is installed. Section entrances 300 to 550 ms, hover 150 to 250 ms, controls 120 to 200 ms, page transitions 160 to 300 ms, diagrams 0.7 to 1.8 s, the work graph at most 3 s, once. Transform and opacity only, ease-out curves, no loops, no scroll hijacking. Content is complete without JavaScript, with `prefers-reduced-motion: reduce`, in print and under automation; motion is an enhancement that always ends in the final state.

## 6. Rulings from the skills

| Source                                   | Rule kept                                                                                                                            | Rule overridden, and why                                                                                                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Anthropic frontend-design                | The hero opens with the subject (the thesis circuit), not a big-number stat block; no eyebrow above every heading; one bold element. | None.                                                                                                                                                                                     |
| Impeccable                               | Experience and Read modes; verify by looking at the rendered page; redesign replaces, it does not polish the old look.               | None.                                                                                                                                                                                     |
| tasteskill                               | Equal edges, one section per idea, quiet hover feedback, no carousels or timed tabs.                                                 | "No caption under any image": academic figures need numbered captions and sources (the brief wins). Photographs only when real ones exist; no stand-in stock for a researcher's own work. |
| unslop                                   | Direction lines above; quiet chrome, richness in one moment; 4 px grid; three text roles.                                            | None.                                                                                                                                                                                     |
| better-interface, design-review          | Accessibility before polish; links must look like links; `:focus-visible` rings; 44 px targets.                                      | None.                                                                                                                                                                                     |
| Vercel web-design and writing guidelines | Verb-first actions, link text that makes sense alone, sentence case.                                                                 | None.                                                                                                                                                                                     |

## 7. Do and don't

- Do derive every number from `src/data` (via `src/lib/facts.ts`); never type a figure into a template.
- Do give every figure a title, a description and a caption with its source.
- Don't add gradients, glows, emoji, middle-dot strings, spaced em dashes, arrows on links, or fade-ins on every section.
- Don't use inline `style` attributes (strict hash-based CSP) or `transition: all`.
