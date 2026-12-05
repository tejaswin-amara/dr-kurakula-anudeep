import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import patents from "../src/data/patents.json" with { type: "json" };
import results from "../src/data/results.json" with { type: "json" };

// The "at a glance" diagrams beside each research thread (home page and /research).

// The v2 home page no longer carries the mini figures; they live on /research.
const ROUTES = ["/research/"];
const KINDS = ["efficiency", "twin", "iot"] as const;
const passive = results.efficiencyProgression.find((d) => d.label === "Passive topology");
const hil = results.efficiencyProgression.find((d) => d.platform.startsWith("HIL"));
const best = results.regression.reduce((a, b) => (b.mae < a.mae ? b : a));
const worst = results.regression.reduce((a, b) => (b.mae > a.mae ? b : a));
const granted = patents.find((p) => p.status === "granted");

/** Text drawn in the visible SVG (the <text> marks only, not the title and description). */
const drawn = (page: import("@playwright/test").Page, kind: string) =>
  svgOf(page, kind).evaluate((el) =>
    Array.from(el.querySelectorAll("text"), (t) => t.textContent)
      .join(" ")
      .replace(/\s+/g, " "),
  );

/** The visible SVG of a figure (wide above 40rem, narrow below). */
const svgOf = (page: import("@playwright/test").Page, kind: string) =>
  page.locator(`.mini-${kind} svg.mini-svg:visible`);

for (const route of ROUTES) {
  test.describe(`mini diagrams on ${route}`, () => {
    test("three figures, each with role img, title, description and a text equivalent", async ({
      page,
    }) => {
      await page.goto(route);
      await expect(page.locator("figure.mini")).toHaveCount(3);
      for (const kind of KINDS) {
        const svg = svgOf(page, kind);
        await expect(svg).toHaveCount(1);
        await expect(svg).toHaveAttribute("role", "img");
        const name = await svg.evaluate((el) => {
          const ids = (el.getAttribute("aria-labelledby") ?? "").split(" ");
          return ids.map((id) => document.getElementById(id)?.textContent?.trim() ?? "");
        });
        expect(name[0]).toMatch(/^At a glance:/);
        expect(name[1].length).toBeGreaterThan(60);
        // sr-only text equivalent and the visible caption
        await expect(page.locator(`.mini-${kind} p.sr-only`)).toHaveText(name[1]);
        await expect(page.locator(`.mini-${kind} .mini-caption`)).toBeVisible();
        // real arrows with a marker
        const arrows = await page
          .locator(`.mini-${kind} svg:visible path.md-arrow[marker-end]`)
          .count();
        expect(arrows).toBeGreaterThanOrEqual(2);
      }
    });

    test("numbers shown match results.json and patents.json", async ({ page }) => {
      await page.goto(route);
      if (!passive || !hil || !granted) throw new Error("data rows missing");
      const eff = await drawn(page, "efficiency");
      expect(eff).toContain(`${passive.value}%`);
      expect(eff).toContain(`${hil.value}%`);
      expect(eff).toContain("12.8 V");
      expect(eff).toContain("8 V 10 F");
      // bar widths are proportional to the values
      const widths = await svgOf(page, "efficiency")
        .locator("rect.md-bar")
        .evaluateAll((els) => els.map((e) => Number(e.getAttribute("width"))));
      const track = await svgOf(page, "efficiency")
        .locator("rect.md-track")
        .first()
        .getAttribute("width");
      expect(widths[0] / Number(track)).toBeCloseTo(passive.value / 100, 3);
      expect(widths[1] / Number(track)).toBeCloseTo(hil.value / 100, 3);

      const twin = await drawn(page, "twin");
      expect(twin).toContain(String(best.mae));
      expect(twin).toContain(worst.mae.toFixed(1));
      expect(twin).toContain("Random forest");
      expect(twin).toContain("Linear regression");
      expect(twin).toContain("Error (MAE), lower is better");
      expect(twin).toContain("8 models");
      expect(await svgOf(page, "twin").locator(".mini-dot").count()).toBe(
        results.regression.length,
      );
      // dots are ordered by error: the best is leftmost and the worst rightmost
      const xs = await svgOf(page, "twin")
        .locator(".mini-dot")
        .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().x));
      const bestX = await svgOf(page, "twin")
        .locator(".md-best")
        .evaluate((e) => e.getBoundingClientRect().x);
      const worstX = await svgOf(page, "twin")
        .locator(".md-worst")
        .evaluate((e) => e.getBoundingClientRect().x);
      expect(bestX).toBe(Math.min(...xs));
      expect(worstX).toBe(Math.max(...xs));

      const iot = await drawn(page, "iot");
      for (const b of ["Raspberry Pi", "STM32 Nucleo-L432KC", "Arduino", "ESP32"])
        expect(iot).toContain(b);
      expect(iot).toContain("8 regression");
      expect(iot).toContain(granted.grantNo);
    });

    test("no horizontal scroll at 375, 768, 1024 and 1440", async ({ page }) => {
      for (const width of [375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(over, `width ${width}`).toBeLessThanOrEqual(0);
      }
    });

    for (const width of [375, 1440]) {
      test(`SVG text renders at 12 px or more at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        const small = await page.evaluate(() => {
          const out: string[] = [];
          for (const svg of document.querySelectorAll<SVGSVGElement>(".mini svg.mini-svg")) {
            if (!svg.getClientRects().length) continue;
            const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
            for (const t of svg.querySelectorAll("text")) {
              const px = Number.parseFloat(getComputedStyle(t).fontSize) * scale;
              if (px < 12) out.push(`${t.textContent} ${px.toFixed(1)}px`);
            }
          }
          return out;
        });
        expect(small).toEqual([]);
      });

      test(`SVG text stays inside its viewBox at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        const clipped = await page.evaluate(() => {
          const out: string[] = [];
          for (const svg of document.querySelectorAll<SVGSVGElement>(".mini svg.mini-svg")) {
            if (!svg.getClientRects().length) continue;
            const box = svg.viewBox.baseVal;
            for (const t of svg.querySelectorAll<SVGTextElement>("text")) {
              const b = t.getBBox();
              if (
                b.x < -0.5 ||
                b.x + b.width > box.width + 0.5 ||
                b.y + b.height > box.height + 0.5
              )
                out.push(`${t.textContent} ${b.x.toFixed(0)}..${(b.x + b.width).toFixed(0)}`);
            }
          }
          return out;
        });
        expect(clipped).toEqual([]);
      });
    }

    test("phone shows the narrow variant and desktop the wide one", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 800 });
      await page.goto(route);
      await expect(page.locator(".mini svg.mini-narrow:visible")).toHaveCount(3);
      await expect(page.locator(".mini svg.mini-wide:visible")).toHaveCount(0);
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(page.locator(".mini svg.mini-wide:visible")).toHaveCount(3);
    });

    for (const scheme of ["light", "dark"] as const) {
      test(`axe clean in ${scheme} (desktop and phone)`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        for (const width of [1440, 375]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(route, { waitUntil: "networkidle" });
          const r = await new AxeBuilder({ page })
            .include("main")
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
        }
      });
    }

    test("reduced motion gives the final state with no animation", async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(route);
      const bad = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll(
          ".mini .md-block, .mini .mini-bar, .mini .mini-dot, .mini .mini-link, .mini .md-late",
        )) {
          const cs = getComputedStyle(el);
          if (cs.animationName !== "none") out.push(`animating ${el.getAttribute("class")}`);
          if (cs.opacity !== "1") out.push(`opacity ${el.getAttribute("class")}`);
          if (cs.transform !== "none") out.push(`transform ${el.getAttribute("class")}`);
        }
        if (document.querySelectorAll(".rv-wait").length) out.push("rv-wait present");
        return out;
      });
      expect(bad).toEqual([]);
      await ctx.close();
    });
  });
}

test("one-shot entrance: waits below the fold, then plays once and ends finished within 5 s", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 700 } });
  const page = await ctx.newPage();
  // navigator.webdriver disables reveal(); hide it as a real browser would
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "webdriver", { get: () => false }),
  );
  await page.goto("/research/");
  const last = page.locator("figure.mini").last();
  await expect(last).toHaveClass(/rv-wait/);
  await last.scrollIntoViewIfNeeded();
  await expect(last).toHaveClass(/rv-in/);
  await page.waitForTimeout(2500);
  const state = await last.evaluate((el) => {
    const mark = el.querySelector(".mini-link, .mini-dot, .mini-node");
    if (!mark) return "none";
    const cs = getComputedStyle(mark);
    return `${cs.opacity}|${cs.transform}`;
  });
  expect(state).toMatch(/^1\|(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  expect(running).toBe(0);
  await ctx.close();
});
