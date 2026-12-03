# Design contract

Single source of truth for the visual system. Tokens live in `src/styles/global.css`.

## Character

An instrument and a paper. The home page opens on an oscilloscope screen: a dark teal panel whose battery (amber) and supercapacitor (cyan) traces draw in once on load, illustrating the thesis idea that the supercapacitor absorbs fast load steps. Everything else is quiet: serif text on cool lab paper, one teal accent.

## Tokens

| Token             | Light   | Dark    | Use                                               |
| ----------------- | ------- | ------- | ------------------------------------------------- |
| `--bg`            | #f4f6f5 | #111315 | page                                              |
| `--text`          | #181a18 | #eef1f0 | body                                              |
| `--accent`        | #0f4c5c | #5ec2d6 | links, key numbers, chart series 1                |
| `--scope`         | #0b2a30 | #0b2a30 | hero and contact band                             |
| `--trace-cap`     | #6fd3e0 | #6fd3e0 | supercapacitor trace, primary button on the panel |
| `--trace-battery` | #f2b544 | #f2b544 | battery trace                                     |

Type: Source Serif 4 (headings, body), system sans (navigation, labels, chart text), IBM Plex Mono 400 (course codes only).

## Motion

- One orchestrated moment: the scope grid fades in, the battery trace draws, the supercapacitor trace draws, a cursor sweeps once.
- Responses to the visitor: research mini figures react on hover or focus; buttons lift 1 px.
- Chart bars and dots grow in as they scroll into view (CSS scroll-driven animations, where supported).
- Pages crossfade (CSS cross-document view transitions); the header stays put.
- All motion sits inside `@media (prefers-reduced-motion: no-preference)` and is CSS only.

## Rules

1. No gradients, glows, emoji, tracked all-caps labels or middle-dot meta strings.
2. Motion is limited to state changes, and stops under `prefers-reduced-motion`.
3. Use `padding-block` and `padding-inline` on shared containers so one rule cannot cancel another.
4. Targets are at least 44 px high in navigation; focus is always visible.
5. Charts are build-time SVG with a text description and data table; no client JavaScript.
6. Every claim comes from the thesis or CV; see `docs/OPEN_ITEMS.md`.

## Self-critique (run before release)

Hierarchy, spacing rhythm, colour and contrast, copy, and accessibility, each scored against screenshots at 375, 768, 1024 and 1440 px (`tests/responsive.spec.ts` covers overflow).

## Sources applied

Anthropic frontend-design (Apache-2.0), Impeccable rules (Apache-2.0), Vercel web-interface-guidelines (MIT), accessible-astro-starter (MIT), ui-ux-pro-max-skill (MIT), open-design (Apache-2.0, DESIGN.md contract idea), unslop (CC BY 4.0, slop audit by Damir Sokolovsky, github.com/heydamir/unslop). Ideas only; no code or text copied.
