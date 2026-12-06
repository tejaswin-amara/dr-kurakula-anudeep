# Plan: build on the "scanning" look and the original graph layout

Status: proposed, nothing implemented. Written 6 Dec 2026 after client feedback on the home hero (screenshot of the earlier build).

## What the client likes

1. **The instrument-panel feel**: dark teal panel, faint grid, cyan wires, a graph that reads like something being scanned.
2. **The original graph layout**: organic curved wires, a looser spread, thread nodes with halos, and most paper dots unlabelled so the field feels airy. The current layout (annealed place tables, every label shown, zero crossings) is tidier but denser and more diagrammatic.

Keep the corrections made since that screenshot: the credential line reads "Ph.D., BITS Pilani (2026). Formerly Junior Research Fellow on the DRDO-CARS project." (the screenshot still shows the superseded "Former Research Associate" wording), and the theme toggle, 44 px targets and forced-colours rules stay.

## Findings that shape the plan

- The original layout is **deterministic**: `src/lib/workgraph.ts` at commit `8b11363` ran `d3-force` with an LCG seed of 7 and a gentle curve per wire. Its exact node positions can be regenerated in a scratch checkout and committed as a place table, exactly as the current layout is. No runtime layout code and no `d3-force` dependency come back.
- The site already has the pieces of a scan language: `.scope-panel` grid, the scroll-drawn signal trace with a bright head, node flashes (`is-hit`), probe readouts, the ground symbol flash. What is missing is one **scan sweep** that ties them together.
- ADR 0008 bans animation engines. Everything below uses CSS, scroll-driven CSS animations and the Web Animations API, behind the existing `canMove()` guard.

## Phase S0: choose the layout (decision, small)

Produce three screenshots of the home hero at 1440 and 390 px and let the client pick:

- **A. Original, exact.** Regenerate the `8b11363` positions and curves. Most faithful. Known cost: a few wire crossings and label/wire overlaps (the metrics in `src/lib/workgraph-metrics.ts` will say how many).
- **B. Original, cleaned (recommended).** Start the annealer (`scripts/anneal-workgraph.ts`) from the original positions with a penalty for moving a node far from its original spot, and keep curved wires. Looks like A, with the label and crossing defects removed.
- **C. Current.** For reference.

Labels: keep thread titles always on; show paper and method labels on hover or focus and in the "Connections as a list" fallback, as in the original (an option, default on for B). Reading order and the keyboard model do not change.

## Phase S1: the scan (motion, the main build)

One idea, used sparingly:

1. **Entrance sweep.** A single 1 px cyan scan line crosses the panel left to right once (about 1.2 s, WAAPI, `transform` only). Each node and wire lights as the line passes it: delay = x / width times 1.2 s, computed from the committed positions, so the sweep and the layout cannot drift apart. This replaces the current uniform entrance.
2. **Readout.** A small monospace caption under the graph, built from the data and never typed twice: "SCAN COMPLETE, 29 nodes, 31 links" (counts from the graph, not hard-coded).
3. **Idle sweep (optional, owner decision).** One slow sweep every 10 to 12 s while the panel is in view, fine pointer only, paused when the tab is hidden, off for reduced motion and data saver.
4. **Scope cursor (optional).** On a fine pointer, faint crosshair lines follow the pointer inside the panel and the nearest node's neighbours light, extending the existing neighbour highlight. Never on touch.
5. **Other pages.** The same sweep plays once across each interior page head (title panel), so the whole site shares one signature, as DESIGN.md intends ("one choreographed moment per page plus the trace").

Rules: no layout shift (CLS stays 0); final state is the static SVG with no JS; reduced motion shows the finished graph; print and forced colours unaffected; the sweep never blocks input.

## Phase S2: tools and references (only where they earn their place)

| Candidate                                                                   | Use                                                                         | Decision                                                                             |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Context7                                                                    | Confirm WAAPI, `animation-timeline` and `scrollend` behaviour before coding | Use                                                                                  |
| Playwright, axe, Lighthouse, Chrome DevTools MCP                            | Frame and INP traces of the sweep; regression tests                         | Use (already in repo)                                                                |
| impeccable, taste-skill, emilkowalski/skills, ui-ux-pro-max                 | Design critique checklists for timing, easing and restraint                 | Use as review input, no runtime code                                                 |
| Lenis                                                                       | Already deferred and guarded                                                | Keep                                                                                 |
| Lightning CSS (via Astro/Vite `css.transformer`)                            | Smaller CSS                                                                 | Measure; adopt only if it saves at least 5% and the one-stylesheet test still passes |
| Satori                                                                      | Build-time `og.png` that shows the chosen graph                             | Optional, dev dependency only                                                        |
| GSAP, Motion, Anime.js, Three.js, tsParticles, ShaderGradient, Rive, Lottie | Scan or particle effects                                                    | Reject: ADR 0008, startup cost, and WebGL would hurt the "precise instrument" tone   |
| xyflow, tldraw, Excalidraw, Mermaid, D2                                     | Graph rendering                                                             | Reject: the custom SVG is read-only and ships no layout code                         |
| Storybook, Style Dictionary, frameworks, UI kits                            | n/a                                                                         | Reject: no problem to solve                                                          |

## Phase S3: verification and budgets

- Unit: `workgraph-metrics` thresholds for the chosen layout (crossings, minimum dot gap, label gap), position table checksum, sweep delays monotonic in x.
- Browser (real motion, `webdriver` forced false): the sweep animations are finite and end in the final state; no console errors; CLS 0; reduced motion, no JS, print and forced colours show the finished graph.
- Budgets unchanged: inline JS at most 15 KB (`npm run size`), one stylesheet per page, Lighthouse 100, Playwright suite green. Real-device INP and LCP are measured by the owner after the Vercel deploy (not measurable from the CI container).
- Screenshot review at 320, 390, 768, 1440 and 1920, light and dark.

## Owner decisions needed

1. Layout A, B or C (recommended: B).
2. Idle sweep: yes or no (recommended: no, entrance only, plus hover trace).
3. Scope cursor: yes or no (recommended: yes on fine pointers).
4. Paper and method labels: all shown, or on hover and focus like the original.
5. Sweep on interior page heads: yes or no.

## Order of work

S0 screenshots, then the choice. S1.1 and S1.2 (one PR). S1.5 (one PR). S1.3 and S1.4 only if chosen. S2 measurements run alongside. Each PR carries its tests and a before and after screenshot.
