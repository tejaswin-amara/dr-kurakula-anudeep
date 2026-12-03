import { expect, type Page, test } from "@playwright/test";

// Motion robustness: every reveal is triggered once and ends in the finished state, whatever the
// route to it (scrolling, no JavaScript, reduced motion). Layout must not shift.

const PAGES = [
  "/",
  "/research/",
  "/research/hess-protection",
  "/research/component-digital-twin",
  "/research/embedded-iot",
  "/about",
  "/teaching",
  "/publications",
  "/cv",
  "/contact",
  "/accessibility",
];

const SIZES = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

/** Automated browsers skip reveals on purpose (static captures); these tests want the real behaviour. */
async function realBrowser(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
  });
}

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = await page.evaluate(() => innerHeight);
  for (let y = 0; y <= height; y += Math.round(vh * 0.5)) {
    await page.evaluate((top) => scrollTo(0, top), y);
    await page.waitForTimeout(70);
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1300);
}

/** The finished state of the research circuit: nothing hidden, drawn or scaled away. */
async function circuitIsFinished(page: Page) {
  // the figures loop; a paused figure shows its finished picture
  const loop = page.locator("[data-loop-toggle]");
  if (await loop.isVisible()) await loop.click();
  const bad = await page.evaluate(() => {
    const problems: string[] = [];
    const items = document.querySelectorAll(".circuit-item");
    if (!items.length) problems.push("no circuit items");
    for (const el of document.querySelectorAll(".circuit-item .symbol :is(.wire, .plate, .body)")) {
      const cs = getComputedStyle(el);
      if (cs.strokeDashoffset !== "0px" && cs.strokeDashoffset !== "none")
        problems.push(`symbol dashoffset ${cs.strokeDashoffset}`);
      if (cs.opacity !== "1") problems.push(`symbol opacity ${cs.opacity}`);
    }
    for (const el of document.querySelectorAll(".circuit-item .symbol .pip")) {
      if (getComputedStyle(el).opacity !== "1") problems.push("pip hidden");
    }
    for (const el of document.querySelectorAll(".mini-bar, .mini-dot, .mini-node, .mini-hub")) {
      if (!el.getClientRects().length) continue; // the figures are hidden on narrow screens
      const t = getComputedStyle(el).transform;
      if (t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)")
        problems.push(`${el.getAttribute("class")} transform ${t}`);
    }
    for (const el of document.querySelectorAll(".mini-rule, .mini-link")) {
      if (!el.getClientRects().length) continue;
      const cs = getComputedStyle(el);
      if (cs.strokeDashoffset !== "0px" && cs.strokeDashoffset !== "none")
        problems.push(`mini line dashoffset ${cs.strokeDashoffset}`);
    }
    if (document.querySelectorAll(".mini-bar, .mini-dot, .mini-node").length === 0)
      problems.push("no mini marks");
    if (document.querySelectorAll(".rv-wait").length) problems.push(".rv-wait present");
    return problems;
  });
  expect(bad).toEqual([]);
  // Three symbols on the index, all with drawn strokes.
  expect(await page.locator(".circuit-item > .symbol").count()).toBeGreaterThanOrEqual(3);
}

for (const size of SIZES) {
  test.describe(`scroll reveals at ${size.width}`, () => {
    test.use({ viewport: size });
    for (const path of PAGES) {
      test(`${path} ends fully revealed`, async ({ page }) => {
        await realBrowser(page);
        await page.goto(path);
        await page.waitForLoadState("load");
        const waited = await page.evaluate(() => document.querySelectorAll(".rv-wait").length);
        await scrollThrough(page);
        const left = await page.evaluate(() =>
          Array.from(document.querySelectorAll(".rv-wait")).map(
            (el) => `${el.tagName}.${el.className}`,
          ),
        );
        expect(left, `${waited} elements waited, these never revealed`).toEqual([]);
        // every revealed element also carries rv-in, never both
        expect(await page.locator(".rv-wait.rv-in").count()).toBe(0);
        if (path === "/research/") await circuitIsFinished(page);
      });
    }

    test("a figure taller than the viewport still reveals", async ({ page }) => {
      await realBrowser(page);
      await page.goto("/research/component-digital-twin");
      const figures = page.locator(".figure");
      const n = await figures.count();
      expect(n).toBeGreaterThan(0);
      await scrollThrough(page);
      expect(await page.locator(".figure.rv-wait").count()).toBe(0);
      for (let i = 0; i < n; i++) {
        await expect(figures.nth(i)).not.toHaveClass(/rv-wait/);
      }
    });
  });
}

test.describe("default is the finished state", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.describe("JavaScript disabled", () => {
    test.use({ javaScriptEnabled: false });
    test("research index shows all symbols and mini charts", async ({ page }) => {
      await page.goto("/research/");
      await circuitIsFinished(page);
      expect(await page.locator(".circuit-item .mini").count()).toBe(3);
    });
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("research index shows all symbols and mini charts", async ({ page }) => {
      await realBrowser(page);
      await page.goto("/research/");
      await page.waitForTimeout(300);
      await circuitIsFinished(page);
      expect(await page.locator(".circuit-item .mini").count()).toBe(3);
      await scrollThrough(page);
      await circuitIsFinished(page);
    });
    for (const path of PAGES) {
      test(`${path} hides nothing`, async ({ page }) => {
        await realBrowser(page);
        await page.goto(path);
        expect(await page.locator(".rv-wait").count()).toBe(0);
      });
    }
  });

  test("automated captures skip the waiting state", async ({ page }) => {
    await page.goto("/research/");
    expect(await page.locator(".rv-wait").count()).toBe(0);
  });
});

test.describe("trace", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  for (const path of ["/research/", "/about", "/teaching"]) {
    test(`${path} trace head is complete at the end of the page`, async ({ page }) => {
      await page.goto(path);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(400);
      const progress = await page.evaluate(
        () =>
          document
            .getAnimations()
            .find((a) => (a as CSSAnimation).animationName === "trace-head")
            ?.effect?.getComputedTiming().progress,
      );
      expect(progress).toBe(1);
    });
  }
});

test.describe("layout shift", () => {
  for (const [width, height, path] of [
    [1440, 900, "/"],
    [1440, 900, "/research/hess-protection"],
    [1440, 900, "/about"],
    [1280, 720, "/"],
  ] as const) {
    test(`${path} shifts less than 0.01 at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await realBrowser(page);
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number };
        w.__cls = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as {
            value: number;
            hadRecentInput: boolean;
          }[]) {
            if (!e.hadRecentInput) w.__cls += e.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(path);
      await page.waitForLoadState("load");
      await page.waitForTimeout(800);
      await scrollThrough(page);
      const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
      expect(cls).toBeLessThan(0.01);
    });
  }
});
