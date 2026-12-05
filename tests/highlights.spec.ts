import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("home shows two featured role cards with links", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator(".feat");
  await expect(cards).toHaveCount(2);
  for (const card of await cards.all()) {
    await expect(card.locator(".feat-flag")).toHaveText("Featured");
  }
  const drdo = page.locator('.feat[data-featured="drdo-cars-jrf"]');
  await expect(drdo).toContainText("Junior Research Fellow");
  await expect(drdo).toContainText("Sandip S. Deshmukh");
  await expect(drdo).toContainText("Centre for Advanced Systems");
  await expect(drdo.locator("a.feat-link")).toHaveAttribute("href", "/research/embedded-iot");
  const phd = page.locator('.feat[data-featured="bits-phd-ta"]');
  await expect(phd).toContainText("97.34%");
  await expect(phd.locator("a.feat-link")).toHaveAttribute("href", "/research/hess-protection");
});

test("featured section sits between Research and the numbers", async ({ page }) => {
  await page.goto("/");
  const heads = await page.locator("main h2").allTextContents();
  const i = heads.indexOf("Research roles at BITS Pilani");
  expect(i).toBeGreaterThan(heads.indexOf("Research"));
  expect(i).toBeLessThan(heads.indexOf("Published, granted, funded"));
});

test("about marks exactly the two featured appointments", async ({ page }) => {
  await page.goto("/about");
  const featured = page.locator(".timeline > li.is-featured");
  await expect(featured).toHaveCount(2);
  await expect(featured.locator(".feat-flag")).toHaveText(["Featured", "Featured"]);
  await expect(featured.first()).toContainText("Multi Sensor System");
});

test("cv carries a text marker and stays one column", async ({ page }) => {
  await page.goto("/cv");
  await expect(page.locator(".cv-entry.is-featured")).toHaveCount(2);
  await expect(page.locator(".cv-entry.is-featured .feat-flag").first()).toContainText("Featured");
  await expect(page.locator(".cv-entry.is-featured .feat-project strong")).toContainText(
    "Multi Sensor System",
  );
});

test("data fixes: Nucleo-L432KC and full M.Tech. wording", async ({ page }) => {
  await page.goto("/about");
  const text = await page.locator("main").textContent();
  expect(text).not.toContain("NucleoL432KC");
  expect(text).toContain("M.Tech. in Mechanical Engineering (Mechatronics)");
});

for (const route of ["/", "/about", "/cv"]) {
  test(`no horizontal scroll at 375 on ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(route);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
  });
  for (const scheme of ["light", "dark"] as const) {
    test(`axe clean on ${route} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(route, { waitUntil: "networkidle" });
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
    });
  }
}
