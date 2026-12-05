import { expect, type Page, test } from "@playwright/test";

// Motion robustness: every reveal is triggered once and ends in the finished state, whatever the
// route to it (scrolling, no JavaScript, reduced motion). Layout must not shift.

const PAGES = ["/", "/about", "/teaching", "/publications", "/cv", "/contact", "/accessibility"];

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
      });
    }
  });
}

test.describe("default is the finished state", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    for (const path of PAGES) {
      test(`${path} hides nothing`, async ({ page }) => {
        await realBrowser(page);
        await page.goto(path);
        expect(await page.locator(".rv-wait").count()).toBe(0);
      });
    }
  });
});

test.describe("trace", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  for (const path of ["/about", "/teaching"]) {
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
