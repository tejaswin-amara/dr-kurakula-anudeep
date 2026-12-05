import { expect, test } from "@playwright/test";

// ui-ux-pro-max pre-delivery checklist: verify layouts at 375, 768, 1024 and 1440 px.
const widths = [375, 768, 1024, 1440];
const routes = [
  "/",
  "/research",
  "/research/hess-protection",
  "/research/component-digital-twin",
  "/research/embedded-iot",
  "/publications",
  "/about",
  "/teaching",
  "/cv",
  "/contact",
  "/news",
  "/accessibility",
];

for (const width of widths) {
  test(`no page-level horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}
