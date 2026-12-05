# ADR 0007: v2 editorial redesign ("Research journal with a signal line")

- **Status:** Accepted (owner approved the rebuild plan, `docs/REBUILD_PLAN.md`)
- **Date:** 2026-12-05
- **Supersedes:** ADR 0005 ("The Schematic"); the motion parts of ADR 0006

## Context

The Schematic design is accurate and accessible, but the home page has no single focal point, more than twenty motion moments compete with reading, the custom CSS has grown to about 3,600 lines across nine sheets, and two factual errors reached the hero (a "Research Associate" title that appears in no record, and a paper count that includes hidden and unpublished papers).

## Decision

Rebuild the visual layer, templates and information architecture as a light, paper-first, serif-led editorial design with a first-class dark mode:

- Tailwind CSS v4 with design tokens in `src/styles/tokens.css` is the one styling system for Astro components and React islands. Variants are defined once in `src/design/recipes.ts` (class-variance-authority).
- Source Serif 4 (display and reading) with Geist (interface and data); Latin subsets only; no web monospace font.
- One signature: a fine signal line and the battery and supercapacitor symbol pair. Figures and results are the visuals.
- Motion budget: one hero moment, one-shot figure entrances, CSS state transitions. GSAP, Lenis, the scroll-drawn trace, count-ups and the interactive bklit chart are removed.
- Numbers on the page are derived from `src/data/*.json`; counts include only listed, published papers.

## Kept

Astro static output, all data files, build-time Observable Plot charts and KaTeX MathML, the strict hash-based CSP, the PII boundary, the admin, and the data, PII, SEO and CSP tests.

## Consequences

- The motion-specific Playwright specs are retired with their subjects and replaced by smaller ones (finished state, once only, within 5 s).
- During the rebuild, legacy pages keep `BaseLayout.astro` and `global.css`; rebuilt pages use `SiteLayout.astro` and `site.css`. The legacy files are deleted when the last page moves.

## Reversal

Revert the redesign PRs; the data layer is unchanged, so the old templates still build.
