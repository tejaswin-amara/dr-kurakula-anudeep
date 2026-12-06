// Apple HIG review (docs/APPLE_HIG_REVIEW.md): the layout must survive the browser's default font size
// set to 200% (typography.md > Supporting Dynamic Type), and a link that stands on its own line must be
// a full-size touch target (accessibility.md > Mobility). The second half (docs/APPLE_FIX_PLAN.md F4) holds
// the phone header and the headings to the same standard at 125, 150 and 200 % text.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type BrowserContext, chromium, expect, type TestInfo, test } from "@playwright/test";

const routes = [
  "/",
  "/research",
  "/research/hess-protection",
  "/research/component-digital-twin",
  "/research/embedded-iot",
  "/publications",
  "/teaching",
  "/about",
  "/contact",
  "/cv",
  "/accessibility",
  "/404",
];

test("no page-level horizontal scroll with the default font size at 200% (phone and desktop)", async ({
  baseURL,
}, testInfo) => {
  const dir = mkdtempSync(join(tmpdir(), "pw-bigtext-"));
  mkdirSync(join(dir, "Default"));
  // Chromium's own "font size" setting: the browser-level equivalent of Dynamic Type. rem and rem-based
  // media queries follow it, which an inline html font-size would not reproduce.
  writeFileSync(
    join(dir, "Default", "Preferences"),
    JSON.stringify({ webkit: { webprefs: { default_font_size: 32, minimum_font_size: 0 } } }),
  );
  const executablePath = testInfo.project.use.launchOptions?.executablePath;
  const context = await chromium.launchPersistentContext(dir, {
    executablePath,
    // CI has no executablePath: the full Chromium (new headless) reads the Preferences file, the old
    // headless shell ignores the font-size setting
    channel: executablePath ? undefined : "chromium",
    args: ["--no-sandbox"],
    viewport: { width: 390, height: 800 },
  });
  try {
    for (const width of [390, 1280]) {
      for (const route of routes) {
        const page = await context.newPage();
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`${baseURL}${route}`);
        const m = await page.evaluate(() => ({
          root: getComputedStyle(document.documentElement).fontSize,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }));
        expect(m.root, "the font-size preference reaches the page").toBe("32px");
        expect(m.overflow, `${route} at ${width}px, text 200%`).toBeLessThanOrEqual(0);
        await page.close();
      }
    }
  } finally {
    await context.close();
  }
});

test("links that stand on their own line are 44 px tall", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/", "/contact", "/research/hess-protection", "/research/embedded-iot"]) {
    await page.goto(route);
    const heights = await page.$$eval("a.go-link", (els) =>
      els.map((e) => Math.round(e.getBoundingClientRect().height)),
    );
    expect(heights.length, `${route} has go-links`).toBeGreaterThan(0);
    for (const h of heights) expect(h, route).toBeGreaterThanOrEqual(44);
  }
});

/** A browser whose default font size is `pct` percent of 16 px: Chromium's own text-size setting. */
async function textSizeContext(testInfo: TestInfo, pct: number): Promise<BrowserContext> {
  const dir = mkdtempSync(join(tmpdir(), "pw-bigtext-"));
  mkdirSync(join(dir, "Default"));
  writeFileSync(
    join(dir, "Default", "Preferences"),
    JSON.stringify({
      webkit: {
        webprefs: { default_font_size: Math.round((16 * pct) / 100), minimum_font_size: 0 },
      },
    }),
  );
  return chromium.launchPersistentContext(dir, {
    executablePath: testInfo.project.use.launchOptions?.executablePath,
    args: ["--no-sandbox"],
    viewport: { width: 390, height: 800 },
    reducedMotion: "reduce",
  });
}

const contentRoutes = routes.filter((r) => r !== "/404");

test("at 200% text on a 390 px phone no heading word is wider than its line (nothing breaks mid-word)", async ({
  baseURL,
}, testInfo) => {
  const context = await textSizeContext(testInfo, 200);
  try {
    for (const route of contentRoutes) {
      const page = await context.newPage();
      await page.setViewportSize({ width: 390, height: 800 });
      await page.goto(`${baseURL}${route}`);
      await page.evaluate(() => document.fonts.ready);
      const wide = await page.evaluate(() => {
        const out: string[] = [];
        for (const h of document.querySelectorAll<HTMLElement>("h1, h2, h3")) {
          const cs = getComputedStyle(h);
          const box =
            h.clientWidth - Number.parseFloat(cs.paddingLeft) - Number.parseFloat(cs.paddingRight);
          const keep = h.style.cssText;
          // measure each word on one line, without hyphenation: if it fits here it never needs a break
          h.style.whiteSpace = "nowrap";
          h.style.hyphens = "none";
          const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            for (const m of (n.textContent ?? "").matchAll(/[^\s\-\u2013\u2014/]+/g)) {
              const r = document.createRange();
              r.setStart(n, m.index ?? 0);
              r.setEnd(n, (m.index ?? 0) + m[0].length);
              if (r.getBoundingClientRect().width > box + 0.5) out.push(`${h.tagName} ${m[0]}`);
            }
          }
          h.style.cssText = keep;
        }
        return out;
      });
      expect(wide, `${route}: words wider than the line`).toEqual([]);
      await page.close();
    }
  } finally {
    await context.close();
  }
});

test("no sideways scroll at 200% text on a 320 px phone either", async ({ baseURL }, testInfo) => {
  const context = await textSizeContext(testInfo, 200);
  try {
    for (const route of contentRoutes) {
      const page = await context.newPage();
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(`${baseURL}${route}`);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over, `${route} at 320 px, text 200%`).toBeLessThanOrEqual(0);
      await page.close();
    }
  } finally {
    await context.close();
  }
});

// Phone header: five 14 px labels share one row wherever 14 px labels fit (the same rule as the CSS: from 19.75 rem
// wide, which is 320 px at the default size and 400 px at 125%); where they cannot, they form a tidy grid. At
// every size and width nothing overflows, nothing is clipped, every label is one line and every target is 44 px.
for (const pct of [100, 125, 150, 200]) {
  test(`phone header at ${pct}% text: 14 px labels, one row where they fit, a tidy grid where not`, async ({
    baseURL,
  }, testInfo) => {
    const context = await textSizeContext(testInfo, pct);
    try {
      for (const width of [320, 360, 390, 400, 430]) {
        const page = await context.newPage();
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`${baseURL}/`);
        await page.evaluate(() => document.fonts.ready);
        const m = await page.evaluate(() => {
          const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
          const links = [...document.querySelectorAll<HTMLElement>(".site-nav a")];
          const boxes = links.map((a) => a.getBoundingClientRect());
          const row = [".brand", ".header-cv", ".theme-toggle"].map((s) =>
            (document.querySelector(s) as HTMLElement).getBoundingClientRect(),
          );
          return {
            root,
            font: Number.parseFloat(getComputedStyle(links[0]).fontSize),
            n: links.length,
            rows: new Set(boxes.map((b) => Math.round(b.top))).size,
            minH: Math.min(...boxes.map((b) => b.height)),
            left: Math.min(...boxes.map((b) => b.left)),
            right: Math.max(...boxes.map((b) => b.right)),
            oneLine: links.every((a) => a.getClientRects().length === 1),
            labelLines: links.every(
              (a) =>
                a.getBoundingClientRect().height <
                  2 * Number.parseFloat(getComputedStyle(a).fontSize) * 1.6 + 1 &&
                a.scrollWidth <= a.clientWidth + 1,
            ),
            rowRight: Math.max(...row.map((b) => b.right)),
            rowLeft: Math.min(...row.map((b) => b.left)),
            overlap: row.some((a, i) =>
              row.some(
                (b, j) =>
                  j > i &&
                  a.left < b.right - 0.5 &&
                  b.left < a.right - 0.5 &&
                  a.top < b.bottom - 0.5 &&
                  b.top < a.bottom - 0.5,
              ),
            ),
            scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        const at = `${width} px, text ${pct}%`;
        expect(m.n, at).toBe(5);
        expect(
          m.font,
          `${at}: label size is 14 px at the default size and scales with the text setting`,
        ).toBeCloseTo(m.root * 0.875, 1);
        expect(m.font).toBeGreaterThanOrEqual(14);
        expect(m.scroll, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
        expect(m.left, `${at}: clipped on the left`).toBeGreaterThanOrEqual(0);
        expect(m.right, `${at}: clipped on the right`).toBeLessThanOrEqual(width);
        expect(m.rowLeft, at).toBeGreaterThanOrEqual(0);
        expect(m.rowRight, `${at}: brand, CV and theme toggle stay on screen`).toBeLessThanOrEqual(
          width,
        );
        expect(m.overlap, `${at}: brand, CV and theme toggle overlap`).toBe(false);
        expect(m.minH, `${at}: 44 px targets`).toBeGreaterThanOrEqual(44);
        expect(m.oneLine, `${at}: a label never breaks`).toBe(true);
        if (width / m.root >= 19.75) expect(m.rows, `${at}: labels fit one row`).toBe(1);
        else expect(m.rows, `${at}: a grid, not one row`).toBeGreaterThan(1);
        await page.close();
      }
    } finally {
      await context.close();
    }
  });
}

test("the five labels share one row at 320, 360 and 390 px at the default size, in 14 px type", async ({
  page,
}) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const m = await page.$$eval(".site-nav a", (els) => ({
      tops: new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size,
      font: getComputedStyle(els[0]).fontSize,
    }));
    expect(m.tops, `${width} px`).toBe(1);
    expect(m.font, `${width} px`).toBe("14px");
  }
});

test("the smallest text keeps its extra tracking, except in the two phone cells where it adds a line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const m = await page.evaluate(() => {
    const stat = [...document.querySelectorAll<HTMLElement>(".stat")].find((s) =>
      s.textContent?.includes("Best paper awards"),
    ) as HTMLElement;
    const meta = stat.querySelector(".meta") as HTMLElement;
    const lh = Number.parseFloat(getComputedStyle(meta).lineHeight);
    return {
      lines: Math.round(meta.getBoundingClientRect().height / lh),
      track: getComputedStyle(meta).letterSpacing,
    };
  });
  await page.goto("/about");
  const tag = await page.$eval(".tag", (e) => getComputedStyle(e).letterSpacing);
  expect(m.lines, "the award names fit two lines at 390 px").toBeLessThanOrEqual(2);
  expect(m.track).toBe("normal");
  expect(tag, "other small text is still opened up").not.toBe("normal");
});
