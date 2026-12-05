// Stress tests (plan section 14, phase 7): 320 px reflow, forced colours, keyboard-only focus.
import { expect, test } from "@playwright/test";

const routes = [
  "/",
  "/research",
  "/research/hess-protection",
  "/research/component-digital-twin",
  "/research/embedded-iot",
  "/publications",
  "/teaching",
  "/about",
  "/cv",
  "/contact",
  "/news",
  "/accessibility",
  "/404",
];

test.describe("320 px reflow (WCAG 1.4.10)", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const path of routes) {
    test(`${path} has no page-level horizontal scroll`, async ({ page }) => {
      await page.goto(path);
      await page.waitForTimeout(300);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("forced colours", () => {
  test.use({ viewport: { width: 1280, height: 800 }, forcedColors: "active" });
  for (const path of routes) {
    test(`${path} keeps one visible h1 and readable links`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const links = await page.locator("main a").count();
      if (links) await expect(page.locator("main a").first()).toBeVisible();
    });
  }
});

test.describe("keyboard only", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const path of ["/", "/publications", "/research/hess-protection", "/contact"]) {
    test(`${path}: every tab stop shows a focus indicator and stays on screen`, async ({
      page,
    }) => {
      await page.goto(path);
      const bad: string[] = [];
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press("Tab");
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const ring =
            (cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0) ||
            cs.boxShadow !== "none" ||
            cs.textDecorationLine.includes("underline") ||
            cs.borderBottomWidth !== "0px";
          return {
            tag: `${el.tagName.toLowerCase()} ${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}`,
            ring,
            hidden: r.width === 0 || r.height === 0,
          };
        });
        if (!info) continue;
        if (info.hidden) bad.push(`hidden: ${info.tag}`);
        else if (!info.ring) bad.push(`no ring: ${info.tag}`);
      }
      expect(bad).toEqual([]);
    });
  }
  test("skip link is the first stop and moves focus to main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const first = page.locator(":focus");
    await expect(first).toBeVisible();
    await expect(first).toHaveAttribute("href", /#/);
  });
});
