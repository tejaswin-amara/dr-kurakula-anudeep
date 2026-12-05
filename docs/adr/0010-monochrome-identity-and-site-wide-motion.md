# ADR 0010: Monochrome identity and site-wide motion

- **Status:** Proposed (the owner asked for this direction on 5 Dec 2026; approval is not yet recorded)
- **Date:** 2026-12-05
- **Supersedes:** the colour roles (the teal signal and the amber battery) and the motion budget of ADR 0007

## Context

ADR 0007 gave the site one teal accent, one amber, and a budget of one hero moment per page. The home graph later added two more hues. The owner finds the result cluttered and asked for a quiet black-and-white identity with considered motion on every route.

## Decision

1. **Colour.** All interface tokens have zero chroma, in light and dark (DESIGN.md section 2). Token names stay so components follow without churn. Hierarchy uses size, weight, serif against sans, line weight, dash pattern, shape, tone and space. The work graph keeps its four Graphify territories, told apart by tone and by the labelled hub in each. Photographs keep their colour.
2. **Motion.** One motion language on every public route: page and section entrances, diagram and graph choreography, micro-interactions, native view transitions. Implemented with CSS, the Web Animations API and IntersectionObserver. No animation library is added.
3. **Safety rails unchanged.** Static-first, content complete without JavaScript, `prefers-reduced-motion`, print and automation show the final state, no loops, transform and opacity only, inline JS at most 15 KB per page, strict hash CSP.

## Alternatives considered

| Option                                                    | Verdict                                                                                                                                                                                 |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Motion (`motion`) for DOM and SVG                         | Capable, adds weight and a dependency; the needs here (one-shot entrances, path drawing, view transitions) are met by the platform. Revisit if a gesture or layout animation is wanted. |
| Anime.js                                                  | Same reasoning; no timeline need that WAAPI cannot meet.                                                                                                                                |
| React Spring, React Bits, Magic UI, tsParticles, Remotion | Rejected for the Astro pages: React-only, WebGL or particle effects, or video tooling. Not needed.                                                                                      |
| Keep ADR 0007 colour, trim the graph only                 | Does not meet the request.                                                                                                                                                              |

## Consequences

- Two chart series differ by tone only, so every series also carries a direct label or value; a state word always accompanies a grey state.
- A tinted-white or tinted-black identity was considered and rejected: the request is for black and white.
- Motion adds some CSS and a small shared script; the measured inline-JS budget stays under 15 KB (see `docs/PR_EVIDENCE.md`).

## Reversal

Revert the redesign PR. Tokens are the single source of colour, so restoring the v2 values in `src/styles/tokens.css` restores the previous palette, and `motion.css` and `src/lib/motion.ts` can be removed without touching content.
