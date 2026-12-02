# Design contract

Single source of truth for the visual system. Tokens live in `src/styles/global.css`.

## Character

A readable research paper that happens to be a website: serif text, quiet chrome, one teal accent. Boldness is spent on the figures, not on decoration.

## Tokens

| Token       | Light   | Dark    | Use                                |
| ----------- | ------- | ------- | ---------------------------------- |
| `--bg`      | #f7f5ef | #111315 | page                               |
| `--text`    | #181a18 | #eef1f0 | body                               |
| `--accent`  | #0f4c5c | #5ec2d6 | links, key numbers, chart series 1 |
| `--chart-2` | #9a5b00 | #f4c66a | chart series 2                     |
| `--chart-3` | #8a948f | #7c8783 | reference series                   |

Type: Source Serif 4 (body, headings), system sans (navigation, labels), IBM Plex Mono (code only). Numbers use tabular lining numerals.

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
