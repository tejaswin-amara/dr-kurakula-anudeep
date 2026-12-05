// Browser regression tests for the December 2026 audit (docs/FIX_PLAN.md).

import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const publications = JSON.parse(readFileSync("src/data/publications.json", "utf8"));

type Pub = { listed?: boolean; status: string; bibtex?: string };
const listed: Pub[] = (publications as Pub[]).filter((p) => p.listed !== false);
const underReview = listed.filter((p) => p.status === "under-review");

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
  await expect(page.locator('[data-filter-type="journal"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(status).toContainText(/\d+ of \d+/);
  await page.fill("#pub-search", "digital twin");
  await expect(page).toHaveURL(/q=digital\+twin|q=digital%20twin/);
  await page.locator('[data-filter-type="all"]').click();
  await expect(page).not.toHaveURL(/type=/);
});

test("#2 links to a paper or the patents keep their hash and scroll into view", async ({
  page,
}) => {
  for (const hash of ["pub-ieee-icefeet-2024-pcc", "patents"]) {
    await page.goto(`/publications#${hash}`);
    await page.waitForLoadState("load");
    await expect(page).toHaveURL(new RegExp(`#${hash}$`));
    await expect(page.locator(`#${hash}`)).toBeInViewport();
  }
});

test("#6 filtering leaves no empty year headings", async ({ page }) => {
  await page.goto("/publications");
  await page.locator('[data-filter-type="award"]').click();
  const empty = await page.$$eval(
    "[data-year-group]",
    (ys) =>
      ys.filter(
        (y) => y.getBoundingClientRect().height > 0 && !y.querySelector("[data-pub]:not([hidden])"),
      ).length,
  );
  expect(empty).toBe(0);
});

test("#9 copy confirmation is announced", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/publications");
  await page.locator("[data-pub] button[data-copy]").first().click();
  await expect(page.locator("#pub-status")).toContainText(/BibTeX copied/);
  await expect(page.locator("[data-pub] button[data-copy]").first()).toHaveAttribute(
    "data-state",
    "copied",
  );
});

test("#13 CV print button opens the print dialog and no page links a missing PDF", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => {
      (window as unknown as { printed: number }).printed += 1;
    };
  });
  await page.goto("/cv");
  await page.getByRole("button", { name: /print or save as pdf/i }).click();
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  // A normal build links no PDF; a CI build made with INCLUDE_CV_PDF=1 links exactly the one on /cv.
  const withPdf = process.env.INCLUDE_CV_PDF === "1";
  for (const path of ["/cv", "/about"]) {
    await page.goto(path);
    await expect(page.locator('a[href$=".pdf"]')).toHaveCount(withPdf && path === "/cv" ? 1 : 0);
  }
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
  const doi = page.locator("[data-pub] a[data-doi]").first();
  await expect(doi).toHaveText(/^DOI 10\./);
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
  for (const r of ["/about", "/cv"]) {
    await page.goto(r);
    // biome-ignore lint/performance/useDomNodeTextContent: Playwright innerText is rendered text, which this test needs
    const text = await page.locator("main").innerText();
    expect(text.indexOf("KL University"), r).toBeLessThan(text.indexOf("Junior Research Fellow"));
    expect(text.indexOf("Junior Research Fellow"), r).toBeLessThan(
      text.indexOf("Ph.D. Research Scholar"),
    );
  }
});

test("no animation that starts by itself loops or runs past 5 s (WCAG 2.2.2)", async ({ page }) => {
  for (const route of ["/", "/about", "/contact"]) {
    await page.goto(route);
    const long = await page.evaluate(() =>
      document
        .getAnimations()
        .map((a) => {
          const t = a.effect?.getComputedTiming();
          return {
            name: (a as CSSAnimation).animationName ?? a.id,
            iterations: t?.iterations,
            end: Number(t?.endTime),
          };
        })
        .filter((a) => a.iterations === Number.POSITIVE_INFINITY || a.end > 5000),
    );
    expect(long, route).toEqual([]);
  }
  await expect(page.locator("#wm-pause")).toHaveCount(0);
});

test("student papers stay off the site until consent (listed: false)", async ({ page }) => {
  const hidden = [
    "Integrated Smart Railway Ticketing",
    "ResQHub",
    "Real-Time Sleep Monitoring",
    "Footstep and Solar",
  ];
  for (const r of [
    "/",
    "/publications",
    "/cv",
    "/teaching",
    "/about",
    "/news",
    "/research/embedded-iot",
  ]) {
    await page.goto(r);
    const html = await page.content();
    for (const t of hidden) expect(html, `${r}: ${t}`).not.toContain(t);
  }
});

test("primary buttons keep readable text in light and dark (layer order survives inlined CSS)", async ({
  browser,
}) => {
  for (const scheme of ["light", "dark"] as const) {
    const ctx = await browser.newContext({ colorScheme: scheme });
    const page = await ctx.newPage();
    // The v2 home page's primary action (recipes.ts `button` primary): text and fill must differ.
    await page.goto("/");
    const v2 = await page.getByRole("link", { name: "Read the research" }).evaluate((e) => ({
      text: getComputedStyle(e).color,
      bg: getComputedStyle(e).backgroundColor,
    }));
    expect(v2.text, `${scheme} /`).not.toBe(v2.bg);
    // The primary Button on the rebuilt pages (bg-signal): text and fill must differ.
    for (const route of ["/about", "/cv", "/contact", "/teaching", "/404"]) {
      await page.goto(route);
      const pairs = await page.$$eval("a.bg-signal, button.bg-signal", (els) =>
        els.map((e) => {
          const c = getComputedStyle(e);
          return { text: c.color, bg: c.backgroundColor };
        }),
      );
      expect(pairs.length, `${route} has a primary button`).toBeGreaterThan(0);
      for (const p of pairs) expect(p.text, `${scheme} ${route}`).not.toBe(p.bg);
    }
    await ctx.close();
  }
});

// Strict CSP: the built HTML has no style="" attribute (the policy allows no inline style), and no page
// logs a CSP violation when it runs. Runtime element.style writes from the motion libraries are
// allowed, so this reads the served HTML and not the live DOM.
const BUILT_ROUTES = [
  "/",
  "/research/",
  "/research/hess-protection",
  "/research/component-digital-twin",
  "/research/embedded-iot",
  "/about",
  "/teaching",
  "/publications",
  "/cv",
  "/contact",
  "/news",
  "/accessibility",
  "/no-such-page",
];
for (const route of BUILT_ROUTES) {
  test(`strict CSP: ${route} has no style attributes and no CSP violations`, async ({
    page,
    request,
  }) => {
    expect(await (await request.get(route)).text()).not.toMatch(/\sstyle="/);
    const violations: string[] = [];
    page.on("console", (m) => {
      if (/content security policy/i.test(m.text())) violations.push(m.text().slice(0, 140));
    });
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "webdriver", { get: () => false }),
    );
    await page.goto(route, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    expect(violations).toEqual([]);
  });
}

test("a malformed %-sequence in the URL hash does not throw on /publications", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/publications#%E0%A4%A");
  await expect(page.locator("#pub-status")).toContainText(/\d+ of \d+/);
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

test("publications: the status filter narrows the list and the URL keeps it", async ({ page }) => {
  await page.goto("/publications?status=under-review");
  await expect(page.locator("#pub-status")).toHaveText(
    `${underReview.length} of ${listed.length} papers shown`,
  );
  await expect(page.locator('[data-filter-status="under-review"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator('[data-filter-status="all"]').click();
  await expect(page).not.toHaveURL(/status=/);
  await expect(page.locator("#pub-status")).toHaveText(
    `${listed.length} of ${listed.length} papers shown`,
  );
});

test("publications: an empty result names the query and Clear filters restores the list", async ({
  page,
}) => {
  await page.goto("/publications");
  await page.fill("#pub-search", "zzzz");
  await expect(page.locator("#pub-empty")).toBeVisible();
  await expect(page.locator("#pub-empty")).toContainText("zzzz");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator("#pub-empty")).toBeHidden();
  await expect(page.locator("#pub-search")).toHaveValue("");
  await expect(page.locator("#pub-status")).toHaveText(
    `${listed.length} of ${listed.length} papers shown`,
  );
});

test("publications: unlisted papers stay off the page and the paper count matches the data", async ({
  page,
}) => {
  await page.goto("/publications");
  expect(await page.locator("[data-pub]").count()).toBe(listed.length);
  await expect(page.locator("[data-pub] button[data-copy]")).toHaveCount(
    listed.filter((p) => p.bibtex).length,
  );
});

test("news: every item is listed newest first with a machine-readable date", async ({ page }) => {
  await page.goto("/news");
  const dates = await page
    .locator("main ol time")
    .evaluateAll((els) => els.map((e) => e.getAttribute("datetime") ?? ""));
  expect(dates.length).toBeGreaterThanOrEqual(6);
  const padded = dates.map((d) => d.padEnd(7, "-"));
  expect(padded).toEqual([...padded].sort().reverse());
});
