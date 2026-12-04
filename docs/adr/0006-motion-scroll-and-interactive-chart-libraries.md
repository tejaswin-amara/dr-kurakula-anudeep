# ADR 0006: Motion, Scroll and Interactive-Chart Libraries

- **Status:** Proposed (the GSAP licence needs a human decision; see Consequences)
- **Date:** 2026-12-03
- **Supersedes:** part of ADR 0004, decision 1 ("No chart code reaches the browser")

## Context

The owner asked for four libraries on the site: Anime.js, Lenis, GSAP and bklit-ui. Each does a different job here. The site has a strict CSP, a 15 KB inline-JS budget, WCAG 2.2.2 and 2.3.3 tests, and a rule that the static page is the default.

## Decision drivers

| Driver                                     | Target / measured                                                                                                                                                                                                     |
| :----------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WCAG 2.2.2 (pause), 2.3.3 (reduced motion) | Nothing loops: the figure flow plays once (about 3 s) and again on hover or focus; reduced motion gets the final state. Tested in `quality.spec.ts`, `diagrams-mini.spec.ts`, `scroll.spec.ts`, `live-chart.spec.ts`. |
| Strict CSP (no `style=` attributes)        | React islands are never server-rendered. Test: built page has no `style="`.                                                                                                                                           |
| First load                                 | Inline JS under 15 KB per page (`npm run size`). Heavy code loads on approach (bklit) or deferred (scroll).                                                                                                           |
| Licence                                    | MIT, ISC or an explicit decision.                                                                                                                                                                                     |

## Considered options

| Option                          | Pros                                                                                                                                                                                                                | Cons                                                                                                            | Reversal cost                  |
| :------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------- | :----------------------------- |
| Do nothing (CSS only)           | Zero JS, nothing to audit                                                                                                                                                                                           | No sequenced figure flow, no cross-browser trace, no hover chart                                                | none                           |
| One engine only (Anime.js)      | Smaller                                                                                                                                                                                                             | Owner asked for all four; Anime has no ScrollTrigger or smooth scroll                                           | low                            |
| **All four, each with one job** | Anime.js plays the figure flow once and on hover; Lenis smooths the wheel; GSAP drives Lenis's frame, scrubs the trace where CSS timelines are missing, and runs the count-up; bklit-ui gives one interactive chart | About 138 KB min of shared JS (GSAP, ScrollTrigger, Lenis) and 450 KB on the HESS page only (React, motion, d3) | low: each is behind one module |

## Decision outcome

Chosen: **all four, each with one job**, because the owner asked for them and each is isolated:

- `src/lib/miniflow.ts` (Anime.js, figures) and `src/lib/scroll.ts` (Lenis and GSAP) are single entry points.
- `src/lib/live-charts.ts` loads React and the vendored bklit-ui `BarChart` (`src/components/bklit/`, MIT, copied unmodified apart from import paths) only when the figure nears the viewport. The static SVG, legend and data table stay as the default and the fallback.
- Tailwind is scoped to the vendored folder (`src/styles/bklit.css`, `source(none)` plus one `@source`), with no preflight.
- `MotionConfig reducedMotion="user"` wraps the chart. Lenis runs only for a fine pointer without reduced motion; GSAP work sits in `gsap.matchMedia`.

## Consequences

- Positive: nothing loops, so no pause control is needed; trace works in Firefox; interactive tooltip chart.
- Negative / debt: JS weight rose (shared script about 138 KB min; 450 KB on one page when its chart loads); vendored bklit files must be re-synced by hand; `scan_motion.py` flags them under A001 because it checks per file, not per tree.
- **GSAP licence: REVIEW.** GSAP ships under GreenSock's "Standard no charge" licence, not an OSI licence. It is free for use on a site like this one, but it forbids building products that compete with GreenSock's visual-animation tools. The pipeline policy rates an unknown licence REVIEW, so the owner should confirm. Swap path: Anime.js can replace the count-up and, with a small scroll handler, the trace; Lenis would then use its own `autoRaf`.
- `CaseStudy.astro` keeps a window `scroll` listener (active-section links). Lenis scrolls the real page, so the listener still fires, and `scan_motion.py` A004 is a heuristic miss. Re-check if Lenis ever moves to a wrapper element.
- Follow-up: the deploy job in `ci.yml` has no `harden-runner`, because it holds the Cloudflare token and a third-party action there is the owner's call.

## Reversal plan

1. `npm uninstall gsap lenis`, delete `src/lib/scroll.ts` and its import in `BaseLayout.astro`, restore the CSS `countUp` (one function).
2. Delete `src/components/bklit/`, `EfficiencyBars.tsx`, `live-charts.ts`, `bklit.css`, the `live` slot in `Figure.astro`, then `npm uninstall react react-dom motion d3-scale d3-shape clsx tailwind-merge tailwindcss @tailwindcss/vite`.
3. Estimated cost: about an hour.

## Verification

`npm run verify`, `npm run knip`, `npm run size`, and the full Playwright suite. Re-check this ADR when GSAP's licence changes or at the next dependency review.
