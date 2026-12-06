// Apple HIG review (docs/APPLE_HIG_REVIEW.md): the layout must survive the browser's default font size
// set to 200% (typography.md > Supporting Dynamic Type), and a link that stands on its own line must be
// a full-size touch target (accessibility.md > Mobility).
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, test } from "@playwright/test";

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
