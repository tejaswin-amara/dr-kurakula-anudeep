import { expect, type Page, test } from "@playwright/test";

// Research routes on the v2 layout: key results, table of contents, work map, figure entrance, and the
// absence of the retired motion libraries (ADR 0007, REBUILD_PLAN 8.2, 8.3, 10).
const CASES = [
  "/research/hess-protection",
  "/research/component-digital-twin",
  "/research/embedded-iot",
] as const;
const ALL = ["/research", ...CASES] as const;

const realBrowser = (page: Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));

for (const route of CASES) {
  test.describe(route, () => {
    test("one h1, four key results and a table of contents that resolves", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(
        page.locator('section[aria-labelledby="key-results-heading"] dl > div'),
      ).toHaveCount(4);
      const links = page.locator("[data-toc] a");
      expect(await links.count()).toBeGreaterThanOrEqual(3);
      const broken = await page.evaluate(
        () =>
          Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-toc] a")).filter(
            (a) => !document.getElementById(a.getAttribute("href")?.slice(1) ?? ""),
          ).length,
      );
      expect(broken).toBe(0);
    });

    test("the table of contents is sticky from 64rem and a closed disclosure below it", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      const nav = page.locator("[data-toc]");
      expect(await nav.evaluate((e) => getComputedStyle(e).position)).toBe("sticky");
      await expect(nav.locator("summary")).toBeHidden();
      await expect(nav.locator("a").first()).toBeVisible();
      await page.setViewportSize({ width: 600, height: 900 });
      await expect(nav.locator("summary")).toBeVisible();
      await expect(nav.locator("details")).not.toHaveAttribute("open", "");
      await nav.locator("summary").click();
      await expect(nav.locator("a").first()).toBeVisible();
    });

    test("the current chapter follows the reading line and nothing is marked above the first", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      await expect(page.locator('[data-toc] a[aria-current="true"]')).toHaveCount(0);
      const second = page.locator("[data-toc] a").nth(1);
      const id = (await second.getAttribute("href"))?.slice(1) ?? "";
      await page.evaluate((i) => {
        const el = document.getElementById(i);
        if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - 120);
      }, id);
      await expect(second).toHaveAttribute("aria-current", "true");
    });

    test("no retired motion libraries load and no style attributes ship", async ({
      page,
      request,
    }) => {
      const scripts: string[] = [];
      page.on("request", (r) => {
        if (r.resourceType() === "script") scripts.push(r.url());
      });
      await realBrowser(page);
      await page.goto(route, { waitUntil: "networkidle" });
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(400);
      expect(scripts.join("\n")).not.toMatch(
        /gsap|lenis|scroll-motion|miniflow|live-charts|bklit/i,
      );
      await expect(page.locator("html")).not.toHaveClass(/lenis/);
      expect(await (await request.get(route)).text()).not.toMatch(/\sstyle="/);
    });

    test("every figure enters once, ends finished within 5 s and nothing loops", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await realBrowser(page);
      await page.goto(route);
      const figs = page.locator("figure.rfig");
      const n = await figs.count();
      expect(n).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) await figs.nth(i).scrollIntoViewIfNeeded();
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(2500);
      const state = await page.evaluate(() => ({
        waiting: document.querySelectorAll(".rv-wait").length,
        long: document.getAnimations().filter((a) => {
          const t = a.effect?.getComputedTiming();
          return t?.iterations === Number.POSITIVE_INFINITY || Number(t?.endTime) > 5000;
        }).length,
        running: document.getAnimations().filter((a) => a.playState === "running").length,
      }));
      expect(state).toEqual({ waiting: 0, long: 0, running: 0 });
    });

    test("reduced motion and automated browsers see the finished figures", async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await realBrowser(page);
      await page.goto(route);
      expect(await page.locator(".rv-wait, .rv-in").count()).toBe(0);
      const marks = await page.$$eval(".chart .grow-x rect, .chart .pop circle", (els) =>
        els.map((e) => getComputedStyle(e).transform),
      );
      expect(marks.every((t) => t === "none")).toBe(true);
      await ctx.close();
    });
  });
}

test("hess: the efficiency figure is the build-time chart, with its data in a closed disclosure", async ({
  page,
}) => {
  await page.goto("/research/hess-protection");
  await expect(page.locator("[data-live-chart], [data-live]")).toHaveCount(0);
  const fig = page.locator("figure.rfig").filter({ hasText: "Figure 2." });
  await expect(fig.locator("details")).not.toHaveAttribute("open", "");
  await expect(fig.locator("details summary")).toContainText("table");
  await expect(fig.locator(".chart svg").first()).toHaveAttribute("aria-hidden", "true");
});

test("figure plates swap to the narrow chart by plate width, not screen width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/research/hess-protection");
  await expect(page.locator(".chart-narrow").first()).toBeVisible();
  await expect(page.locator(".chart-wide").first()).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator(".chart-wide").first()).toBeVisible();
});

test.describe("/research index", () => {
  test("three threads, each with a figure, two results and a link", async ({ page }) => {
    await page.goto("/research");
    await expect(page.locator("h1")).toHaveText("Three threads on one circuit");
    await expect(page.locator("main > div > ol > li")).toHaveCount(3);
    await expect(page.locator("figure.mini")).toHaveCount(3);
    await expect(page.getByRole("link", { name: /^Read about/ })).toHaveCount(3);
  });

  test("the work map is static: every item is a named link, the list is the keyboard route", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/research");
    const nodes = page.locator(".workmap .wm-wide a.wm-node");
    expect(await nodes.count()).toBeGreaterThanOrEqual(20);
    for (const n of await nodes.all()) {
      expect((await n.getAttribute("aria-label"))?.length ?? 0).toBeGreaterThan(8);
      expect(await n.getAttribute("href")).toMatch(/^\//);
    }
    await expect(page.locator("#wm-pause, [data-focus]")).toHaveCount(0);
    const list = page.locator(".workmap details.wm-text");
    await expect(list).not.toHaveAttribute("open", "");
    await list.locator("summary").click();
    expect(await list.locator("li").count()).toBe(await nodes.count());
  });

  for (const width of [375, 1440]) {
    test(`work map labels render at 12 px or more at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/research");
      const px = await page.evaluate(() => {
        const svg = [...document.querySelectorAll<SVGSVGElement>("svg.wm-svg")].find(
          (s) => s.getBoundingClientRect().width > 0,
        );
        if (!svg) return [];
        const scale = svg.getScreenCTM()?.a ?? 0;
        return [...svg.querySelectorAll(".wm-label")].map(
          (t) => Number.parseFloat(getComputedStyle(t).fontSize) * scale,
        );
      });
      expect(px.length).toBeGreaterThan(3);
      expect(Math.min(...px)).toBeGreaterThanOrEqual(11.95);
    });
  }

  test("phone shows the simple map and desktop the full one", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/research");
    await expect(page.locator(".workmap .wm-narrow")).toBeVisible();
    await expect(page.locator(".workmap .wm-wide")).toBeHidden();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator(".workmap .wm-wide")).toBeVisible();
  });
});

test("research routes stay inside the inline script budget", async ({ request }) => {
  for (const route of ALL) {
    const html = await (await request.get(route)).text();
    const inline = [
      ...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g),
    ]
      .map((m) => Buffer.byteLength(m[1]))
      .reduce((a, b) => a + b, 0);
    expect(inline, route).toBeLessThanOrEqual(15 * 1024);
  }
});
