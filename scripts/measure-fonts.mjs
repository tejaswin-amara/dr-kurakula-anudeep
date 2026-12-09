// Controlled comparison of font preload configurations. See docs/FONT_LOADING.md for method and numbers.
// Usage: npm run build && node scripts/measure-fonts.mjs [--runs 5] [--port 4426] [--out result.json]
//        [--routes /,/publications] [--cfgs A,B,C] [--only slow|fast]
// Serves ./dist itself and rewrites the <link rel="preload" as="font"> lines per configuration, so one
// build is compared under identical conditions. Needs playwright (already a dev dependency) and Chromium.
import { readFile, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "@playwright/test";

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const RUNS = Number(arg("runs", 5));
const PORT = Number(arg("port", 4426));
const OUT = arg("out", "");
const EXE = process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium";
const DIST = join(process.cwd(), "dist");
const ROUTES = arg("routes", "/,/research/hess-protection,/publications").split(",");
const CFGS = arg("cfgs", "A,B,C,D,E,F").split(",");
const ONLY = arg("only", "");
// Slow 4G: ~400 ms RTT, 180 KB/s
const NET = {
  offline: false,
  latency: 400,
  downloadThroughput: 180 * 1024,
  uploadThroughput: 180 * 1024,
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain",
  ".xml": "application/xml",
};
const preloadRe = /<link rel="preload" href="([^"]*(fraunces|geist)[^"]*\.woff2)"[^>]*>/g;
const rewrite = (html, c) => {
  const links = [...html.matchAll(preloadRe)].map((m) => ({ tag: m[0], href: m[1], kind: m[2] }));
  let out = html;
  for (const l of links) out = out.replace(l.tag, "");
  const mk = (l, extra = "") =>
    `<link rel="preload" href="${l.href}" as="font" type="font/woff2" crossorigin${extra}>`;
  const fr = links.find((l) => l.kind === "fraunces");
  const ge = links.find((l) => l.kind === "geist");
  const sel = {
    A: [fr && mk(fr), ge && mk(ge)],
    B: [],
    C: [ge && mk(ge)],
    D: [fr && mk(fr)],
    E: [fr && mk(fr, ' fetchpriority="high"'), ge && mk(ge, ' fetchpriority="low"')],
    F: [ge && mk(ge), fr && mk(fr)],
  }[c]
    .filter(Boolean)
    .join("");
  return out.replace("</head>", `${sel}</head>`);
};
let cfg = "A";
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname.startsWith("/__cfg/")) {
    cfg = url.pathname.slice(7);
    res.end("ok");
    return;
  }
  const p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(DIST, p);
  try {
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
  } catch {
    try {
      await stat(`${file}.html`);
      file = `${file}.html`;
    } catch {}
  }
  try {
    let body = await readFile(file);
    const ext = extname(file);
    const headers = { "Content-Type": MIME[ext] ?? "application/octet-stream" };
    headers["Cache-Control"] = p.startsWith("/_astro/")
      ? "public, max-age=31536000, immutable"
      : "public, max-age=0, must-revalidate";
    if (ext === ".html") body = Buffer.from(rewrite(body.toString("utf8"), cfg));
    res.writeHead(200, headers);
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("nf");
  }
});
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));

const INIT = () => {
  Object.defineProperty(navigator, "webdriver", { get: () => false });
  const W = {
    lcp: null,
    cls: 0,
    shifts: [],
    fcp: null,
    fonts: [],
    h1: [],
    lead: [],
    page: [],
  };
  window.__m = W;
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (e.name === "first-contentful-paint") W.fcp = e.startTime;
  }).observe({ type: "paint", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      const el = e.element;
      const r = el?.getBoundingClientRect();
      W.lcp = {
        t: e.startTime,
        size: e.size,
        tag: el?.tagName,
        cls: el?.className?.toString().slice(0, 40),
        text: el?.textContent?.trim().slice(0, 40),
        family: el ? getComputedStyle(el).fontFamily.split(",")[0] : null,
        rect: r ? [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10] : null,
      };
    }
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries())
      if (!e.hadRecentInput) {
        W.cls += e.value;
        W.shifts.push([Math.round(e.startTime), e.value]);
      }
  }).observe({ type: "layout-shift", buffered: true });
  document.addEventListener("DOMContentLoaded", () => {
    document.fonts.addEventListener("loadingdone", (ev) => {
      for (const f of ev.fontfaces)
        W.fonts.push([f.family.replace(/ Variable/, ""), Math.round(performance.now())]);
    });
    const h = document.querySelector("h1");
    const lead = document.querySelector("p.lead");
    let last = "";
    let lastLead = "";
    let lastPage = "";
    const tick = () => {
      if (h) {
        const r = h.getBoundingClientRect();
        const s = `${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}`;
        if (s !== last) {
          W.h1.push([Math.round(performance.now()), s]);
          last = s;
        }
      }
      if (lead) {
        const r = lead.getBoundingClientRect();
        const s = `${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}`;
        if (s !== lastLead) {
          W.lead.push([Math.round(performance.now()), s]);
          lastLead = s;
        }
      }
      const ph = String(document.documentElement.scrollHeight);
      if (ph !== lastPage) {
        W.page.push([Math.round(performance.now()), ph]);
        lastPage = ph;
      }
      if (performance.now() < 20000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
};

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const stat3 = (a) =>
  a.length
    ? {
        med: +median(a).toFixed(1),
        min: +Math.min(...a).toFixed(1),
        max: +Math.max(...a).toFixed(1),
      }
    : null;

async function once(browser, route, c, throttled) {
  await fetch(`http://127.0.0.1:${PORT}/__cfg/${c}`);
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (throttled) {
    await cdp.send("Network.emulateNetworkConditions", NET);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: "load", timeout: 120000 });
  await page.waitForTimeout(throttled ? 4000 : 1500);
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const res = performance
      .getEntriesByType("resource")
      .filter((r) => /\.woff2/.test(r.name))
      .map((r) => [
        r.name.split("/").pop().split(".")[0],
        Math.round(r.startTime),
        Math.round(r.responseEnd),
      ]);
    return { ...window.__m, res };
  });
  await ctx.close();
  return m;
}

const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
const results = {};
const modes = ONLY === "slow" ? [true] : ONLY === "fast" ? [false] : [true, false];
for (const throttled of modes) {
  for (const route of ROUTES) {
    for (const c of CFGS) {
      const runs = [];
      const n = throttled ? RUNS : Math.max(3, RUNS - 2);
      for (let i = 0; i < n; i++) runs.push(await once(browser, route, c, throttled));
      const key = `${throttled ? "slow4g" : "unthrottled"} ${route} ${c}`;
      const fr = (r) => r.fonts.filter((f) => f[0] === "Fraunces").map((f) => f[1])[0];
      const ge = (r) => r.fonts.filter((f) => f[0] === "Geist").map((f) => f[1])[0];
      const dim = (r, i) =>
        r.h1.length > 1
          ? Math.abs(
              Number.parseFloat(r.h1.at(-1)[1].split("x")[i]) -
                Number.parseFloat(r.h1[0][1].split("x")[i]),
            )
          : 0;
      const dimOf = (a, i) =>
        a.length > 1
          ? Math.abs(
              Number.parseFloat(a.at(-1)[1].split("x")[i]) -
                Number.parseFloat(a[0][1].split("x")[i]),
            )
          : 0;
      results[key] = {
        fcp: stat3(runs.map((r) => r.fcp).filter((x) => x != null)),
        lcp: stat3(runs.map((r) => r.lcp?.t).filter((x) => x != null)),
        cls: stat3(runs.map((r) => r.cls)),
        fraunces_ready: stat3(runs.map(fr).filter((x) => x != null)),
        geist_ready: stat3(runs.map(ge).filter((x) => x != null)),
        // positive: text was painted in the fallback and swapped this many ms after first paint
        fraunces_swap_after_fcp: stat3(
          runs
            .map((r) => (fr(r) != null && r.fcp != null ? fr(r) - r.fcp : null))
            .filter((x) => x != null),
        ),
        h1_dw: stat3(runs.map((r) => dim(r, 0))),
        h1_dh: stat3(runs.map((r) => dim(r, 1))),
        lead_dh: stat3(runs.map((r) => dimOf(r.lead, 1))),
        page_dh: stat3(
          runs.map((r) =>
            r.page.length > 1 ? Math.abs(Number(r.page.at(-1)[1]) - Number(r.page[0][1])) : 0,
          ),
        ),
        lcp_el: runs
          .map((r) => `${r.lcp?.tag}.${r.lcp?.cls}|${r.lcp?.family}|${r.lcp?.rect}`)
          .filter((v, i, a) => a.indexOf(v) === i),
        raw: runs.map((r) => ({
          fcp: r.fcp,
          lcp: r.lcp?.t,
          cls: r.cls,
          fonts: r.fonts,
          h1: r.h1,
          lead: r.lead,
          page: r.page,
          res: r.res,
          shifts: r.shifts,
        })),
      };
      const k = results[key];
      console.log(
        key,
        "FCP",
        JSON.stringify(k.fcp),
        "LCP",
        JSON.stringify(k.lcp),
        "CLS",
        JSON.stringify(k.cls),
        "leadDH",
        JSON.stringify(k.lead_dh),
        "pageDH",
        JSON.stringify(k.page_dh),
        "h1dW",
        JSON.stringify(k.h1_dw),
        "frSwap",
        JSON.stringify(k.fraunces_swap_after_fcp),
      );
    }
  }
}
await browser.close();
server.close();
if (OUT) await writeFile(OUT, JSON.stringify(results, null, 1));
