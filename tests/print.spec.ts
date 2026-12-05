// CV print layout (docs/REBUILD_PLAN.md sections 8.7 and 13.3): no site chrome, one column, the address
// after each DOI link, no phone number or street address.
import { expect, test } from "@playwright/test";

test.describe("CV in print", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ media: "print" });
    await page.goto("/cv");
  });

  test("hides the header, footer and action buttons", async ({ page }) => {
    await expect(page.locator("header.site-header")).toBeHidden();
    await expect(page.locator("footer.site-footer")).toBeHidden();
    await expect(page.getByRole("button", { name: /print or save as pdf/i })).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("prints the DOI address after each DOI link", async ({ page }) => {
    const doi = page.locator("a.cv-doi").first();
    await expect(doi).toBeVisible();
    const content = await doi.evaluate((e) => getComputedStyle(e, "::after").content);
    expect(content).toMatch(/https:\/\/doi\.org\/10\./);
  });

  test("is a single column of sections, each below the previous one", async ({ page }) => {
    const tops = await page
      .locator("article.cv > section")
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    expect(tops.length).toBeGreaterThanOrEqual(8);
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    const lefts = await page
      .locator("article.cv > section")
      .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
  });

  test("lists no phone number or street address and keeps the references line", async ({
    page,
  }) => {
    // biome-ignore lint/performance/useDomNodeTextContent: Playwright innerText is rendered text, which this test needs
    const text = await page.locator("main").innerText();
    expect(text).not.toMatch(/\+91|\b\d{10}\b/);
    expect(text).toContain("References available on request");
  });
});
