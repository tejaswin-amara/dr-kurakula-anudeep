# Motion library bake-off (package M2), measured

Status: measurement only, no site change. Measured 6 Dec 2026 on branch `exp/motion-libs`. Rule under test is in `docs/MOTION_PLAN.md` and ADR 0008: at most 6 KB gzip on pages that load it, loaded after first paint behind `canMove()`, replaces code or enables what CSS and WAAPI cannot, Lighthouse unaffected on a run that does not hide `navigator.webdriver`.

## Method

- Packages installed in a scratch directory outside the repo (not in the shared `node_modules`): `motion@15.0.1`, `animejs@5.0.0` (the current release is v5, not v4; the names used here, `animate`, `stagger`, `spring`, `svg.createDrawable`, `svg.morphTo`, are the same), `@tsparticles/confetti@4.6.0`, `@tsparticles/engine@4.6.0`.
- Bundled with esbuild 0.28 (`--bundle --minify --format=esm --target=es2022`, tree shaking on). gzip is `zlib` level 9. Brotli is shown as a guide only.
- Context7 was not authorised in this session, so the API was read from the packages themselves (README, `.d.ts`, source) and then run in a browser. Nothing below rests on memory of the API.
- Page load: the built home page (`dist/index.html`) is the baseline. Three copies add one prototype each: a 220-byte module loader (waits for `load`, then `requestIdleCallback`, behind the same `canMove()` test as `motion.ts`) and the demo bundle, plus one 1 KB stylesheet. The page keeps the site's real CSP meta tag, so a library that needs `unsafe-inline` or `unsafe-eval` would show as a console error. None did.
- Real Chromium (`/opt/pw-browsers/chromium`) launched with `--disable-blink-features=AutomationControlled`, so `navigator.webdriver` is `false` (checked on every run). A small server gzips text. 5 fresh contexts per page, median shown. TBT is the sum of `longtask` time above 50 ms from page start to 2.5 s after `load`, with the demo already running. Row "4x" uses a 4x CPU throttle.
- Not run: Lighthouse. It sets `webdriver`, so a module behind `canMove()` never loads there and the score cannot move. The non-webdriver TBT below is the real check.

## Bytes of the exact entry points

| Entry point (import)                                                                                            | min bytes | gzip bytes | brotli | Notes                                                                                                  |
| --------------------------------------------------------------------------------------------------------------- | --------: | ---------: | -----: | ------------------------------------------------------------------------------------------------------ |
| `import { animate } from "motion/mini"`                                                                         |     8,591 |  **3,292** |  3,016 | WAAPI-backed. Passes the 6 KB gate.                                                                    |
| `animate` from `motion/mini` + `spring` from `motion-dom`                                                       |    12,352 |  **4,987** |  4,567 | Mini rejects `type: "spring"` as a string, so the generator function is imported and passed.           |
| `animate` from `motion/mini` + `stagger` from `motion-dom`                                                      |    10,012 |  **4,037** |  3,699 | `stagger` is not exported by `motion/mini`.                                                            |
| `animate` + `stagger` + `spring` (mini + `motion-dom`)                                                          |    13,756 |  **5,708** |  5,232 | The largest set that passes. Used by the prototype.                                                    |
| `import { animate } from "motion"` (hybrid)                                                                     |    78,033 | **29,538** |        | Fails by 5x. `animate, stagger, spring` from `motion`: 78,627 / 29,849.                                |
| `import { animate, stagger } from "animejs"`                                                                    |    40,524 | **16,490** | 14,939 | `animate` alone is 36,274 / 14,507: the engine is not tree-shakable. Fails by 2.7x.                    |
| `animate, stagger, spring, svg.createDrawable, svg.morphTo` from `animejs`                                      |    46,796 | **18,880** | 17,047 | Sub-path imports (`animejs/svg` etc.) are no smaller: 45,863 / 18,472.                                 |
| `animate` + `svg.morphTo` only                                                                                  |    39,370 | **15,779** |        | `createDrawable` alone is the same size.                                                               |
| `waapi.animate` from `animejs`                                                                                  |    11,812 |  **5,189** |  4,729 | Passes the size gate, but is a WAAPI wrapper with no morph, no draw and no spring that CSS lacks.      |
| `import { confetti } from "@tsparticles/confetti"` (esm, the `/lazy` entry is byte-identical after bundling)    |   133,867 | **41,271** | 36,023 | The bundle pulls in basic, emitters, motion, seven shapes and five updaters. Fails by 7x.              |
| `tsParticles` from `@tsparticles/engine` alone (no shapes, no emitter, so no confetti yet)                      |    69,136 | **22,916** | 20,393 | Even the bare engine is 3.8x the budget.                                                               |
| Site today: `motion.ts` + `inview.ts` + `scan.ts`, bundled (without the Lenis chunk, 22,482 / 6,395 raw / gzip) |    11,205 |  **4,157** |        | `motion.ts` 5,017 / 2,108, `scan.ts` 5,004 / 2,016, `inview.ts` 1,548 / 793, each minified on its own. |
| CSS `linear()` spring, 25 points, bounce about 0.4 (no JavaScript)                                              |       171 |  about 130 |        | Generated by the damped-spring formula, peak 1.25. Cannot take a release velocity.                     |

Hand-written motion code is 4.2 KB gzip for everything the site animates. `motion/mini` alone (3.3 KB) is almost that size, so no candidate replaces code: whatever is adopted is additive.

## Page load with a prototype (non-webdriver Chromium, gzip, median of 5)

Baseline is the built home page. "Late" is the demo bundle fetched after `load` and idle. Request count includes the page, its stylesheet, fonts and scripts; prototypes add 3 (loader, demo bundle, `proto.css`). In a real adoption the loader is inline in `motion.ts` and the stylesheet is the existing one, so the real cost is +1 request.

| Page                             | Requests | Transfer KB | JS KB | Late JS KB | TBT ms (1x) | TBT ms (4x CPU), runs   | Demo ran | Console errors |
| -------------------------------- | -------: | ----------: | ----: | ---------: | ----------: | ----------------------- | -------- | -------------- |
| Baseline home                    |        7 |       114.9 |  11.1 |          0 |           0 | 51 (15, 51, 76, 97, 34) | n/a      | 0              |
| + motion/mini + spring + stagger |       10 |       122.3 |  18.1 |        6.5 |           0 | 29 (75, 23, 29, 11, 79) | yes      | 0              |
| + Anime.js (full set)            |       10 |       135.1 |  30.8 |       19.3 |           0 | 17 (15, 35, 17, 16, 35) | yes      | 0              |
| + tsParticles confetti           |       10 |       156.7 |  52.4 |       40.8 |           0 | 35 (50, 86, 35, 29, 32) | yes      | 0              |

Reading: transfer rises by exactly the bundle size (6.5, 19.3 and 40.8 KB late). TBT differences are inside the run-to-run noise of the baseline itself (15 to 97 ms at 4x), because every bundle loads after `load` in an idle callback, so none touches first paint or input. The cost is bytes and requests, not main-thread blocking. The 6 KB gate is therefore the deciding measure, and only one candidate passes it.

## Behaviour of the prototypes (what the site cannot do natively)

Run in the same browser, from `proto-*.html`. Evidence is from the real page, not a mock.

1. **Motion mini: spring that keeps pointer velocity.** A card is dragged 96 px and released at about 1,000 px/s. `animate(card, { transform: [...] }, { type: spring, velocity, stiffness: 220, damping: 12 })` returned the card to 0 with an overshoot to -24.9 px and settled at 0 over 90 sampled frames. The animation is one WAAPI animation (`getAnimations().length === 1`) whose easing is a generated `linear(0 0%, 0.0137 1.45%, ...)`, so it runs on the compositor like hand-written WAAPI. The same API drove a theme-toggle icon (`rotate` + `scale` with `bounce: 0.45`) and a spring stagger of five chips (`delay: stagger(0.06)`). CSS `linear()` can reproduce the curve of the first two but not the release velocity, since a CSS easing is fixed before the pointer lifts.
2. **Anime.js v5: SVG path morph and draw.** A single `<path>` morphed battery to chip to capacitor with `animate("#px-a", { d: svg.morphTo("#px-b"), ease: spring({ bounce: 0.4 }) })` (the `d` attribute changed on each click, and the paths have different command counts, which Anime resamples). `svg.createDrawable` plus `draw: ["0 0", "0 1"]` drew a wire, ending at `stroke-dasharray: 1000 0`. Both are main-thread JavaScript, so they run on the frame loop, not on the compositor. This is the only candidate that does something native CSS cannot (a morph between paths of different structure), but it costs 15.8 to 18.9 KB gzip. Native CSS `d: path()` interpolation covers paths with the same command structure in Chromium and Firefox; it was not tested here, and Safari support must be checked before relying on it.
3. **tsParticles confetti: one-shot burst.** Clicking a "GRANTED" stamp fired 60 particles. It worked, with no CSP error. It creates one full-viewport 1280x800 `<canvas>` that stayed in the DOM 3.5 s after the burst, so a real use needs `confetti.reset()` or removal. This is 41 KB gzip for a 1.5 s effect.

## Verdicts

| Candidate                                       | Gate 6 KB gzip                    | Replaces code or enables something CSS/WAAPI cannot                                                                                                     | Verdict                                                                                                                     |
| ----------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| (a) `motion/mini` (+ `spring`, `stagger`)       | Pass: 3.3 / 5.0 / 5.7 KB          | Enables spring with release velocity (WAAPI cannot compute it)                                                                                          | **Adopt only for a feature that needs velocity.** Reject for the current site: no page has a drag or flick.                 |
| (a') `motion` hybrid                            | Fail: 29.5 KB                     | Same, plus layout and scroll tools the site does not use                                                                                                | **Reject.**                                                                                                                 |
| (b) Anime.js v5 (`animate`, `stagger`, `svg.*`) | Fail: 16.5 to 18.9 KB             | Path morph and draw, not otherwise doable natively with different structures                                                                            | **Reject.** For the three-icon morph, draw the icons with the same command structure and use CSS `d`, or snap between them. |
| (b') `waapi.animate` from Anime.js              | Pass: 5.2 KB                      | No. It wraps WAAPI.                                                                                                                                     | **Reject.** Duplicates `motion/mini` at larger size.                                                                        |
| (c) tsParticles confetti                        | Fail: 41.3 KB (engine alone 22.9) | A burst is possible, but a CSS burst of 12 to 20 absolutely positioned pieces on `@keyframes` does the one-shot at a few hundred bytes (not built here) | **Reject.**                                                                                                                 |

The "adopt only for velocity" row is the one decision left to the owner. If the answer to "do we want a draggable or flickable element" is no, nothing here is adopted and M1's `linear()` springs cover every non-interactive spring.

### Exact import and plug-in point if (a) is approved

In `src/lib/motion.ts`, inside `initMotion()` after the `canMove()` return, and never at module top level:

```ts
// loaded only for a visitor who can move, after load, idle
const { animate } = await import("motion/mini");
const { spring } = await import("motion-dom"); // 5.0 KB gzip together; add `stagger` for 5.7 KB
```

Call `animate(el, { transform: [from, to] }, { type: spring, velocity, bounce: 0.4, duration: 0.6 })`. Pass the generator `spring`, not the string `"spring"` (mini throws on the string). Requirements to add with it: `motion-dom` must be a direct dependency (it is a transitive one of `motion`; `knip` will flag the import otherwise), an ADR amending 0008, and a Playwright test that the animation is skipped when `canMove()` is false. Expected cost: +1 request, +5 to 6 KB gzip, only on pages that contain the interactive element.

## Repos actually inspected

Of the 12 listed repositories, three were inspected, through their published npm packages (README, type definitions and source, and by running them above):

- **Motion** (`motion@15.0.1`, which re-exports `framer-motion` and `motion-dom`): inspected and measured.
- **Anime.js** (`animejs@5.0.0`): inspected and measured.
- **tsParticles** (`@tsparticles/confetti@4.6.0`, `@tsparticles/engine@4.6.0`): inspected and measured.

Not inspected in this task (no source was opened, so their verdicts in `MOTION_PLAN.md` are the plan's, not confirmed here): react-spring, animate.css, react-bits, magic-ui, motion-primitives, animate-ui, smoothui, remotion, emilkowalski/skills.

## Idea worth porting as plain CSS

Springs as `linear()`. Measured above: 171 bytes of CSS gives a 25-point damped spring with 25 percent overshoot, with no JavaScript and no request. Put two or three as tokens (`--spring-soft`, `--spring-bouncy`, `--spring-snappy`) generated once with the damped-spring formula (or Motion's `generateLinearEasing`, exported from `motion-dom`) and use them for the theme toggle, button press and card hover, where an interruptible CSS transition is enough. The browser retargets a transition from its current value, which gives most of the "feels physical" result; only a pointer-velocity handoff needs JavaScript. Wrap in `@supports (transition-timing-function: linear(0, 1))` with a cubic-bezier fallback.
