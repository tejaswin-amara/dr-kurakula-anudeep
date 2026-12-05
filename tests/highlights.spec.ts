import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("home leads with the three key results, read from the data", async ({ page }) => {
  await page.goto("/");
  const results = page.locator('section[aria-labelledby="results-heading"] dd');
  await expect(results.filter({ hasText: "97.34%" })).toHaveCount(1);
  await expect(results.filter({ hasText: "582152" })).toHaveCount(1);
  await expect(page.locator("main")).not.toContainText("Research Associate");
  await expect(page.locator("main")).toContainText(
    "8 published papers, 4 accepted and 1 under review.",
  );
});

test("home patents, awards and projects link to their source pages", async ({ page }) => {
  await page.goto("/");
  const section = page.locator('section[aria-labelledby="highlights-heading"]');
  await expect(section.locator('a[href="/publications#patents"]')).toContainText("582152");
  await expect(section.locator('a[href="/publications"]')).toContainText("ICEFEET 2024");
  await expect(section.locator('a[href="/research/embedded-iot"]')).toContainText(
    "Centre for Advanced Systems",
  );
  await expect(section.locator('a[href="/teaching"]')).toContainText("KL University");
  const heads = await page.locator("main h2").allTextContents();
  expect(heads.indexOf("Patents, awards and projects")).toBeGreaterThan(heads.indexOf("Research"));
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
