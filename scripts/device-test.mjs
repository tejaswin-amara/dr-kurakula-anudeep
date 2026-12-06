// Frame cost of the site's motion on an emulated mid-range phone (docs/DEVICE_TEST.md).
// Usage: node scripts/device-test.mjs [baseUrl] [outDir]
//   baseUrl  a running preview (default http://127.0.0.1:4431: `npm run preview -- --port 4431`)
//   outDir   where the JSON result and the Chrome traces go (default ./device-test-out)
// Env: CHROME=/path/to/chrome (default: Playwright's Chromium), REPS=5, RATES=1,4,6, NET=fast4g|fast3g,
//      ONLY=text (run the scenarios whose name contains it), CONTROL=1 (the same runs with every view
//      transition switched off, to separate what the transition costs from what the page load costs)
//
// What it measures, per scenario, CPU throttle rate and repetition: requestAnimationFrame deltas (every
// frame the page produced), Long Animation Frames and long tasks (PerformanceObserver), and a CDP trace
// (dropped frames as the compositor reports them). It is a substitute for a real phone, not a replacement:
// an emulated phone still runs on the host's GPU path and host cores. Throttling scales main-thread time only.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://127.0.0.1:4431";
const outDir = process.argv[3] ?? "device-test-out";
const reps = Number(process.env.REPS ?? 5);
const rates = (process.env.RATES ?? "1,4,6").split(",").map(Number);
const NETS = {
  fast4g: {
    latency: 60,
    downloadThroughput: (9 * 1024 * 1024) / 8,
    uploadThroughput: (1.5 * 1024 * 1024) / 8,
  },
  fast3g: {
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  },
};
const control = process.env.CONTROL === "1";
const net = NETS[process.env.NET ?? "fast4g"];
mkdirSync(outDir, { recursive: true });

const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (Linux; Android 13; SM-A536B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36",
};
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 };

// Runs in every page before its own scripts: navigator.webdriver false (the theme fade is skipped for
// automation otherwise), and a recorder that keeps every frame delta, long task and long animation frame.
const recorder = () => {
  Object.defineProperty(navigator, "webdriver", { get: () => false });
  const rec = { frames: [], loaf: [], tasks: [] };
  window.__rec = rec;
  let last = 0;
  const loop = (t) => {
    if (last) rec.frames.push([t, t - last]);
    last = t;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  for (const [type, list] of [
    ["long-animation-frame", rec.loaf],
    ["longtask", rec.tasks],
  ]) {
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) list.push([e.startTime, e.duration]);
      }).observe({ type, buffered: true });
    } catch {}
  }
};

async function session(browser, kind, rate) {
  const context = await browser.newContext(kind === "phone" ? PHONE : DESKTOP);
  await context.addInitScript(recorder);
  if (control) {
    // no cross-document transition (the at-rule is cut out of the CSS), no same-document one (the event is eaten)
    await context.addInitScript(() =>
      addEventListener("crossfade", (e) => e.stopImmediatePropagation(), true),
    );
    await context.route("**/*", async (route) => {
      const type = route.request().resourceType();
      if (type !== "document" && type !== "stylesheet") return route.continue();
      const res = await route.fetch();
      const body = (await res.text()).replace(
        /@view-transition\s*\{\s*navigation:\s*auto;?\s*\}/g,
        "",
      );
      await route.fulfill({ response: res, body });
    });
  }
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, ...net });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  return { context, page, cdp };
}

async function startTrace(cdp) {
  const events = [];
  cdp.on("Tracing.dataCollected", (d) => events.push(...d.value));
  await cdp.send("Tracing.start", {
    transferMode: "ReportEvents",
    traceConfig: {
      includedCategories: [
        "benchmark",
        "cc",
        "viz",
        "devtools.timeline",
        "disabled-by-default-devtools.timeline.frame",
        "disabled-by-default-devtools.timeline",
      ],
    },
  });
  return events;
}
async function stopTrace(cdp, events, file) {
  const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.end");
  await done;
  if (file) writeFileSync(file, JSON.stringify(events));
  let dropped = 0;
  let presented = 0;
  for (const e of events) {
    if (e.name === "PipelineReporter" && e.ph === "b") {
      const s = e.args?.frame_reporter?.state;
      if (s === "STATE_DROPPED") dropped++;
      else if (s === "STATE_PRESENTED_ALL" || s === "STATE_PRESENTED_PARTIAL") presented++;
    }
  }
  return { dropped, presented };
}

/** Reads the recorder between two page times (ms since the page's time origin). */
const read = (page, from, to) =>
  page.evaluate(
    ([a, b]) => {
      const r = window.__rec;
      const inside = (x) => x[0] >= a && x[0] <= b;
      return {
        deltas: r.frames.filter(inside).map((x) => x[1]),
        loaf: r.loaf.filter(inside).map((x) => x[1]),
        tasks: r.tasks.filter(inside).map((x) => x[1]),
      };
    },
    [from, to],
  );
const now = (page) => page.evaluate(() => performance.now());
const settle = (page, ms = 700) => page.waitForTimeout(ms);

function summarise(raw, trace) {
  const d = raw.deltas;
  const sorted = [...d].sort((a, b) => a - b);
  const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
  return {
    frames: d.length,
    worstMs: Math.round(Math.max(0, ...d) * 10) / 10,
    p95Ms: Math.round(q(0.95) * 10) / 10,
    over16: d.filter((x) => x > 16.7 * 1.25).length, // a frame that took more than 1.25 vsyncs
    over33: d.filter((x) => x > 33.4 * 1.25).length, // two or more vsyncs missed in a row
    loafMaxMs: Math.round(Math.max(0, ...raw.loaf)),
    longTaskMaxMs: Math.round(Math.max(0, ...raw.tasks)),
    dropped: trace.dropped,
    presented: trace.presented,
  };
}

// Each scenario returns { raw, trace } for one repetition. `rate` is the CPU throttle.
const scenarios = {
  async nav(browser, rate, from, link, name) {
    const { context, page, cdp } = await session(browser, "phone", rate);
    await page.goto(base + from, { waitUntil: "load" });
    await settle(page, 1500);
    const events = await startTrace(cdp);
    await page
      .locator(`.site-nav a[href="${link}"], a.brand[href="${link}"], a.btn[href="${link}"]`)
      .first()
      .click();
    await page.waitForURL(`**${link}`);
    await settle(page, 900);
    const raw = await read(page, 0, 900);
    const trace = await stopTrace(cdp, events, join(outDir, `trace-${name}-x${rate}.json`));
    await context.close();
    return { raw, trace };
  },
  async theme(browser, rate) {
    const { context, page, cdp } = await session(browser, "phone", rate);
    await page.goto(`${base}/publications`, { waitUntil: "load" });
    await settle(page, 1500);
    const events = await startTrace(cdp);
    const t0 = await now(page);
    await page.getByRole("button", { name: "Dark mode" }).click();
    await settle(page, 700);
    const raw = await read(page, t0, t0 + 700);
    const trace = await stopTrace(cdp, events, join(outDir, `trace-theme-x${rate}.json`));
    await context.close();
    return { raw, trace };
  },
  async filter(browser, rate) {
    const { context, page, cdp } = await session(browser, "phone", rate);
    await page.goto(`${base}/publications`, { waitUntil: "load" });
    await settle(page, 1500);
    const events = await startTrace(cdp);
    const t0 = await now(page);
    await page.getByRole("button", { name: /^Journals/ }).click();
    await settle(page, 900);
    const raw = await read(page, t0, t0 + 900);
    const trace = await stopTrace(cdp, events, join(outDir, `trace-filter-x${rate}.json`));
    await context.close();
    return { raw, trace };
  },
  async stamp(browser, rate) {
    const { context, page, cdp } = await session(browser, "phone", rate);
    await page.goto(`${base}/publications`, { waitUntil: "load" });
    await settle(page, 3000); // the physics chunk loads at idle
    await page.evaluate(() => window.scrollTo(0, 0));
    await settle(page, 300);
    const events = await startTrace(cdp);
    const t0 = await now(page);
    await page
      .locator(".stamp-granted")
      .first()
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await settle(page, 1800);
    const raw = await read(page, t0, t0 + 1800);
    const trace = await stopTrace(cdp, events, join(outDir, `trace-stamp-x${rate}.json`));
    await context.close();
    return { raw, trace };
  },
  async tilt(browser, rate) {
    // a fine pointer, so a desktop-class viewport: tilt never runs on a touch phone
    const { context, page, cdp } = await session(browser, "desktop", rate);
    await page.goto(`${base}/publications`, { waitUntil: "load" });
    await settle(page, 3000);
    const card = page.locator(".cert").first();
    await card.scrollIntoViewIfNeeded();
    await settle(page, 1800);
    const box = await card.boundingBox();
    const events = await startTrace(cdp);
    const t0 = await now(page);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      await page.mouse.move(
        box.x + box.width / 2 + Math.cos(a) * box.width * 0.4,
        box.y + box.height / 2 + Math.sin(a) * box.height * 0.4,
      );
      await page.waitForTimeout(16);
    }
    await page.mouse.move(2, 2);
    await settle(page, 600);
    const raw = await read(page, t0, t0 + 1500);
    const trace = await stopTrace(cdp, events, join(outDir, `trace-tilt-x${rate}.json`));
    await context.close();
    return { raw, trace };
  },
};

const plan = [
  ["page / to /publications", (b, r) => scenarios.nav(b, r, "/", "/publications", "nav-pub")],
  ["page / to /research", (b, r) => scenarios.nav(b, r, "/", "/research", "nav-res")],
  ["page /publications to /", (b, r) => scenarios.nav(b, r, "/publications", "/", "nav-home")],
  ["theme cross-fade", (b, r) => scenarios.theme(b, r)],
  ["publication filter", (b, r) => scenarios.filter(b, r)],
  ["stamp burst", (b, r) => scenarios.stamp(b, r)],
  ["card tilt (fine pointer)", (b, r) => scenarios.tilt(b, r)],
];

const only = process.env.ONLY;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"],
});
const results = [];
console.log(control ? "CONTROL: view transitions off" : "view transitions on");
for (const [label, run] of plan) {
  if (only && !label.includes(only)) continue;
  for (const rate of rates) {
    const runs = [];
    for (let i = 0; i < reps; i++) {
      const { raw, trace } = await run(browser, rate);
      runs.push(summarise(raw, trace));
    }
    const med = (k) =>
      [...runs.map((r) => r[k])].sort((a, b) => a - b)[Math.floor(runs.length / 2)];
    const worst = (k) => Math.max(...runs.map((r) => r[k]));
    const row = {
      label,
      rate,
      reps,
      frames: med("frames"),
      worstMsMedian: med("worstMs"),
      worstMsMax: worst("worstMs"),
      p95Median: med("p95Ms"),
      over16Median: med("over16"),
      over16Max: worst("over16"),
      over33Max: worst("over33"),
      loafMaxMs: worst("loafMaxMs"),
      longTaskMaxMs: worst("longTaskMaxMs"),
      droppedMedian: med("dropped"),
      droppedMax: worst("dropped"),
    };
    results.push(row);
    console.log(JSON.stringify(row));
    writeFileSync(
      join(outDir, "results.partial.json"),
      JSON.stringify({ control, results }, null, 2),
    );
  }
}
await browser.close();
writeFileSync(
  join(outDir, "results.json"),
  JSON.stringify({ control, net: process.env.NET ?? "fast4g", results }, null, 2),
);
