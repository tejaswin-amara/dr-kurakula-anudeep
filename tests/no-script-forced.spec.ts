import { expect, test } from "@playwright/test";

// Without script, controls that only work with script must not be shown: a dead button misleads
// keyboard and screen-reader users. Content (papers, DOIs, the e-mail address) must remain.
test.describe("script off", () => {
  test.use({ javaScriptEnabled: false });

  test("publications: filters, search and BibTeX buttons are hidden, papers and DOIs stay", async ({
    page,
  }) => {
    await page.goto("/publications");
    await expect(page.locator(".filter-bar")).toBeHidden();
    await expect(page.locator(".copy-bibtex-btn").first()).toBeHidden();
    expect(await page.locator(".pub-card").count()).toBeGreaterThan(5);
    await expect(page.locator('a[href^="https://doi.org/"]').first()).toBeVisible();
  });

  test("contact: the copy button is hidden, the e-mail link stays", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator("#copy-email")).toBeHidden();
    await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible();
  });
});

test.describe("forced colours", () => {
  test.use({ viewport: { width: 1000, height: 900 } });

  test("every work-graph label uses the same system colour, patents included", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/");
    const fills = await page.$$eval(".wm-label", (els) =>
      els.map((e) => ({
        k: e.closest("[class*=k-]")?.getAttribute("class") ?? "",
        f: getComputedStyle(e).fill,
      })),
    );
    expect(fills.length).toBeGreaterThan(5);
    const patent = fills.filter((x) => /k-patent/.test(x.k));
    expect(patent.length).toBeGreaterThan(0);
    const reference = fills.find((x) => !/k-patent/.test(x.k))?.f;
    for (const p of patent) expect(p.f).toBe(reference);
  });
});
