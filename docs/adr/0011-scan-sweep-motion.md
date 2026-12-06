# ADR 0011: The scan sweep

- **Status:** Accepted
- **Date:** 2026-12-06
- **Builds on:** ADR 0008 (motion without an engine), `docs/SCAN_AESTHETIC_PLAN.md` (Phase S1)

## Context

The client likes the site looking as if it is being scanned. The home map entered with a uniform
ring-by-ring settle (about 1.2 s), and every first scope panel had a separate vertical CSS "power-on"
wash. Two unrelated scans, neither tied to the layout.

## Decision

1. **One scan, one file.** `src/lib/scan.ts`, called from `initMotion()` behind `canMove()`, in the same
   shared motion module. CSS and the Web Animations API only; no animation library (ADR 0008).
2. **Entrance sweep.** A 1 px cyan line (`.scan-line`, `translateX` only, `pointer-events: none`,
   `aria-hidden`) crosses the work map once in 1.2 s. Each node's delay is its x over the viewBox width times
   1.2 s, and each wire draws in step with the line from its left end. The positions are read from the
   rendered nodes (`translate` in the SVG), so any layout table works unchanged and the sweep cannot drift
   from the drawing. Animations use `fill: backwards` only and the line is removed when it ends, so the
   final state is the static SVG. The old vertical wash (`scope-scan`) is removed.
3. **Readout.** "Scan complete, N nodes, M links" is rendered at build time from each variant's graph
   (the phone map counts its own). It is in the static HTML. It is `aria-hidden` because the SVG's
   label already states the item count and the caption only decorates the scan. It fades in after the sweep.
4. **Scope cursor.** On a fine pointer without reduced motion, two hairlines follow the pointer inside the
   map and the nearest node lights its neighbours via a `wmscope` event that the map's own script turns into
   the existing highlight (quietly: no ring breath, no dash). The move handler stores coordinates only; one
   animation frame per burst reads nothing from layout (the box is measured on enter, scroll and resize).
   No touch.
5. **Page heads.** The same line crosses each `.page-head` once in 1.1 s.

## Rules

No idle loop, no replay, no pause control needed (finite, under 2 s). Skipped under reduced motion,
automation, forced colours and print; a pointer or focus entering the map finishes the sweep at once. No
layout shift: every added element is absolutely positioned and animated by transform or opacity.

## Consequences

- The motion chunk grows by about 5 KB raw (about 2 KB gzip); the home page's inline script shrinks, because
  the entrance code moved out of `WorkGraph.astro`.
- The hold that keeps the map from flashing finished now lifts when the motion module runs (or after 1.6 s).
- An idle sweep (plan item S1.3) is not built; add it only on an explicit owner decision.

## Reversal

Remove `scan.ts`, its call in `motion.ts`, the `.scan-line`, `.wm-scan`, `.wm-scope` and `.wm-readout` CSS and
the readout markup; restore the earlier entrance from git history.
