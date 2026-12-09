# Cross-browser testing

The full Playwright suite (604 tests in 29 files) is tuned on Chromium: it measures pixels, sub-pixel
typography and Chromium-specific rendering. It runs on Chromium only. A compact smoke suite,
`tests/xbrowser.spec.ts` (29 tests, all tagged `@xbrowser`), covers the browsers that visitors use on
phones and Macs.

## Projects (`playwright.config.ts`)

| Project         | Device                | Runs                              |
| --------------- | --------------------- | --------------------------------- |
| `chromium`      | Desktop Chrome engine | everything (604 + 29 = 633 tests) |
| `firefox`       | Desktop Firefox       | `grep: /@xbrowser/` only (29)     |
| `webkit`        | Desktop Safari        | `grep: /@xbrowser/` only (29)     |
| `mobile-webkit` | iPhone 15             | `grep: /@xbrowser/` only (29)     |

`npm run test:e2e` is pinned to `--project=chromium`, so the pull-request gate is unchanged and
installs only Chromium. `pw.local.config.ts` (untracked, spreads this config with `projects: undefined`)
still runs everything in the bundled Chromium.

## What the smoke suite checks

- Nine routes (`/`, `/about`, `/research`, `/research/hess-protection`, `/publications`, `/teaching`,
  `/cv`, `/contact`, `/accessibility`): HTTP 200, no failed requests, no console or page errors, title,
  description, canonical, one `h1` in the first screen, primary navigation reachable.
- Light and dark schemes (`emulateMedia`), and axe with WCAG 2.2 AA tags on four routes in both.
- Keyboard: Tab starts at the skip link, ten stops show a focus indicator, the skip link works.
- MathML: `math` elements are real `MathMLElement`s with non-zero size, no raw TeX or TeX annotation shown.
- Figures: visible `svg[role=img]` charts and diagrams have a size and an accessible name.
- Overflow: no page-level horizontal scroll at 320, 390, 768 and 1280 px on every route.
- Publications: `?type=` and `?q=` filter, controls write back to the URL, unknown type falls back to All.
- JavaScript disabled: content visible on every route, script-only controls hidden.

## Running

```sh
npm run build
npx playwright install --with-deps firefox webkit   # once; system libraries are needed (apt)
npm run test:xbrowser                               # firefox + webkit + mobile-webkit
npm run test:xbrowser:chromium                      # the same tests in Chromium, no extra browser
```

## CI

- `ci.yml` (pull requests and pushes): Chromium only, as before.
- `cross-browser.yml`: Firefox, WebKit and mobile WebKit on push to `main`, nightly (03:17 UTC) and
  `workflow_dispatch`. It caches `~/.cache/ms-playwright` keyed on the Playwright version, has a 30 minute
  timeout, retries once on CI, and uploads the HTML report, traces and screenshots when it fails.
- Actions are pinned by full SHA, the same ones as `ci.yml`; permissions are `contents: read`.

## Reading a failure

Download the `cross-browser-report` artifact and run `npx playwright show-trace <trace.zip>` or open
`playwright-report/index.html`. Fix a browser-specific failure in the page when it is a real defect. Change
the test only when the test assumed Chromium behaviour; never loosen a check to hide a defect.

References: <https://playwright.dev/docs/test-projects>, <https://playwright.dev/docs/browsers>.
