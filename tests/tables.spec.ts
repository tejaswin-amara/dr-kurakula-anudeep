import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const profile = JSON.parse(readFileSync("src/data/profile.json", "utf8"));

test("validation summary is a set of picture cards, not a table", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/research/hess-protection");
  const section = page.locator("#validation");
  await expect(section.locator("table")).toHaveCount(0);
  const cards = section.locator(".vp-card");
  await expect(cards).toHaveCount(5);
  for (const card of await cards.all()) {
    await expect(card.locator("h3")).toBeVisible();
    await expect(card.locator("svg.vp-icon")).toBeVisible();
    await expect(card.locator(".vp-meaning")).not.toBeEmpty();
  }
  // the numbers are text next to each bar, so nothing lives only in the picture
  await expect(section).toContainText("0.15");
  await expect(section).toContainText("Lower is better");
  const bars = section.locator("progress.vp-bar");
  expect(await bars.count()).toBeGreaterThanOrEqual(6);
  for (const bar of await bars.all()) {
    expect(await bar.getAttribute("aria-label")).toMatch(/before|after/);
    const { value, max } = await bar.evaluate((el: HTMLProgressElement) => ({
      value: el.value,
      max: el.max,
    }));
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(max);
  }
});

test("validation cards stack on phones without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/research/hess-protection");
  const cards = page.locator("#validation .vp-card");
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  if (!first || !second) throw new Error("cards not rendered");
  expect(second.y).toBeGreaterThan(first.y + first.height - 1);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("benchmark is a ranked picture: best model first, bars match the order of the errors", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/research/component-digital-twin");
  const items = page.locator("#benchmark .bp-item");
  await expect(items).toHaveCount(8);
  await expect(items.first()).toContainText("Random forest");
  await expect(items.first()).toContainText("Best");
  await expect(items.first()).toContainText("0.0258");
  await expect(page.locator("#benchmark .bp-list")).toHaveAttribute("aria-label", /ranked/i);
  const mae = await page
    .locator("#benchmark .bp-mae progress")
    .evaluateAll((els) => els.map((e) => (e as HTMLProgressElement).value));
  expect(mae).toEqual([...mae].sort((a, b) => a - b));
  // the full numbers stay available, in a closed disclosure under the figure
  await expect(page.locator("#benchmark details summary")).toContainText("table");
});

test("teaching tables have captions, one row per course and a stacked list on phones", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/teaching");
  const tables = page.locator("main table");
  await expect(tables).toHaveCount(2);
  for (const t of await tables.all()) {
    await expect(t).toBeVisible();
    await expect(t.locator("caption")).toHaveCount(1);
  }
  await expect(page.locator("main table").first().locator("tbody tr")).toHaveCount(
    profile.teachingAssistantCourses.length,
  );
  await expect(page.locator("main table").nth(1).locator("tbody tr")).toHaveCount(
    profile.facultyCourses.length,
  );
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(tables.first()).toBeHidden();
  const lists = page.locator("main ul[aria-label]");
  await expect(lists.first().locator("> li")).toHaveCount(profile.teachingAssistantCourses.length);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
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
