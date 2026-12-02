// Browser regression tests for the December 2026 audit (docs/FIX_PLAN.md).
import { expect, test } from "@playwright/test";

test("#7 phone header stays compact", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const header = page.locator("header.site-header");
  const height = await header.evaluate((e) => e.getBoundingClientRect().height);
  const sticky = await header.evaluate((e) => getComputedStyle(e).position === "sticky");
  expect(!sticky || height <= 80, `height ${height}, sticky ${sticky}`).toBe(true);
});

test("#8 search input does not trigger iOS zoom", async ({ page }) => {
  await page.goto("/publications");
  const size = await page.$eval("#pub-search", (e) =>
    Number.parseFloat(getComputedStyle(e).fontSize),
  );
  expect(size).toBeGreaterThanOrEqual(16);
});

test("#9 filter is announced and kept in the URL", async ({ page }) => {
  await page.goto("/publications?type=journal");
  const status = page.locator("#pub-status");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(page.locator('[data-filter="journal"]')).toHaveAttribute("aria-pressed", "true");
  await expect(status).toContainText(/\d+ of \d+/);
  await page.fill("#pub-search", "digital twin");
  await expect(page).toHaveURL(/q=digital\+twin|q=digital%20twin/);
  await page.locator('[data-filter="all"]').click();
  await expect(page).not.toHaveURL(/type=/);
});

test("#9 copy confirmation is announced", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/publications");
  await page.locator(".copy-bibtex-btn").first().click();
  await expect(page.locator("#pub-status")).toContainText(/BibTeX copied/);
});

test("#13 CV PDF is linked and served", async ({ page, request }) => {
  await page.goto("/cv");
  const href = await page.locator('a[href$=".pdf"]').first().getAttribute("href");
  expect(href).toBeTruthy();
  const res = await request.get(href as string);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("pdf");
});

test("#14 404 page is not indexed", async ({ page }) => {
  await page.goto("/404");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
});

test("#24 charts fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const r of ["/research/hess-protection", "/research/component-digital-twin"]) {
    await page.goto(r);
    const overflow = await page.$$eval(
      ".chart",
      (cs) =>
        cs.filter((c) => c.getBoundingClientRect().height > 0 && c.scrollWidth > c.clientWidth + 1)
          .length,
    );
    expect(overflow, r).toBe(0);
  }
});

test("#26 copy details", async ({ page }) => {
  await page.goto("/publications");
  expect(await page.getAttribute("#pub-search", "placeholder")).toContain("…");
  const doi = page.locator(".pub-card a.btn").first();
  await expect(doi).toHaveText("DOI");
});

test("#27 strict CSP with no violations", async ({ page }) => {
  for (const r of ["/", "/publications", "/cv", "/research/hess-protection"]) {
    const violations: string[] = [];
    page.on("console", (m) => {
      if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
    });
    await page.goto(r);
    const csp = await page
      .locator('meta[http-equiv="content-security-policy"]')
      .getAttribute("content");
    expect(csp, r).toMatch(/script-src[^;]*'sha256-/);
    expect(csp, r).not.toContain("unsafe-inline");
    await page.waitForLoadState("networkidle");
    expect(violations, r).toEqual([]);
    page.removeAllListeners("console");
  }
});
