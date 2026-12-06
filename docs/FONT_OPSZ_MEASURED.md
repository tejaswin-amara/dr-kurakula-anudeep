# Fraunces optical size (`opsz`): measured, not adopted

Written 6 Dec 2026 for package F6 of `docs/APPLE_FIX_PLAN.md` (finding A2 of `docs/APPLE_MOTION_REVIEW.md`).

**Decision: do not adopt.** The rule was: adopt if the added bytes are about 6 KB gzip or less and LCP and Lighthouse do not regress, keeping the metric-matched fallback and the preload (ADR 0008). Every variant that gives the hero a real optical size costs 13 to 42 KB more; the one variant inside the budget stops the axis at 48 px and still breaks the matched fallback. The inert `font-optical-sizing: auto` declaration (and the test that pinned it) are deleted, so the CSS says what is true: neither font has an `opsz` axis.

## What the package ships

| File in `node_modules/@fontsource-variable/fraunces/files/` | Axes                                   | Used?                                                    |
| ----------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------- |
| `fraunces-latin-soft-normal.woff2` (62 KB)                  | wght 100-900, SOFT 0-100               | Yes: source of today's 44 KB subset                      |
| `fraunces-latin-opsz-normal.woff2` (67 KB)                  | wght 100-900, opsz 9-144               | No SOFT axis, so the hero settle (SOFT 100 to 50) breaks |
| `fraunces-latin-full-normal.woff2` (121 KB)                 | wght, opsz 9-144, SOFT 0-100, WONK 0-1 | Only file with all three we need                         |

So `opsz` and `SOFT` together exist only in the full file. Today's subset renders at a fixed optical size of about 14 (checked by instancing the full file at opsz 9, 14, 24, 72, 144 and comparing the outlines of `g`: today's file matches opsz 14).

## How the candidates were built

`full` file, WONK pinned to 0 (`fontTools.varLib.instancer`), then the same subset as `fonts.css` (`pyftsubset`, the same `--unicodes`, `--layout-features=kern,liga,rvrn`, woff2). The control, rebuilt from the `soft` file with the documented command, is byte-identical to the shipped file (44 144 bytes), so the method is the same.

Weights the display face actually uses: 500, 520, 560, 600. SOFT: 50 (headings) and 100 to 50 (the hero settle). Candidates with narrowed axes use those ranges.

## Size

| Candidate                                          | Axes kept                             | woff2 bytes | gzip bytes | Added vs shipped |
| -------------------------------------------------- | ------------------------------------- | ----------: | ---------: | ---------------: |
| shipped                                            | wght 100-900, SOFT 0-100              |      44 144 |     44 186 |                0 |
| full ranges plus opsz                              | wght 100-900, opsz 9-144, SOFT 0-100  |      86 344 |     86 394 |         +42.2 KB |
| `o3`, narrowed, opsz to 90 (covers the 88 px hero) | wght 500-600, opsz 20-90, SOFT 50-100 |      62 696 |     62 733 |         +18.5 KB |
| `o1`, narrowed, opsz to 72                         | wght 500-600, opsz 14-72, SOFT 50-100 |      56 844 |     56 881 |         +12.7 KB |
| `o2`, narrowed, opsz to 48                         | wght 500-600, opsz 14-48, SOFT 50-100 |      50 376 |     50 413 |          +6.2 KB |
| for reference: today's look, narrowed, no opsz     | wght 500-600, opsz 14, SOFT 50-100    |      31 888 |     31 920 |         -12.3 KB |

woff2 is already compressed, so gzip adds about 40 bytes. The request count does not change: the candidate replaces `fraunces-latin-soft-subset.woff2`, one file for one file (6 requests on `/`, 9 on a case study, before and after). The Latin-ext Fraunces file (29 KB, only fetched when an accented character appears) would need the same treatment to be consistent; it was left alone in the measurement.

Only `o2` is inside "about 6 KB", and only because its `opsz` stops at 48: the home hero and every page title are 62 px, so they would sit at 48 and never reach their own optical size.

## LCP and CLS

Chromium, cache off, simulated 1.6 Mbit/s, 150 ms RTT, 4x CPU slowdown, 7 runs per page, median. LCP and layout-shift observers in the page. Each candidate was built into the same site (`npm run build`) and served as static files. LCP is the hero or page-title text, which paints with the swapped font, so it follows the font download.

| Page                 | shipped LCP | `o2` | `o1` | `o3` |
| -------------------- | ----------: | ---: | ---: | ---: |
| `/` at 390 px        |     1568 ms | 1564 | 1608 | 1592 |
| `/` at 1280 px       |     1532 ms | 1564 | 1624 | 1656 |
| hess-protection, 390 |     1572 ms | 1672 | 1648 | 1764 |
| `/about` at 1280 px  |     1240 ms | 1264 | 1324 | 1344 |

The Fraunces file finished downloading 60 to 230 ms later (60 to 90 ms for `o2`, 130 to 230 ms for `o3`). LCP rose by 0 to 100 ms for `o2` and 24 to 190 ms for `o3`; run-to-run spread is about 50 ms, so `o2` is borderline and the larger two are a regression. CLS was 0.0000 for every candidate on all four pages (these pages have no heading that re-wraps; see the next section for why that is luck, not a guarantee).

## Look

Hero (62 px), page title (62 px), h2 (41 px), h3 (21 px) at 1x and 2x, shipped against `o2` and `o3` (screenshots in the session scratchpad, `fy/font/shots/`). With `opsz` the display sizes get finer hairlines, a tighter, more contrasted letter and narrower words: handsome, and it is what the axis is for. At 21 px nothing visible changes.

The text gets narrower, and not by the same amount at each size (text-run width against the shipped file, `o3`; `o2` in brackets):

| Text                                 | Width change  |
| ------------------------------------ | ------------- |
| hero h1, 62 px                       | -6.0% (-3.3%) |
| page-title h1, 62 px                 | -6.7% (-3.6%) |
| h2, 41 px                            | -2.5% (-2.5%) |
| h3, 21 px                            | -0.7% (-0.7%) |
| work-map thread label, 17.5 px (SVG) | -0.3% (-0.1%) |

## Why it is not adopted

1. **Bytes.** +12.7 to +42.2 KB for any range that reaches the hero; +6.2 KB only with the axis stopped at 48.
2. **The metric-matched fallback stops matching.** `Fraunces Fallback` uses one `size-adjust` (118.7%) measured on the shipped widths, so the swap moves nothing (ADR 0008). With `opsz` the web font is 0.7% narrower at 21 px and up to 6.7% at 62 px; one scale factor cannot fit both, so the swap would re-flow display headings (a hero or title that wraps differently in the fallback and in Fraunces shifts the layout). CLS was 0 on the four measured pages only because their headings keep the same line count.
3. **Narrowing the axes is not free of change.** ADR 0008 already records that narrowing `wght` changed glyph edges, so a narrowed file is not pixel-identical to today's.
4. **LCP.** The font is on the LCP path (the headline text), and a bigger file moves it.
5. **Reflow elsewhere.** Everything sized by display text (stat grids, balanced headings, the line counts checked for this branch) would need re-measuring.

## What would change the answer

- A Fraunces `opsz`+`SOFT` file under about 50 KB, for example by dropping the hero settle's SOFT axis (SOFT pinned to 50 with opsz 14-90 and wght 500-600 measured 37.9 KB, smaller than today's file), which would be a motion change and an owner decision.
- A fallback that can follow the optical size (`size-adjust` per size is not possible in CSS today).

## Free finding, not applied

Narrowing today's file to the axis ranges the site uses (wght 500-600, SOFT 50-100, no `opsz`) is 31.9 KB, 12.3 KB smaller than the shipped 44.1 KB. It was not applied: ADR 0008 says narrowing `wght` changed glyph edges, `fonts.css` promises a pixel-identical subset, and nobody asked for it. It is a candidate if the owner wants the bytes.

## Reproduce

```
python3 -I - <<'EOF'
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
import subprocess
U = "U+0020-007E,U+00A0,U+00B0-00B3,U+00B7,U+00D7,U+2010-2015,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2032-2033,U+2191,U+2193,U+2212,U+20AC,U+2122"
f = TTFont("node_modules/@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2")
f = instancer.instantiateVariableFont(f, {"WONK": 0, "wght": (500, 600), "opsz": (14, 48), "SOFT": (50, 100)})
f.save("o2.ttf")
subprocess.run(["pyftsubset", "o2.ttf", f"--unicodes={U}", "--layout-features=kern,liga,rvrn", "--flavor=woff2", "--output-file=o2.woff2"], check=True)
EOF
```
