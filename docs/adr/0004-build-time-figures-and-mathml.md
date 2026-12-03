# ADR 0004: Build-Time Charts, MathML Equations and Astro 6 Pin

- **Status:** Accepted
- **Date:** 2026-12-02

> **Update (2 Dec 2026):** The Astro 6 pin in the title is superseded. The project runs Astro 7.4.x, and `package.json` requires Node 22.23.4 or later.

## Context

The doctoral and Digital Twin pages need result charts and a few equations. Options considered: (1) client chart and math libraries, (2) build-time SVG and MathML, (3) hand-drawn static images. Astro 7 (June 2026) replaced the remark/rehype Markdown pipeline with Sätteri, so remark-math and rehype-katex need extra setup there.

## Decision

1. Render charts to static SVG at build time with Observable Plot and linkedom (`src/lib/charts.ts`). No chart code reaches the browser.
2. Render equations with KaTeX in `output: "mathml"` mode inside an Astro component (`Equation.astro`). No KaTeX CSS or fonts are shipped, and no Markdown plugin is involved.
3. Every figure has a `role="img"` label, a caption, a source line and a collapsible data table.
4. All plotted values live in `src/data/results.json` and are pinned by tests against the revised thesis.
5. Stay on Astro `^6`. A move to Astro 7 needs a rendered-output regression check first.
6. Self-host two font families through Fontsource (OFL-1.1), which fits the `font-src 'self'` CSP.

## Consequences

- Client JS stays at the publications filter only (budget 15 KB).
- Equations rely on browser MathML support; the page text states each equation's meaning in words.
- Chart colours come from CSS variables, so dark mode works without extra code.
- Adding a chart means adding data to `results.json`, a function in `charts.ts` and a test.
