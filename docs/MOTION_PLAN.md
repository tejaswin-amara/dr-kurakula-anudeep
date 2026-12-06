# Plan: improve the animation across the whole site

Status: executed (see ADR 0012 and docs/MOTION_LIBS_MEASURED.md). Written 6 Dec 2026. Owner request: use the 12 listed animation repos, keep the graph animation, improve every animation on the site.

## Constraint that shapes the plan

ADR 0006 already adopted GSAP, Anime.js and Motion at the owner's request. ADR 0008 removed them after a real-browser measurement: Lighthouse sets `navigator.webdriver`, so it never showed the cost, but a desktop browser downloaded 136 KB of scroll libraries and 47 KB of Anime.js per page. This plan therefore treats the 12 repos as **sources of technique and, where a measurement says so, a small module**, not as a default dependency. Rule: a library enters only if it (a) is at most 6 KB gzip on the pages that load it, (b) loads after first paint, behind `canMove()`, (c) replaces code or enables something CSS and WAAPI cannot, and (d) leaves Lighthouse 100 on a run that does not hide `webdriver`. If ADR 0008 is changed, a new ADR says so.

## What each repo is good for here

| Repo                                                                | Verdict               | Use                                                                                                                                                                |
| ------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Emil Kowalski skills (12)                                           | Adopt as method       | Easing, duration and interruptibility rules; spring curves as CSS `linear()`; press and hover feedback                                                             |
| Animate.css (4)                                                     | Borrow ideas only     | Its keyframes are generic; we write our own tokens, zero bytes shipped                                                                                             |
| Motion (1)                                                          | Adopted (spring only) | ADR 0012: only the `spring` generator from `motion-dom` (1.9 KB gzip), lazy, behind `canMove()`; `animate`, `stagger` and the hybrid build stay out                |
| Anime.js (2)                                                        | Measure               | v4 modular build (`animate`, `stagger`, SVG draw); same rule                                                                                                       |
| tsParticles (11)                                                    | Measure for one use   | A one-shot burst on the "Granted" patent stamp; reject if heavier than a CSS burst                                                                                 |
| React Bits, Magic UI, Motion Primitives, Animate UI, SmoothUI (5-9) | Reference only        | React/Tailwind/shadcn components; the site is Astro with no React (ADR 0008). Port the idea (spotlight card, text reveal, marquee) as CSS where it earns its place |
| React Spring (3)                                                    | Reject                | React only                                                                                                                                                         |
| Remotion (10)                                                       | Reject for the page   | Video tool; could render a short hero loop video, not wanted (weight)                                                                                              |

## Work packages (parallel, then integrate)

- **M1. Craft pass, native (agent 1).** Audit every animation (about 135 `animation`/`transition` declarations, 4 workmap keyframes, scan sweep, count-up, flows, stamp, theme toggle, nav, link and button states). Introduce motion tokens (durations, easings, `linear()` springs) and apply them consistently; ease-out for entrances, short press feedback, interruptible transitions, no layout-property animation, `prefers-reduced-motion` respected everywhere. Add native cross-document view transitions between pages (`@view-transition`), hover/press polish, staggered section reveals with scroll-driven CSS. Keep the graph entrance, scan and trace exactly as they are, only retuning timing tokens if it reads better.
- **M2. Library bake-off (agent 2).** On a scratch branch only: measure `motion/mini`, Anime.js v4 and tsParticles bundles with the real-browser (non-webdriver) method, and test whether any of them replaces hand-written code or adds something native cannot (SVG path morph, spring physics on drag, particles). Report bytes, gzip, requests, TBT. No site change unless a candidate passes the rule above.
- **M3. Integration (me).** Merge M1, adopt M2 only if it passes, full gate (vitest, check, knip, size, build, full Playwright, Lighthouse with and without webdriver), before/after screen recordings via frame sampling, ADR, PR.

## Verification

Reduced motion, forced colours, print and no-JS render the final state; no layout shift (CLS under 0.01); inline JS stays under 15 KB; one stylesheet per page; interaction latency unchanged; all existing motion tests pass.

## Owner decisions

1. Are view transitions between pages wanted (a quick fade/slide of the content, header fixed)?
2. If a library passes the rule, accept an ADR amending 0008?
3. A particle burst on "Granted": yes or no?
