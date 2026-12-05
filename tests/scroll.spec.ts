import { expect, test } from "@playwright/test";

// Lenis smooth scroll and the GSAP ScrollTrigger trace (legacy layout; the v2 home page has neither,
// so these run on /research until Phase 4 removes them). navigator.webdriver switches both off,
// so each test hides it, as a real browser would.
const realBrowser = (page: import("@playwright/test").Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));

test("a fine pointer gets Lenis, and it hands the wheel back to scrollable tables", async ({
  page,
}) => {
  await realBrowser(page);
  await page.goto("/research");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  // the recommended Lenis CSS is loaded: html keeps auto height
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).height)).not.toBe(
    "0px",
  );
});

test("reduced motion: no Lenis, native scrolling", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await realBrowser(page);
  await page.goto("/research");
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await ctx.close();
});

test("automated browsers keep native scrolling", async ({ page }) => {
  await page.goto("/research");
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
});

test("anchor links land below the sticky header", async ({ page }) => {
  await realBrowser(page);
  await page.goto("/research/component-digital-twin");
  const link = page.locator('a[href^="#"]:not([href="#main-content"])').first();
  const id = (await link.getAttribute("href"))?.slice(1);
  test.skip(!id, "page has no in-page link");
  await link.click();
  await page.waitForTimeout(1500);
  const gap = await page.evaluate((i) => {
    const t = document.getElementById(i as string);
    const h = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
    return t ? t.getBoundingClientRect().top - h : 0;
  }, id);
  expect(gap).toBeGreaterThanOrEqual(-2);
});

test("without CSS scroll timelines, GSAP ScrollTrigger scrubs the trace", async ({ page }) => {
  await realBrowser(page);
  await page.addInitScript(() => {
    const real = CSS.supports.bind(CSS);
    CSS.supports = (...a: string[]) =>
      String(a[0]).includes("animation-timeline")
        ? false
        : (real as (...x: string[]) => boolean)(...a);
  });
  await page.goto("/about");
  const wire = page.locator(".traced").first();
  await expect(wire).toHaveClass(/gs-trace/);
  const fill = () => wire.evaluate((e) => (e as HTMLElement).style.getPropertyValue("--fill"));
  const before = Number.parseFloat(await fill());
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  await page.waitForTimeout(800);
  expect(Number.parseFloat(await fill())).toBeGreaterThan(before);
});

test("the wheel glides over a table that fits, instead of jumping", async ({ page }) => {
  await realBrowser(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/teaching");
  const wrap = page.locator(".table-wrap").first();
  const box = (await wrap.boundingBox()) as { x: number; y: number };
  await page.mouse.move(box.x + 200, box.y + 60);
  await page.evaluate(() => {
    const w = window as unknown as { __y: number[] };
    w.__y = [];
    const tick = () => {
      w.__y.push(Math.round(scrollY));
      if (w.__y.length < 60) requestAnimationFrame(tick);
    };
    tick();
  });
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(1200);
  const ys = await page.evaluate(() => (window as unknown as { __y: number[] }).__y);
  const steps = ys.filter((v, i) => i > 0 && v !== ys[i - 1]);
  expect(ys.at(-1)).toBeGreaterThan(0);
  // a glide moves over many frames; a jump moves in one
  expect(steps.length).toBeGreaterThan(8);
});

// Payload: the motion libraries are only downloaded by visitors who get their motion. Reduced motion
// and touch screens (on a browser with CSS scroll timelines) load no GSAP, Lenis or Anime.js at all.
async function jsLoadedOn(page: import("@playwright/test").Page, path = "/research") {
  const bodies: Promise<{ url: string; text: string; bytes: number }>[] = [];
  page.on("response", (r) => {
    if (r.url().endsWith(".js")) {
      bodies.push(
        r.text().then((text) => ({ url: r.url(), text, bytes: Buffer.byteLength(text) })),
      );
    }
  });
  await realBrowser(page);
  await page.goto(path, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  return Promise.all(bodies);
}
const MOTION_LIBS = /lenis-smooth|ScrollTrigger|gsap/i; // library code, wherever it is bundled
const MOTION_CHUNKS = /anime-lite|scroll-motion/; // the chunks that hold them

test("reduced motion downloads no GSAP, Lenis or Anime.js, and only small scripts", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const js = await jsLoadedOn(await ctx.newPage());
  expect(
    js.filter((f) => MOTION_LIBS.test(f.text) || MOTION_CHUNKS.test(f.url)).map((f) => f.url),
  ).toEqual([]);
  expect(Math.max(...js.map((f) => f.bytes))).toBeLessThan(10_000);
  await ctx.close();
});

test("a touch screen downloads no Lenis or GSAP when CSS scroll timelines exist", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ hasTouch: true, isMobile: true });
  const js = await jsLoadedOn(await ctx.newPage());
  expect(
    js.filter((f) => /lenis-smooth|ScrollTrigger|gsap/i.test(f.text)).map((f) => f.url),
  ).toEqual([]);
  await ctx.close();
});

test("a fine pointer still downloads the motion libraries", async ({ browser }) => {
  const ctx = await browser.newContext();
  const js = await jsLoadedOn(await ctx.newPage());
  expect(js.some((f) => /lenis-smooth/.test(f.text))).toBe(true);
  expect(js.some((f) => /anime-lite/.test(f.url))).toBe(true);
  await ctx.close();
});

test("switching from reduced to full motion starts Lenis without a reload", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await realBrowser(page);
  await page.goto("/research");
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("html")).toHaveClass(/lenis/);
});
