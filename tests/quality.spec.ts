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

test("#13 CV print control invokes the browser print dialog", async ({ page }) => {
  await page.addInitScript(() => {
    (window as Window & { __printCalled?: boolean }).print = () => {
      (window as Window & { __printCalled?: boolean }).__printCalled = true;
    };
  });
  await page.goto("/cv");
  const printButton = page.getByRole("button", { name: "Print / Save as PDF" });
  await expect(printButton).toBeVisible();
  await printButton.click();
  expect(
    await page.evaluate(() => (window as Window & { __printCalled?: boolean }).__printCalled),
  ).toBe(true);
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

test("skip link is readable when focused (dark)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  const colors = await page.$eval(".skip-link", (e) => [
    getComputedStyle(e).color,
    getComputedStyle(e).backgroundColor,
  ]);
  expect(colors[0]).not.toBe("rgb(255, 255, 255)");
});

test("equation number never overlaps the equation on phones", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/research/hess-protection");
  for (const eq of await page.locator(".equation").all()) {
    const body = await eq.locator(".eq-body").boundingBox();
    const label = await eq.locator(".eq-label").boundingBox();
    expect(body && label && body.x + body.width <= label.x + 1).toBe(true);
  }
});

test("chart labels are not clipped on phones", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const r of ["/research/hess-protection", "/research/component-digital-twin"]) {
    await page.goto(r);
    const clipped = await page.$$eval(".chart-narrow svg", (svgs) =>
      svgs.flatMap((svg) => {
        const box = svg.getBoundingClientRect();
        return [...svg.querySelectorAll("text")]
          .filter((t) => t.getBoundingClientRect().left < box.left - 0.5)
          .map((t) => t.textContent);
      }),
    );
    expect(clipped, r).toEqual([]);
  }
});

test("patent details have no stray spacing", async ({ page }) => {
  await page.goto("/publications");
  // biome-ignore lint/performance/useDomNodeTextContent: Playwright innerText is rendered text, which this test needs
  const text = (await page.locator("main").innerText()).replace(/\s+/g, " ");
  expect(text).not.toMatch(/ ,/);
});

test("experience and CV list roles newest first", async ({ page }) => {
  for (const r of ["/experience", "/cv"]) {
    await page.goto(r);
    // biome-ignore lint/performance/useDomNodeTextContent: Playwright innerText is rendered text, which this test needs
    const text = await page.locator("main").innerText();
    expect(text.indexOf("KL University"), r).toBeLessThan(text.indexOf("Junior Research Fellow"));
    expect(text.indexOf("Junior Research Fellow"), r).toBeLessThan(
      text.indexOf("Ph.D. Research Scholar"),
    );
  }
});

test("hero illustration is decorative and captioned", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".scope svg")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(".scope figcaption")).toContainText("Illustration");
});

test("motion stops when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const anim = await page.$eval(".trace-cap", (e) => getComputedStyle(e).animationName);
  expect(anim).toBe("none");
});

test("screen-reader structure: figures, lists and buttons", async ({ page }) => {
  await page.goto("/research/hess-protection");
  // each chart is announced once, by its description, not tick by tick
  for (const svg of await page.locator(".chart svg").all()) {
    await expect(svg).toHaveAttribute("aria-hidden", "true");
  }
  await expect(page.locator("ul.stat-list > li")).toHaveCount(4);
  await page.goto("/publications");
  const described = await page.$$eval(".copy-bibtex-btn", (bs) =>
    bs.map((b) =>
      document.getElementById(b.getAttribute("aria-describedby") ?? "")?.textContent?.trim(),
    ),
  );
  expect(described.every(Boolean)).toBe(true);
  expect(new Set(described).size).toBe(described.length);
});

test("student papers stay off the site until consent (listed: false)", async ({ page }) => {
  const hidden = [
    "Integrated Smart Railway Ticketing",
    "ResQHub",
    "Real-Time Sleep Monitoring",
    "Footstep and Solar",
  ];
  for (const r of ["/", "/publications", "/cv", "/group", "/research/embedded-iot"]) {
    await page.goto(r);
    const html = await page.content();
    for (const t of hidden) expect(html, `${r}: ${t}`).not.toContain(t);
  }
});
