import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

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
  "/404",
];

for (const scheme of ["light", "dark"] as const) {
  for (const route of routes) {
    test(`WCAG 2.2 AA audit passes for ${route} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(route, { waitUntil: "networkidle" });
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      // Every impact level fails the build (audit #16).
      expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    });
  }
}
