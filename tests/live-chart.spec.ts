import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The efficiency figure on the HESS page upgrades to an interactive bklit-ui chart when it nears the
// viewport. The static SVG and the data table stay as the default, and as the fallback.
const PAGE = "/research/hess-protection";
const realBrowser = (page: import("@playwright/test").Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));

test("the interactive chart mounts on approach, replaces the static one and shows a tooltip", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  await realBrowser(page);
  await page.goto(PAGE);
  const host = page.locator("[data-live-chart=efficiency]");
  // not loaded yet: React stays off the first load
  expect(await host.locator("[data-live]").count()).toBe(0);
  await host.scrollIntoViewIfNeeded();
  const live = host.locator("[data-live]");
  await expect(live).toBeVisible({ timeout: 10000 });
  await expect(live).toHaveAttribute("role", "img");
  await expect(live).toHaveAttribute("aria-label", /Passive topology 77\.69 percent/);
  const fig = page.locator(".figure", { has: host });
  await expect(fig.locator(".chart-group")).toBeHidden();
  // hover a bar: the tooltip shows its value
  await page.waitForTimeout(1500); // bars finish growing
  const box = (await live.boundingBox()) as { x: number; y: number; width: number; height: number };
  await page.mouse.move(box.x + box.width * 0.37, box.y + box.height * 0.55);
  await expect(page.getByText("88.586").locator("visible=true").first()).toBeVisible();
  // the data table is still there for keyboard and screen-reader users
  await expect(fig.locator("details summary")).toBeVisible();
  expect(problems).toEqual([]);
});

test("without the script (automated capture, no JS) the static chart and table remain", async ({
  page,
}) => {
  await page.goto(PAGE);
  const fig = page.locator(".figure", { has: page.locator("[data-live-chart=efficiency]") });
  await expect(fig.locator(".chart-group")).toBeVisible();
  expect(await page.locator("[data-live]").count()).toBe(0);
});

test("the built page carries no style attributes (strict CSP)", async ({ request }) => {
  const html = await (await request.get(PAGE)).text();
  expect(html).not.toMatch(/\sstyle="/);
});

for (const scheme of ["light", "dark"] as const) {
  test(`axe passes with the interactive chart mounted, ${scheme} mode`, async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: scheme });
    const page = await ctx.newPage();
    await realBrowser(page);
    await page.goto(PAGE);
    const host = page.locator("[data-live-chart=efficiency]");
    await host.scrollIntoViewIfNeeded();
    await expect(host.locator("[data-live]")).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1500);
    const out = await new AxeBuilder({ page }).include(".figure:has([data-live])").analyze();
    expect(out.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 80)}`)).toEqual([]);
    await ctx.close();
  });
}

test("reduced motion: the interactive chart mounts and its bars are already at final size", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await realBrowser(page);
  await page.goto(PAGE);
  const host = page.locator("[data-live-chart=efficiency]");
  await host.scrollIntoViewIfNeeded();
  const live = host.locator("[data-live]");
  await expect(live).toBeVisible({ timeout: 10000 });
  const size = () =>
    live.evaluate((el) =>
      Array.from(el.querySelectorAll("svg rect, svg path"), (n) => {
        const b = n.getBoundingClientRect();
        return Math.round(b.height);
      }).join(","),
    );
  await page.waitForTimeout(200);
  const early = await size();
  await page.waitForTimeout(1800);
  expect(await size()).toBe(early);
  await ctx.close();
});

// WCAG 2.3.3: with reduced motion the tooltip box, date pill, indicator and dot jump to the hovered bar
// instead of springing there. Every element of the chart is sampled each frame after the pointer moves;
// one that is mid-flight shows up at more than two positions (where it was, where it ends up).
async function elementsInFlight(
  browser: import("@playwright/test").Browser,
  reducedMotion: "reduce" | "no-preference",
) {
  const ctx = await browser.newContext({ reducedMotion, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await realBrowser(page);
  await page.goto(PAGE);
  const host = page.locator("[data-live-chart=efficiency]");
  await host.scrollIntoViewIfNeeded();
  const live = host.locator("[data-live]");
  await expect(live).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(1500);
  const box = (await live.boundingBox()) as { x: number; y: number; width: number; height: number };
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5, { steps: 5 });
  // the tooltip's date pill is up, and has settled on the first bar
  await expect(page.locator(".pointer-events-none.absolute.z-50").first()).toBeVisible();
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const w = window as unknown as { __f: string[][] };
    w.__f = [];
    const watched = () =>
      document.querySelectorAll("[data-live] *, [data-live] ~ *, body > div:not(:has(main))");
    const tick = () => {
      w.__f.push(
        Array.from(watched(), (e) => {
          const r = e.getBoundingClientRect();
          return `${Math.round(r.left * 2)},${Math.round(r.top * 2)},${Math.round(r.width * 2)}`;
        }),
      );
      if (w.__f.length < 40) requestAnimationFrame(tick);
    };
    tick();
  });
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.5);
  await page.waitForTimeout(900);
  const frames = await page.evaluate(() => (window as unknown as { __f: string[][] }).__f);
  await ctx.close();
  return frames[0].filter((_, i) => new Set(frames.map((f) => f[i])).size > 2).length;
}

test("reduced motion: the tooltip, pill, indicator and dot snap to the hovered bar", async ({
  browser,
}) => {
  expect(await elementsInFlight(browser, "reduce")).toBe(0);
});

test("full motion: the same hover does spring (guards the sampling above)", async ({ browser }) => {
  expect(await elementsInFlight(browser, "no-preference")).toBeGreaterThan(0);
});
