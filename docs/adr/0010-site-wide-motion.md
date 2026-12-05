# ADR 0010: Site-wide motion

- **Status:** Proposed (the owner asked for this on 5 Dec 2026; approval is not yet recorded)
- **Date:** 2026-12-05
- **Supersedes:** the motion budget of ADR 0007 (one hero moment per page)

## Context

ADR 0007 limited motion to one hero moment, one-shot figure entrances and CSS state changes. The owner asked for a coherent animated experience on every route. The same request first asked for a black-and-white identity; the owner then withdrew that part and asked to keep the existing colours, so the colour roles of ADR 0007 and `DESIGN.md` section 2 are unchanged.

## Decision

One motion language on every public route: page and section entrances, diagram and graph choreography, micro-interactions and native view transitions. It is built with CSS, the Web Animations API and IntersectionObserver. No animation library is added.

Rails kept from ADR 0007: static-first, content complete without JavaScript, `prefers-reduced-motion`, print and automation show the final state, no loops, transform and opacity only, inline JS at most 15 KB per page, strict hash CSP.

## Alternatives considered

| Option                                                    | Verdict                                                                                                                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Motion (`motion`) for DOM and SVG                         | Capable, but adds a dependency and weight; one-shot entrances, path drawing and view transitions are met by the platform. Revisit for gestures or layout animation. |
| Anime.js                                                  | Same reasoning; no timeline need that the Web Animations API cannot meet.                                                                                           |
| React Spring, React Bits, Magic UI, tsParticles, Remotion | Rejected for the Astro pages: React-only, WebGL or particle effects, or video tooling.                                                                              |
| Keep ADR 0007's budget                                    | Does not meet the request.                                                                                                                                          |

## Consequences

- Some added CSS (`src/styles/motion.css`) and a small shared script; inline JS stays under 15 KB per page (measured in `docs/PR_EVIDENCE.md`).
- More states to test: normal, reduced motion, no JavaScript, print, rapid navigation.

## Reversal

Revert the motion PR. `motion.css` and `src/lib/motion.ts` can be removed without touching content or colour.
