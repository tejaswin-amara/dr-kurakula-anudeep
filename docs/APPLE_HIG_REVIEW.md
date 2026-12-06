# Apple HIG review

Review of the built site with the `apple-design` skill (dickwu/apple-design-skill, `SKILL.md` and the
`references/hig/` pages). Branch `feat/apple-b`, from `main` at 0665075.

## Design review: Dr. Kurakula Anudeep portfolio

### Context (Step 1)

- **Platform and framework**: web, Astro 7 static site, CSS custom properties, no client framework.
  Phone, tablet and desktop widths.
- **Audience**: researchers, reviewers, prospective students and collaborators reading an academic
  portfolio. The job of the site is to let a reader verify what Dr. Anudeep has done and get in touch.
- **Artifact**: the built site (`npm run build`, `astro preview`), 12 routes (`/`, `/research`, the three
  case studies, `/publications`, `/teaching`, `/about`, `/contact`, `/cv`, `/accessibility`, `/404`),
  screenshots at 390, 768 and 1440 px in light and dark (72 images), plus DOM and computed-style
  measurements. Contrast comes from the CSS tokens (`tests/contrast.test.ts` approach) and from computed
  colours in the DOM; nothing is estimated from pixels.
- **Thesis**: "a schematic of one research programme": a circuit-trace motif, a deep teal scope panel for
  each page head, serif display type, and a signal trace that ties the sections together. The
  most characteristic thing is the home graph of threads, methods, papers and patents.
- **Scope note (SKILL.md, Step 1)**: "A web app ... gets the principles and the foundations
  (accessibility, color, typography, layout, writing) but not Apple's platform conventions."
  Applied: `design-principles`, `accessibility`, `typography`, `color`, `dark-mode`, `layout`, `materials`,
  `writing`, `feedback`, `loading`, `branding`, `inclusion`, `right-to-left`, `privacy`, and the web
  equivalents of `tab-bars`, `toolbars`, `sidebars`, `buttons`, `menus`, `lists-and-tables`,
  `disclosure-controls`, `searching`, `entering-data` and `toggles`.
  **Not applicable**: Liquid Glass and its checklist (there is no system material on the web; the one
  blurred layer is reviewed under `materials.md`), SF Symbols, app icons, Dynamic Type API (translated
  below), safe areas and the Dynamic Island, size classes (translated to rem media queries), sheets,
  alerts and action sheets (the site has none), Apple Pay, iPhone Duo, menu bar, windows, haptics,
  widgets, onboarding, sign-in and generative AI.
- **How pt became px**: Apple's pt are logical points. On the web the usual one-to-one mapping is used:
  1 CSS px = 1 pt. That matches the site's own scale (body `--step-0` is 17 px, the iOS default), so the
  skill's minimums apply as 17 px default, 11 px minimum for reading text, and 44 px default, 28 px
  minimum for controls. Desktop figures (13 px, 10 px; 28 px, 20 px) are cited where a desktop-only
  layout is concerned. WCAG 2.2 target size (24 px) is noted next to them because it is the web's own
  floor.
- **References opened** (13): `accessibility.md`, `layout.md`, `typography.md`, `color.md`,
  `dark-mode.md`, `design-principles.md`, `writing.md`, `branding.md`, `materials.md`, `buttons.md`,
  `tab-bars.md`, `toggles.md`, `searching.md`, `disclosure-controls.md`, `feedback.md`, plus
  `references/cross-platform.md` (the web column) and `liquid-glass.md` for the Reduce Transparency and
  Increase Contrast states.

### Summary

A finished, specific, accessible site. Measured against the skill it has no Critical finding: every
text pair clears 4.5:1 in both appearances, body text is 17 px, the smallest real text is 12 px, every
nav, button and footer control is 44 px high, there is a skip link, one `h1` per page, no skipped heading
levels, no horizontal scroll at 320 to 1440 px, and a working dark appearance. The one High finding was
that enlarged text (the browser's default font size at 200%) broke the layout on every page; it is fixed.
Overall rating: **Good** (one High found, fixed; no Critical).
The design will be remembered by the circuit-trace motif and the home graph; it is a point of view
rooted in the subject (a protection circuit for an energy-storage pack), not a template.

Measured facts, before and after:

| Measurement (390 / 768 / 1440 px, light and dark, 12 routes)     | Result                                                                   |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Text below 12 px                                                 | 1 glyph: the prime mark in MathML (9.7 px)                               |
| Text pairs under 4.5:1 (computed colours, any scheme)            | 0                                                                        |
| Pages with horizontal scroll                                     | 0                                                                        |
| Buttons, nav, footer links shorter than 44 px                    | 0                                                                        |
| Standalone links shorter than 28 px                              | 9 before, 0 after (fixed, M3)                                            |
| Pages that overflow sideways at default font size 200% (390 px)  | 12 of 12 before, 0 after (H1)                                            |
| Same, at 1280 px (200%), 768 px (150%) and 320 px (default size) | 0 after (the 390 px and 1280 px cases are in `tests/large-text.spec.ts`) |

Type scale actually rendered at 390 px (share of characters): 17 px 48%, 15 to 15.2 px 12%, 14 to 14.7 px
20%, 13 to 13.7 px 8%, 12 to 12.5 px 3%, headings 21 to 42 px 10%. Light weights are not used: body is
400, headings 520 to 600.

Contrast, light / dark (from `src/styles/global.css`, `tests/contrast.test.ts`):
ink on paper 15.5 / 15.7, graphite on paper 5.9 / 7.5, graphite on paper-2 5.5 / 6.8, signal on paper
4.56 / 10.1, amber on paper 5.5 / 10.0, focus ring and control borders at least 3:1 on paper and
surface. The reader's Increase Contrast setting is now answered (M1): graphite 9.0 / 11.5.

### Critical

None. Lens 1 (accessibility) found no failure that makes the site unusable on any device or size.

### Improvements

#### High

**H1. Enlarged text broke the layout on every page (fixed).**

- **What**: With the browser's default font size at 200% (Chromium setting `default_font_size` 32), measured
  against the built site at 390 px: horizontal overflow on 12 of 12 routes (88 to 222 px), display headings
  broke mid-word ("Kurak / ula / Anude / ep", "Resear / cher", "Publica / tions"), the e-mail address, the
  footer links, `.btn` labels (`white-space: nowrap`), the brand name, the CV contact list, the
  publication cards (`ol.ref-list` and `.ref-year` used `1fr`, which cannot shrink below the content), the
  Hardware-in-the-Loop compound in the home lead, and the `vp-row` bars on the HESS page all ran past the
  viewport. The skill's media queries are in rem, so the breakpoints did follow the setting; the overflow
  came from tracks and labels that could not shrink.
- **Why**: `typography.md › Supporting Dynamic Type`: "Make sure your app's layout adapts to all font
  sizes." and "Keep text truncation to a minimum as font size increases." Also `layout.md › Adaptability`:
  "Be prepared for text-size changes." (Dynamic Type itself is not a web feature; the browser font-size
  setting and zoom are its equivalents, per `cross-platform.md`.)
- **Fix (done)**: `--step-4` and `--step-5` and `.hero h1` capped by viewport width (`min(clamp(...), 10vw)`;
  no change at default size on phones, 36 px stays 36 px) so a display word fits; `overflow-wrap: anywhere`
  on `a`, `p`, `li`, `dd`, `dt`, `figcaption`, `.stat-label`, `.meta`, `.btn`, `.cv-contact`; `.btn` may wrap and
  is `max-width: 100%`; `.brand` may wrap; `grid-template-columns: minmax(0, 1fr)` for `.ref-list`, `.ref-year`
  (phone), `.vp-head`, `.vp-row`, `.bp-item`; `.vp-v` no longer `nowrap`. Verified with `tests/large-text.spec.ts`
  (real browser font-size setting, 390 and 1280 px, all 12 routes). Before and after screenshots:
  `before-32-390-*.png` and `after-32-390-*.png`.
- **Left**: at 200% the h2 and h3 headings still break a very long word on the narrowest column (the trace
  indent is 88 px at that size). That is acceptable truncation-free wrapping; a tighter `--trace-pad` at large
  text is a possible polish.

#### Medium

**M1. No answer to Increase Contrast (fixed).**

- **What**: no `prefers-contrast` rule anywhere in the CSS. The defaults already pass (see table), so this is
  Medium, not High.
- **Why**: `accessibility.md › Vision`: "If your app doesn't provide this minimum contrast by default, ensure
  it at least provides a higher contrast color scheme when the system setting Increase Contrast is turned
  on." and `dark-mode.md › Best practices`: "Test your content to make sure that it remains comfortably
  legible in both appearance modes." (the page names Increase Contrast).
- **Fix (done)**: `@media (prefers-contrast: more)` token block: graphite `#3b4648` (9.0:1 on paper) in light,
  `#c3cfce` (11.5:1) in dark, signal `#0a5f6c` (6.8:1), amber `#6b4500` (7.9:1), stronger dividers; same values
  for the system dark and the toggled dark theme. Tested in `tests/contrast.test.ts` (7:1 for secondary text).

**M2. The sticky header blurs content and has no opaque fallback (fixed).**

- **What**: `.site-header` uses `color-mix(... 88%, transparent)` and `backdrop-filter: blur(10px)` with no
  `prefers-reduced-transparency` answer. It is the only translucent layer on the site, which is right: it
  is a functional layer over content.
- **Why**: `dark-mode.md › Best practices`: "...in Dark Mode with Increase Contrast and Reduce Transparency
  turned on (both separately and together), you may find places where dark text is less legible"; the curated
  `liquid-glass.md` checklist: "Reduce Transparency gets an opaque fallback". Web platforms where the
  setting exists: Safari and Chromium on macOS and Windows.
- **Fix (done)**: `@media (prefers-reduced-transparency: reduce)` makes the header `var(--paper)` and drops the
  blur. Guarded by `tests/hig-css.test.ts` (Playwright cannot emulate this setting).

**M3. Links that stand on their own line were 22 px high (fixed).**

- **What**: nine links ("Research threads", "Publications with DOIs and BibTeX", "Curriculum vitae" on
  `/contact`, "All publications and patents" and "Courses and the research group" on `/`, "Full list with DOIs
  and BibTeX", "Back to the doctoral research", "Prospective students and collaborators") measured 22 px
  tall at 390 px. That is under the skill's 28 px mobile minimum and 44 px default, and under 24 px where
  WCAG 2.2 has no spacing exception for them.
- **Why**: `accessibility.md › Mobility`: "Offer sufficiently sized controls." (iOS 44x44 pt default, 28x28 pt
  minimum) and "Consider spacing between controls as important as size."
- **Fix (done)**: class `go-link` (`inline-flex`, `min-height: 44px`) on those anchors; copy unchanged.
  `tests/large-text.spec.ts` checks 44 px on four routes.

**M4. The theme button is an app-specific appearance setting with no way back to "follow the system" (left for the owner).**

- **What**: the page follows the system setting until the first press; the press stores `light` or `dark`
  in `localStorage` for good and there is no "Auto" state. The button is well made (icon only, `aria-label`
  "Dark mode", `aria-pressed`, 44 px, documented in `/accessibility`), and `theme.spec.ts` covers it.
- **Why**: `dark-mode.md › Best practices`: "Avoid offering an app-specific appearance setting." and
  `toggles.md › Mobile`: "Outside of a list, use a button that behaves like a toggle". The latter is what
  it is. The first is a deliberate trade-off on the web, where a site cannot change the OS.
- **Recommendation**: keep the button (many readers like it) and make the second press that matches the
  system setting clear the stored value, so the page follows the system again. This touches `theme.ts`, the
  inline `theme-init` script and its CSP hash, and `theme.spec.ts`, so it was left to the owner.

**M5. Home graph: the "Connections as a list" links are 18 px high once opened (left; out of scope).**

- **What**: 26 links in the `details.wm-text` list measure 18 px high at every width. The list is closed by
  default, so they are not visible until opened; the graph nodes themselves are the primary targets.
- **Why**: `accessibility.md › Mobility` (28 px mobile minimum).
- **Fix**: `.wm-text a { display: inline-flex; min-height: 28px; align-items: center }` in `workmap.css`
  (28 px keeps the list compact; 44 px would double its height). Not done: the home graph is owned by
  another change.

**M6. The accessibility statement overstates link size (copy concern, not changed).**

- **What**: `/accessibility` says "Visible keyboard focus and controls and links at least 24 px in size (the
  WCAG 2.2 minimum)". Measured: inline links inside sentences (DOI, e-mail) are 19 to 22 px high. WCAG 2.5.8
  exempts inline links, and every standalone link is now at least 44 px, but the sentence as written is
  broader than the measurement. Suggest "controls and standalone links at least 24 px (links inside a
  sentence follow the line height)".
- **Why**: `design-principles.md › Responsibility`: "Be fully transparent about what your product does and
  why." (applied to a claim); and `writing.md › Getting started`: "Be clear."

#### Low

- **L1. DOI links in the reference lists are 19 px high** (inline, 174 to 690 px wide). They sit in a sentence
  line, so WCAG 2.5.8 exempts them, but `accessibility.md › Mobility` prefers more. Option: a `.ref-meta a`
  with `display: inline-block; padding-block: 0.25rem`, which also stops a DOI splitting across lines.
- **L2. Phone nav labels are 13 px** (500 weight, 44 px tall hit areas, 4 px apart). Above the 11 px minimum
  (`typography.md › Ensuring legibility`) and equal to a Mac default, but 4 px below the 17 px default.
  Five short labels are all that fits on one row at 390 px; the target size and the underline for the
  current page compensate. Leave, or move to 14 px if the brand can drop its prefix at 390 px (it already does
  below 60 rem).
- **L3. The prime mark in MathML renders at 9.7 px** (`mo.eq-prime`, 12 instances on two case studies). It is a
  glyph inside an equation, not reading text, and the equation scales with the browser. Noted because the
  skill's floor is 11 px.
- **L4. "Sem I" and "Sem II" chips on `/teaching`** are shorthand; the paragraph above explains them.
  `writing.md › Getting started`: "avoiding jargon". Copy is out of scope: flagged for the owner.
- **L5. Right-to-left**: the site is English only (`lang="en"`), so `right-to-left.md` is not in play. Several
  rules use physical `left`/`right` (`padding-left` on `.page-head > .wrap`, the trace). If a translation is
  ever added, move them to logical properties first. Noted, not a finding for today.

### Craft notes

- **Point of view (strong)**: the circuit-trace and schematic language (the wire in the left margin with a
  node at each section, the scope panel with a faint grid, the stamps "Granted" and "Filed", the diagrams drawn
  as schematics) comes from the subject: a protection circuit for a hybrid battery and supercapacitor pack. It
  is not one of the three template looks the skill lists (warm cream with terracotta, near-black with an acid
  accent, hairline broadsheet). The palette is teal and amber on a cool grey paper.
- **Typography**: Fraunces for display, Geist for text, a monospace for the scan read-out. Three families,
  each with a job (`typography.md › Conveying hierarchy`: "Minimize the number of typefaces you use"),
  and `branding.md › Best practices`: "use a custom font for headlines and subheadings". Body is a custom face
  (Geist), not the system face; it is a well-hinted variable font at 17 px and is acceptable.
- **Signature**: the home graph. Boldness is spent there and in the page-head scope panel; everything else
  is quiet (`branding.md`: "Ensure branding always defers to content.").
- **Structure encodes information**: the numbering in the case-study rail ("3. Static power coordination")
  follows the thesis chapters, so it says something true; the "01 / 02 / 03" anti-pattern is absent.
- **Remove one accessory**: nothing needed to go. The small "At a glance" diagrams repeat the figures below
  them on the case studies; they earn their place as first-read summaries.
- **Copy concerns (not changed)**: see M6 and L4. The home hero uses "Researcher working on ..." in the lead;
  fine. Capitalisation is sentence case on every button and heading, applied consistently
  (`writing.md › Best practices`: "Adopt capitalization rules that align with your app's style, then apply
  them consistently").

### What works

- **Contrast and colour**: every token pair passes in both appearances (tests exist), links are underlined
  and not colour-only (`color.md › Inclusive color`: "Avoid relying solely on color to differentiate between
  objects, indicate interactivity, or communicate essential information."), status chips carry a text label
  ("Granted", "Filed", "Featured"), and the three chart series are told apart by label and shape.
- **Dark appearance**: a true dark palette, not an inversion (paper `#0e1617`, ink `#e8efee`), brighter signal
  `#5ed0e0`, the same layout and hierarchy; the toggled theme equals the system theme (tested).
- **Navigation** (web `tab-bars.md` / `toolbars.md`): five single-word labels, no overflow, always visible,
  the current section underlined and exposed with `aria-current`, the primary action ("CV") given a button
  style and the theme control separated from it; case studies keep "Research" current and add an "On this
  page" list. `buttons.md › Style`: "Use style — not size — to visually distinguish the preferred choice".
- **Search and filters** (`searching.md`, `entering-data.md`): a visible label, a placeholder that shows what
  to type ("Keyword, venue or year..."), `type="search"`, `autocomplete="off"`, filter chips with
  `aria-pressed`, a polite status line ("9 of 9 papers shown"), a no-results message, state in the URL.
- **Disclosure** (`disclosure-controls.md › Disclosure triangles`: "Provide a descriptive label"): the
  graph's text alternative is a `details` labelled "Connections as a list".
- **Keyboard and screen reader**: skip link, one `main`, a labelled primary `nav`, visible 3 px focus ring at
  3:1 or better, headings in order on all 12 pages, text alternatives for diagrams, MathML equations.
- **Layout**: a 75 rem wrap, a 64 ch measure (about 45 characters per line on phones), one
  vertical rhythm token, no horizontal scroll at 320, 390, 768, 1280 or 1440 px.
- **Privacy** (`privacy.md`, `design-principles.md › Responsibility`): no cookies, trackers or sign-in; only the
  e-mail, ORCID and LinkedIn that the repository's PII rule allows.

### Platform notes

- **Not Apple-specific on the web**: no tab bar, sheet or alert; the "Copy email address" button reports with a
  polite live region instead of an alert (`feedback.md › Best practices`: "Consider integrating status
  feedback into your interface."). No loading state is needed: the site is static HTML, content is there on the
  first paint (`loading.md › Best practices`: "Show something as soon as possible.").
- **Framework translation** (`cross-platform.md`): Dynamic Type is the browser's font-size setting and page
  zoom; semantic colours are CSS custom properties; size classes are the rem media queries; VoiceOver is the
  ARIA tree. The rem queries are right for this: they follow the reader's font size (they did here).
- **Hover**: the efficiency figure's hover read-out has a static text fallback; touch readers see the values
  in the page text (not re-tested in this review).
- **Reduced motion**: owned by another change; not reviewed.

## Changes made on `feat/apple-b`

- `src/styles/global.css`: display-size caps, large-text wrapping, `go-link`, Increase Contrast tokens,
  reduced-transparency header.
- `src/styles/pictures.css`: shrinkable grid tracks on the case-study pictures.
- `src/pages/*.astro`: `class="go-link"` on nine standalone links (no copy change).
- Tests added: `tests/large-text.spec.ts` (2 Playwright tests), `tests/hig-css.test.ts` (3), and 4 new cases in
  `tests/contrast.test.ts`. No existing test was changed or weakened.
