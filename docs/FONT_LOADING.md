# Font loading: preload comparison

**Update (reverses the decision below):** both fonts are preloaded again (configuration A). The CI browser
tests failed deterministically after the Geist preload was removed (layout shift 0.066 to 0.071 on `/`, 0.016
on `/research`, 0.014 on `/about` at 390x844, limit 0.01; CI was green before). The body-text reflow listed
under "Swap stability" is real and does register as CLS on the CI runner, which the local measurement missed.
A metric-matched Geist fallback would let the preload go again; none exists yet.

Original decision (superseded): preload **only the Fraunces display subset** (configuration D). The Geist preload is removed.
Both fonts keep `font-display: swap`; Fraunces keeps its metric-matched fallback.

## Why the earlier audit was inconclusive

It compared "two preloads" with "none" at 3 runs and did not say what the swap looked like. Removing both
preloads is faster to first paint but shows a visible face swap on the heading. This comparison separates
the two fonts.

## Method (reproducible)

```
npm run build
node scripts/measure-fonts.mjs --runs 5 --port 4426 --out result.json   # all configs, slow and fast
node scripts/measure-fonts.mjs --runs 5 --cfgs A,B,D --only slow        # the replicate
```

`scripts/measure-fonts.mjs` serves `dist/` itself (assets under `/_astro` get the immutable header, as in
`vercel.json`; no compression, so HTML/CSS transfer is slightly heavier than on Vercel) and rewrites the
`rel=preload as=font` links per configuration, so every configuration is the same build. Per run: a fresh
Chromium context, 390x844 mobile profile (DPR 3, touch), cache disabled, `navigator.webdriver` forced false,
CDP `Network.emulateNetworkConditions` (400 ms RTT, 180 KB/s) and `Emulation.setCPUThrottlingRate` 4
("Slow 4G"), runs serial. Unthrottled runs use 3 runs. FCP, LCP, layout-shift CLS and `document.fonts`
`loadingdone` times come from PerformanceObserver; the main heading's, the lead paragraph's and the document's
box size are sampled every frame.

Configurations: A as built (Fraunces then Geist), B none, C Geist only, D Fraunces only, E both with
`fetchpriority` high (Fraunces) / low (Geist), F both, Geist first.

## The LCP element

On all three routes the LCP element is `p.lead` set in **Geist Variable**, not the Fraunces heading
(`/` and `/publications`: 326x157.5 px; hess-protection: 326x217.5 px). So LCP equals FCP in every run, and
the Geist preload cannot make the LCP element earlier: Geist text is painted in the `system-ui` fallback
first whatever is preloaded, because the Geist file is requested after the CSS in every configuration
that does not win the bandwidth race. What a preload does is take bandwidth from the render-blocking CSS
on a 180 KB/s link (the two fonts are 73 KB, about 400 ms of transfer).

## Results: Slow 4G, FCP = LCP, ms, median (min-max), 5 runs

| Route                 | A both           | B none           | C Geist          | D Fraunces       | E    | F    |
| --------------------- | ---------------- | ---------------- | ---------------- | ---------------- | ---- | ---- |
| `/` run 1             | 1976 (1940-2048) | 1604 (1568-1636) | 1756 (1668-1980) | 1828 (1808-1972) | 2096 | 2084 |
| `/` run 2             | 1988 (1980-2008) | 1472 (1468-1480) | n/a              | 1812 (1784-1824) | n/a  | n/a  |
| hess-protection run 1 | 2132 (2056-2408) | 1984 (1660-2160) | 2176 (2144-2752) | 1936 (1884-2112) | 2252 | 2292 |
| hess-protection run 2 | 2032 (1956-2048) | 1560 (1496-1564) | n/a              | 1868 (1864-1928) | n/a  | n/a  |
| `/publications` run 1 | 2128 (1928-2252) | 1732 (1496-1988) | 1756 (1576-1960) | 1800 (1748-1840) | 1876 | 1840 |
| `/publications` run 2 | 1824 (1804-1856) | 1432 (1428-1468) | n/a              | 1708 (1700-1716) | n/a  | n/a  |

D is faster than A on all three routes in both replicates (about 110-330 ms; ranges are disjoint except
hess-protection run 1). E and F (priority or order changes) are no better than A. CLS is 0.000 in every run
of every configuration (the swaps do not move visible content), so CLS does not discriminate; it is
reported but not used. Unthrottled, all configurations are 64-148 ms with overlapping ranges: noise.

## Swap stability (what B costs)

Heading box (`h1`) width change across the swap, and page height change after fonts load:

| Config | `/` h1 width change | `/` page height change   | Fraunces face visible after first paint |
| ------ | ------------------- | ------------------------ | --------------------------------------- |
| A      | 0                   | 0                        | no (arrives within about 50 ms of FCP)  |
| B      | 29.8 px             | 134 px                   | yes, about 690-730 ms after FCP         |
| C      | 29.8 px             | not recorded             | yes, about 490 ms                       |
| D      | 0                   | 134 px (Geist text only) | no: heading is Fraunces at first paint  |

Screenshots every ~17 ms (CDP screencast, same throttling) were compared. In B the first frame (about
1.5 s) shows the heading in a light-weight Times-like fallback and about 0.7 s later it jumps to bold
Fraunces, 30 px wider on the first line. In A and D the first frame already shows bold Fraunces; in D the
only change is the body text (system-ui to Geist, a slight width change, no re-wrap on the 390 px
viewport on `/`; on hess-protection the lead paragraph grows 27.2 px and the page 267 px). CLS did not
register these because they happen under the fold or below the layout-shift threshold, but they are real
reflows, so they are listed here and not hidden.

Fraunces Fallback is declared (size-adjust 118.7%, ascent-override 82.4%, descent-override 21.5%,
line-gap-override 0%, `local("Times New Roman" | "Liberation Serif" | "Tinos")`) and keeps line breaks
and heights stable, but not widths (29.8 px) and not the weight (the fallback is a static face, so the
variable-weight heading looks light until Fraunces arrives). Geist has no metric-matched fallback
(`system-ui`), which causes the body reflow above in B, C and D.

## Decision

D: the best measured trade-off. It is 110-330 ms faster to first paint than A (as built) and keeps the
heading free of a visible swap, which B and C do not. B is faster still (about 150-400 ms) but shows the
heading swap; that is a visible quality cost on the first thing a visitor reads, so B was not chosen. The
Geist text swap in D is a small width change in a body paragraph.

Open improvement (not done, outside this task's scope): a metric-matched fallback for Geist
(`size-adjust` and the override descriptors against `Arial`/`Liberation Sans`) would remove the remaining
body reflow in B/D. It needs per-platform measurement, so it is left as a follow-up.

## Headers

`vercel.json` serves `/_astro/(.*)` (all hashed woff2 files) with `Cache-Control: public, max-age=31536000,
immutable`, so repeat visits never revalidate fonts. A `Link: </_astro/fraunces-latin-soft-subset.<hash>.woff2>;
rel=preload; as=font; crossorigin` response header would let the browser start the font fetch before the HTML body
is parsed (and, on Vercel, can be sent as an early hint). It would not change this comparison materially
(the font still competes with the CSS for the same 180 KB/s) and the hashed file name changes on every font
edit, so the header would have to be generated at build time. Not adopted; report only.
