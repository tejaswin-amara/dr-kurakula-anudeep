import { expect, test } from "@playwright/test";

/*
 * First screen (docs/DESIGN_GUARDRAILS.md, check 14). On a laptop-sized window every page shows its
 * headline and one supporting sentence without scrolling, and the pages that have a main action
 * (home, research index, contact) show it too. Measured on the built site: all eleven routes already pass.
 */
const ROUTES = [
  "/",
  "/about",
  "/research",
  "/research/hess-protection",
  "/research/embedded-iot",
  "/research/component-digital-twin",
  "/publications",
  "/teaching",
  "/cv",
  "/contact",
  "/accessibility",
];
const ACTIONS: Record<string, RegExp> = {
  "/": /see the research/i,
  "/research": /intelligent protection/i,
  "/contact": /@/,
};

for (const [width, height] of [
  [1280, 800],
  [1920, 1080],
] as const) {
  test.describe(`first screen at ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });
    for (const route of ROUTES) {
      test(`${route} shows its headline and one supporting sentence`, async ({ page }) => {
        await page.goto(route);
        const h1 = page.locator("main h1").first();
        const lead = page.locator("main .lead, main .page-head p:not(.kicker)").first();
        await expect(h1).toBeVisible();
        await expect(lead).toBeVisible();
        for (const [name, el] of [
          ["headline", h1],
          ["supporting sentence", lead],
        ] as const) {
          const box = await el.boundingBox();
          expect(box, `${route} ${name} has a box`).not.toBeNull();
          expect(box?.y, `${route} ${name} starts on screen`).toBeGreaterThanOrEqual(0);
          expect(
            (box?.y ?? 0) + (box?.height ?? 0),
            `${route} ${name} ends on screen`,
          ).toBeLessThanOrEqual(height);
        }
        const action = ACTIONS[route];
        if (action) {
          const link = page.locator("main a").filter({ hasText: action }).first();
          const box = await link.boundingBox();
          expect(box, `${route} main action has a box`).not.toBeNull();
          expect(
            (box?.y ?? 0) + (box?.height ?? 0),
            `${route} main action ends on screen`,
          ).toBeLessThanOrEqual(height);
        }
      });
    }
  });
}
