import { expect, test } from "@playwright/test";

test("validation table is a real table with caption and scoped headers", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/research/hess-protection");
  const table = page.locator("#validation table");
  await expect(table.locator("caption")).toContainText("Lower is better");
  expect(await table.locator("thead th[scope=col]").count()).toBe(5);
  expect(await table.locator("tbody th[scope=row]").count()).toBe(5);
  await expect(table.locator("tbody")).toContainText("0.15");
  await expect(table.locator("[role=img][aria-label]").first()).toBeVisible();
});

test("validation rows become labelled cards on phones", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/research/hess-protection");
  const cell = page.locator("#validation tbody td").first();
  expect(await cell.evaluate((el) => getComputedStyle(el).display)).toBe("block");
  expect(await cell.evaluate((el) => getComputedStyle(el, "::before").content)).toContain("Before");
  expect(await page.locator("#validation table").getAttribute("role")).toBe("table");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("benchmark table ranks models and marks the best row with text", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/research/component-digital-twin");
  const rows = page.locator("#benchmark tbody tr");
  expect(await rows.count()).toBe(8);
  await expect(rows.first()).toContainText("Random forest");
  await expect(rows.first()).toContainText("Best");
  await expect(rows.first()).toContainText("1 of 8");
  await expect(rows.first().locator("td").nth(1)).toContainText("0.0258");
  await expect(page.locator("#benchmark table caption")).toContainText("lower is better");
});

test("teaching tables have captions and one chip per semester", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/teaching");
  const tables = page.locator("table.dt");
  expect(await tables.count()).toBe(2);
  for (const t of await tables.all()) await expect(t.locator("caption")).toBeVisible();
  expect(await page.locator(".dt-matrix .dt-chip").count()).toBe(10);
});

test("chapter headings have a real space after the number", async ({ page }) => {
  await page.goto("/research/hess-protection");
  const text = await page.locator("#ch3 h2").evaluate((h) => h.textContent);
  expect(text).toMatch(/^Chapter 3\. Static/);
});

test("related publications do not repeat the review status", async ({ page }) => {
  await page.goto("/research/hess-protection");
  const text = (await page.locator("#papers").textContent()) ?? "";
  expect(text.match(/under review/gi) ?? []).toHaveLength(1);
});
