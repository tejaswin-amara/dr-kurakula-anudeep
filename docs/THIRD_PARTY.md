# Third-party sources

## Code and assets shipped with the site

| Package                                          | Licence    | Use                       |
| ------------------------------------------------ | ---------- | ------------------------- |
| Source Serif 4, Geist (via @fontsource-variable) | OFL-1.1    | Web fonts, Latin subsets  |
| Lucide (`@lucide/astro`)                         | ISC        | Interface icons           |
| class-variance-authority                         | Apache-2.0 | Shared component variants |
| Tailwind CSS                                     | MIT        | Styling                   |

## Design guidance consulted (ideas only, no text or code copied)

Read from their GitHub repositories during the v2 rebuild; the rulings taken from each are in `DESIGN.md` section 6.

- anthropics/skills, `frontend-design`
- pbakaus/impeccable (Apache-2.0)
- Leonxlnx/taste-skill
- heydamir/unslop (CC BY 4.0, Damir Sokolovsky); the five-line direction format in `DESIGN.md` follows it
- jakubkrehel/skills (`better-interface`, `state-machine`, `break`, `better-typography`, `better-motion`)
- vercel-labs/agent-skills (`web-design-guidelines`, `writing-guidelines`)
- thedaviddias/Front-End-Checklist (launch gate, Phase 7)
- VoltAgent/awesome-design-md (DESIGN.md structure)

## Dev-time tooling (not shipped)

- **Graphify** (`graphifyy`, Apache-2.0, https://github.com/Graphify-Labs/graphify): `npm run graph:build` runs `scripts/graphify/build.py` through `uv` to cluster the work graph (Leiden communities, hub degree) into `src/data/work-graph.json`. `npm run graph:update` regenerates the input first. Needs `uv`; the site build only reads the committed JSON, and `tests/work-graph-sync.test.ts` fails if it drifts from the content.
- **unslop** by Damir Sokolovsky ([@heydamir](https://x.com/heydamir), CC BY 4.0, https://github.com/heydamir/unslop): its checklist of signs of AI-looking UI was used for a 5 Dec 2026 audit of the site (gradients, glows, emoji, uppercase labels, hype copy, arbitrary spacing, motion). The audit found none of them; no unslop text or code is shipped.
- **Motion and design resources reviewed, none installed** (5 Dec 2026): Motion, Anime.js, React Spring, React Bits, Magic UI, Motion Primitives, Animate UI, SmoothUI, Animate.css, tsParticles and Remotion were weighed in ADR 0010 (site-wide motion). The platform (CSS, Web Animations API, IntersectionObserver, view transitions) meets the need, so no package, licence or bundle weight is added. Emil Kowalski's motion principles (ease-out, restraint, transform and opacity) were used as guidance only.
