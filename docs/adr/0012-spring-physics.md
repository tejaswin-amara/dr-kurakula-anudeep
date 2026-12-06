# ADR 0012: Spring physics from motion-dom, lazy

- **Status:** Accepted
- **Date:** 2026-12-06
- **Amends:** ADR 0008 (startup weight, and motion without libraries)

## Context

ADR 0008 removed every animation engine after a real-browser measurement showed that GSAP, Anime.js
and `motion` cost 100 KB or more that Lighthouse never saw, because Lighthouse sets `navigator.webdriver`.
Since then the site has used CSS and the Web Animations API only. Three things stay out of reach for
those: a spring that keeps the pointer's velocity when it is released (a CSS easing is fixed before the
pointer lifts), real particle physics (gravity and drag sampled step by step), and a tilt that follows
the pointer and settles with overshoot. The owner chose, explicitly, the best result over the cheapest.

`docs/MOTION_LIBS_MEASURED.md` measured the candidates in a browser that does not hide `webdriver`:
`motion/mini` with `spring` and `stagger` is 5.0 to 5.7 KB gzip, and every other engine is 16 to 41 KB.

## Decision

1. **Allowed:** the spring generator (`spring`), and if ever needed `stagger` and `motion/mini`'s
   `animate`, from `motion-dom` (a direct dependency, exact version) and `motion`. **Not allowed, still:** GSAP,
   Anime.js, the hybrid `motion` entry (30 KB), React, tsParticles (41 KB), any eager load.
2. **One lazy chunk,** `src/lib/physics.ts`. `initMotion()` requests it with a dynamic import, after load
   and idle, behind `canMove()` (so never for `webdriver`, reduced motion, or without IntersectionObserver),
   and only on a page that has an element that uses it: the Granted stamp, patent cards, publication rows or a
   primary button. Tilt and press also need a fine pointer; the burst is skipped in forced colours and print.
   Never in the inline script, never on other pages.
3. **Only `spring` is imported.** `motion/mini`'s `animate` is not: `spring(...).toString()` already gives
   the exact curve as a CSS `linear()` easing and a duration, and `element.animate` runs it on the
   compositor. That keeps the chunk at about 4.2 KB gzip, 1.9 KB of it the spring generator, inside the
   6 KB rule. The `motion` package is therefore not a dependency (knip would flag it).
4. **What plays:** the Granted stamp lands on a velocity spring and throws 18 particles (seeded, launch,
   gravity, drag, sampled into WAAPI keyframes, removed after about 1 s); patent cards and publication rows
   tilt and drift toward a fine pointer on a velocity-keeping spring (max 4 deg and 5 px, `will-change` only
   while interacting) and settle with overshoot; primary buttons press to 0.96 and release from the speed
   the press had reached. CSS springs (`--ease-spring`, `--ease-spring-bounce`, generated with the same
   generator) ease the theme icon, the nav underline and pip, table row entrances and diagram marks.
5. Everything stays transform and opacity, set by CSSOM or WAAPI (no inline style attribute strings), and
   ends in the element's natural styles. The CSS lift and press stand down only once the chunk has marked
   an element (`ph-tilt`, `ph-press`, `ph-own`), so the page is complete without it.

## Spring tokens

`--ease-spring-bounce` is `spring({ keyframes: [0, 1], stiffness: 600, damping: 19 }).toString()` from
`motion-dom` (700 ms, 25% overshoot). `--ease-spring` is stiffness 260, damping 24 (3% overshoot).

## Consequences

- Positive: real physics where CSS cannot do it, at 4.2 KB gzip and one request, on the pages that use it.
- Negative: one more dependency (`motion-dom`, exact pin, which Renovate keeps current) and one chunk to
  keep out of the startup path. `tests/physics.spec.ts` and `tests/physics.test.ts` pin the loading rules.

## Reversal

Delete `src/lib/physics.ts`, the `loadPhysics()` call in `motion.ts`, the `ph-*` rules in `global.css`
and the `motion-dom` dependency. The CSS lift, press and stamp landing remain as the fallback.
