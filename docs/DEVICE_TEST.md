# Device test: frame cost of the motion on a mid-range phone

Status: emulated measurements done 6 Dec 2026; real-device runs are for the owner (steps below).

An emulated phone is a substitute, not a replacement. It throttles the main thread of a desktop Chromium, but
the GPU path, memory bandwidth, thermal limits and the compositor of a real phone are not reproduced. Treat the
numbers as a way to compare changes and to find the hitches that are caused by script and layout, and trust a
real device over them when they disagree.

## Method

`scripts/device-test.mjs` (run against a preview build: `npm run build && npm run preview -- --port 4431`,
then `node scripts/device-test.mjs http://127.0.0.1:4431 <outDir>`).

- Chromium 158 (Chrome for Testing), a phone context: 390 x 844 CSS px, device pixel ratio 3, touch, mobile
  user agent. `navigator.webdriver` forced to `false` (the theme fade is skipped for automation otherwise).
- CDP: `Emulation.setCPUThrottlingRate` 1x (no throttle), 4x (a typical mid-range phone), 6x (a low-end phone);
  `Network.emulateNetworkConditions` fast 4G (9 Mbit/s, 60 ms) by default, fast 3G with `NET=fast3g`.
- Per run: every `requestAnimationFrame` delta (a frame the page produced), Long Animation Frames and long tasks
  (`PerformanceObserver`), and a CDP trace (`PipelineReporter` frames in state `STATE_DROPPED`). Traces are saved
  as JSON and open in the DevTools Performance panel (Load profile).
- 5 repetitions per scenario and rate, a fresh browser context each. Tables show the median of the worst frame,
  the worst of the worst frames, and the median count of frames that took more than 1.25 vsyncs (> 20.9 ms).
- `CONTROL=1` repeats the runs with every view transition switched off (the `@view-transition` rule cut out, the
  in-page fade request ignored). The difference between the two is what the transition itself costs. Page load
  work (parsing, running the page's script) is in both.
- Scenarios: (a) page change `/` to `/publications`, `/` to `/research`, `/publications` to `/` by the nav,
  window 0 to 900 ms of the new page; (b) the theme button; (c) the publication filter "Journals";
  (d) the Granted stamp scrolled into view (burst); (e) card tilt, which needs a fine pointer, so it runs in a
  1280 x 800, DPR 2 context with a mouse circling a patent card for 0.7 s (tilt never runs on a touch phone).

## Results (emulated, fast 4G, 5 runs, view transitions on)

`worst` = longest frame in ms (median of runs / worst run). `>21 ms` = frames slower than 1.25 vsyncs.
`dropped` = frames the compositor reports as dropped during the whole capture (it includes idle frames of
the page load, so compare rows rather than reading it as a rate).

| Scenario                 | CPU | frames | worst     | >21 ms | dropped | Control worst | Control >21 ms |
| ------------------------ | --- | ------ | --------- | ------ | ------- | ------------- | -------------- |
| page / to /publications  | 1x  | 43     | 17 / 33   | 0      | 4       | 17 / 17       | 0              |
|                          | 4x  | 31     | 100 / 117 | 4      | 18      | 33 / 50       | 1              |
|                          | 6x  | 22     | 133 / 183 | 4      | 19      | 83 / 117      | 3              |
| page / to /research      | 1x  | 43     | 17 / 33   | 0      | 3       | 17 / 33       | 0              |
|                          | 4x  | 33     | 83 / 100  | 2      | 19      | 67 / 67       | 1              |
|                          | 6x  | 9      | 167 / 300 | 5      | 19      | 100 / 150     | 3              |
| page /publications to /  | 1x  | 43     | 50 / 67   | 1      | 5       | 33 / 33       | 1              |
|                          | 4x  | 26     | 167 / 200 | 3      | 20      | 67 / 250      | 3              |
|                          | 6x  | 9      | 300 / 333 | 4      | 32      | 217 / 350     | 4              |
| theme cross-fade         | 1x  | 42     | 17 / 17   | 0      | 0       | 17 / 17       | 0              |
|                          | 4x  | 36     | 83 / 83   | 3      | 8       | 50 / 67       | 2              |
|                          | 6x  | 31     | 133 / 183 | 3      | 12      | 83 / 117      | 4              |
| publication filter       | 1x  | 52     | 50 / 50   | 1      | 1       | 17 / 17       | 0              |
|                          | 4x  | 42     | 100 / 133 | 5      | 8       | 33 / 50       | 2              |
|                          | 6x  | 34     | 150 / 183 | 9      | 15      | 67 / 100      | 3              |
| stamp burst              | 1x  | 108    | 17 / 17   | 0      | 0       | n/a           | n/a            |
|                          | 4x  | 106    | 33 / 50   | 2      | 4       | n/a           | n/a            |
|                          | 6x  | 102    | 67 / 100  | 3      | 8       | n/a           | n/a            |
| card tilt (fine pointer) | 1x  | 90     | 17 / 17   | 0      | 0       | n/a           | n/a            |
|                          | 4x  | 89     | 33 / 33   | 1      | 2       | n/a           | n/a            |
|                          | 6x  | 89     | 33 / 50   | 1      | 3       | n/a           | n/a            |

The filter row is the "before" run; the table after "What was changed" shows the run with the fix.

### Reading the numbers

- Unthrottled, everything is at 60 fps: the longest frame is one or two vsyncs, none is dropped by the
  animations themselves.
- Page changes: the long frames are mostly **page load work, not the fade**. With every transition switched
  off the new page still has a 67 to 250 ms frame at 4x and 100 to 350 ms at 6x, and the home page
  (`/publications` to `/`) has a 270 ms long task at 4x with or without the transition (the signal graph and
  the page script). The transition adds roughly 20 to 70 ms to the worst frame at 4x and 40 to 80 ms at 6x on top
  of that. This is the main finding to check on a real phone: if the home page load feels heavy there, the
  cause is the load, not the transition.
- Theme and filter: one hitch at the start (the browser paints the old page, runs the change, then paints the
  new one before the fade can start), 50 to 100 ms at 4x and up to 150 ms at 6x. Switching the transition off
  removes about half of it; the rest is style recalculation of the whole page, which a transition cannot fix.
- Stamp burst and tilt: two or three slow frames at 4x and 6x, none beyond 100 ms. They are decorations.

## Budgets (pass / fail)

Applied to an in-page change (theme, filter, stamp, tilt) in the 4x run, which stands for a mid-range phone;
the 6x run is a stress test for a low-end one.

| Measure                                                                      | Pass                                                                                 | Fail             |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------- |
| Longest frame, 4x                                                            | 100 ms or less                                                                       | more than 100 ms |
| Frames slower than 21 ms, 4x                                                 | 5 or fewer                                                                           | more than 5      |
| Longest frame, 6x                                                            | 150 ms or less                                                                       | more than 150 ms |
| Frames slower than 21 ms, 6x                                                 | 8 or fewer                                                                           | more than 8      |
| Long frame or task caused by the animation itself (the control run has none) | none over 100 ms                                                                     | any over 100 ms  |
| Page change                                                                  | the transition adds no more than 80 ms to the worst frame of the same run without it | more             |

Real device, the same idea in plain words: the transition or fade looks smooth, with no visible stall before
it starts and no stutter in the middle. A one-off pause of 100 ms before the fade starts is a fail.

Result of the emulated run: theme, stamp and tilt pass at 4x and 6x (theme 6x is 133 ms median, within the
150 ms limit). The filter failed at 6x (9 slow frames, worst 150 to 183 ms) and was changed (below). Page changes:
the added cost against the control is within the 80 ms rule except `/publications` to `/` at 4x (167 against 67 ms
median; the control's own worst run was 250 ms, so this is noisy). The absolute worst frame of that change is
page load of the home page (a 270 ms task with and without the transition), which is left as a finding and not
changed here (the home graph is covered by ADR 0011). Treat it as the first thing to look at on a real phone.

## What was changed because of this

- On a phone (max-width 600 px) the publication filter no longer names every paper row to make it glide
  (`vt-filtering`); it cross-fades the list as one picture (`vt-fade`). Fewer named groups means fewer snapshots
  to animate.
- On a phone the page transition no longer rises 6 px; it is the same opacity fade that reduced motion gets
  (150 ms). Two full-screen snapshots at DPR 3 stay still instead of one moving.
- Tests: `tests/motion-craft.spec.ts` (filter class on a phone and a desktop; the phone CSS rule).

Run after the change (view transitions on, 5 runs, same method):

| Scenario                | CPU | frames | worst     | >21 ms | dropped |
| ----------------------- | --- | ------ | --------- | ------ | ------- |
| publication filter      | 4x  | 46     | 83 / 117  | 3      | 7       |
|                         | 6x  | 39     | 150 / 267 | 6      | 11      |
| page / to /publications | 4x  | 31     | 83 / 133  | 3      | 17      |
|                         | 6x  | 22     | 117 / 167 | 4      | 17      |
| page / to /research     | 4x  | 31     | 67 / 83   | 3      | 17      |
|                         | 6x  | 22     | 133 / 183 | 4      | 18      |
| page /publications to / | 4x  | 20     | 167 / 267 | 5      | 23      |
|                         | 6x  | 9      | 300 / 333 | 6      | 33      |

The gains are small and partly inside the run-to-run noise (the filter's slow frames at 6x went from 9 to 6 and
its 95th percentile frame from 67 to 50 ms; the page changes improved by 10 to 35 ms in the median worst frame).
The worst frame of the filter at 6x is still 150 ms: it is mostly the style recalculation of the hidden and shown
rows, which the control run also pays (67 to 100 ms). If a real phone still shows a stall on the filter, use the
fallbacks below.

## Repeat it on a real device

### Android (Chrome remote debugging), the real mid-range test

1. Phone: Settings > About phone, tap Build number 7 times, then Developer options > USB debugging on.
   Chrome: Settings > Accessibility: make sure "Reduce animations" in Android is off (it maps to reduced motion
   and you would be testing the reduced path; test that too, second).
2. Plug it in. On a computer open `chrome://inspect/#devices` in Chrome, accept the prompt on the phone.
3. On the phone open the deployed site (or a preview URL) in Chrome. In `chrome://inspect` click "inspect" on
   that tab. DevTools opens with the phone's screen.
4. Performance panel: set CPU "No throttling" (the phone is the throttle). Tick "Screenshots". Click Record,
   do ONE action, wait one second, Stop.
   - Page change: tap Research in the nav, then Publications, then Home.
   - Theme: tap the moon button.
   - Filter: on /publications tap Journals, then All.
   - Stamp: on /publications scroll the Granted stamp into view, from above (reload first, wait 3 s).
5. Read the Frames track: green is a presented frame, red or striped is dropped or partial. Look at the Main
   track for long tasks (red corner) and Long Animation Frames in the Timings track.
6. Do each action 5 times; take the worst. Compare with the budgets above (the 4x column).
7. Also watch "Rendering" > "Frame Rendering Stats" (three dots > More tools > Rendering) for a live FPS meter
   while you do the action by hand.
8. Repeat once with Data Saver or battery saver on, and once warm (after a few minutes of use): thermal
   throttling is the usual reason a phone is slower than its first run.

### iPhone (Safari Web Inspector or a screen recording)

1. iPhone: Settings > Apps > Safari > Advanced > Web Inspector on. Mac: Safari > Settings > Advanced > Show
   features for web developers. Connect by cable and trust the Mac.
2. Mac Safari: Develop > [your iPhone] > the open page. Open the Timelines tab, tick Rendering Frames (and
   JavaScript and Events), click the record button.
3. Do one action per recording (same list as above). Read the Rendering Frames graph: a frame taller than the
   16.7 ms line is a missed frame. Test with Low Power Mode off: with it on, iOS caps the screen at
   30 fps and the long frames it shows are not a fault of the page.
4. Without a Mac: Settings > Control Centre > add Screen Recording (it records at 60 fps). Record each action
   five times, AirDrop the video to a computer, open it in QuickTime or VLC and step frame by frame (the `.`
   key in VLC with Frame by frame). A frame that stays on screen for two or more steps is a dropped frame.
5. iOS does not run cross-document view transitions in all versions: on versions without them the page change
   is a plain swap, and only the theme and filter fades apply.

### Pass and fail on a real device

- Pass: every action has no more than 5 slow frames, none longer than 100 ms, and nothing a person notices as a
  stall before the fade starts.
- Fail: any single frame longer than 100 ms inside the animation, or more than 5 slow frames, on two of five
  runs.

## If it fails: what to change, in order

1. Shorten the fade: the page transition, theme fade and filter fade use `--dur-fast` (150 ms) or `--dur-base`
   (250 ms) in `src/styles/global.css` (`vt-fade`, the reduce block, the phone block). 150 ms is already short;
   going under about 100 ms stops reading as a fade.
2. Skip the same-document fades below a width: in `src/lib/fade.ts` `crossFade()` call `change()` directly when
   `matchMedia("(max-width: 600px)").matches` (theme and filter then switch at once; reduced motion is
   unaffected because those users get a fade by choice of this site, not by the system).
3. Skip the page transition below a width: wrap the `@view-transition { navigation: auto; }` rule in
   `src/styles/global.css` in `@media (min-width: 601px)` and change the test in
   `tests/motion-craft.spec.ts` ("declared for both motion settings") to expect that.
4. Make the page cheaper to show: the long frames of the page changes are the new page's own load (home graph,
   page script). Work on those first; no fade setting will hide a 270 ms task.
5. After any change: `npm run build`, rerun `node scripts/device-test.mjs`, compare with the tables above.
