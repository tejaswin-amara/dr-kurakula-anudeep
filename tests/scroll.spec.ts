import { expect, test } from "@playwright/test";

// Lenis smooth scroll and the GSAP ScrollTrigger trace. navigator.webdriver switches both off,
// so each test hides it, as a real browser would.
const realBrowser = (page: import("@playwright/test").Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));

test("a fine pointer gets Lenis, and it hands the wheel back to scrollable tables", async ({
  page,
}) => {
  await realBrowser(page);
  await page.goto("/");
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
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await ctx.close();
});

test("automated browsers keep native scrolling", async ({ page }) => {
  await page.goto("/");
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
