import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const data = <T>(name: string): T =>
  JSON.parse(readFileSync(join(process.cwd(), "src/data", name), "utf8")) as T;
const facts = data<{
  pack: {
    battery: { volts: number; ampHours: number };
    supercapacitor: { volts: number; farads: number };
  };
  supervisoryLimitAmps: number;
  dma: { minC: number; maxC: number };
  twinSyncError: { min: number; max: number };
  boards: string[];
  project: string;
}>("paper-facts.json");
const patents = data<{ status: string; grantNo?: string }[]>("patents.json");
const results = data<{
  efficiencyProgression: { platform: string; value: number }[];
  charging: { component: string; before: number; after: number }[];
  modeEfficiency: { proposed: number }[];
  regression: { model: string; mae: number }[];
}>("results.json");

// The three paper diagrams on the research case-study pages.
const PAGES = [
  { route: "/research/hess-protection", id: "fig-layers", number: "1" },
  { route: "/research/component-digital-twin", id: "fig-pipeline", number: "1" },
  { route: "/research/embedded-iot", id: "fig-sensors", number: "1" },
] as const;
const SIZES = [375, 768, 1024, 1440];

const rf = results.regression.find((r) => r.model.startsWith("Random forest"));
const hil = results.efficiencyProgression.find((d) => d.platform.startsWith("HIL"));
const passive = results.efficiencyProgression[0];
const battery = results.charging.find((c) => c.component === "Battery");
const supercap = results.charging.find((c) => c.component === "Supercapacitor");
const granted = patents.find((p) => p.status === "granted");
if (!rf || !hil || !battery || !supercap || !granted) throw new Error("test data missing");

const EXPECTED: Record<string, string[]> = {
  "fig-layers": [
    String(hil.value),
    String(passive.value),
    String(rf.mae),
    String(battery.before),
    String(battery.after),
    String(supercap.before),
    String(supercap.after),
    String(facts.supervisoryLimitAmps),
    String(facts.pack.battery.volts),
    String(facts.pack.battery.ampHours),
    String(facts.pack.supercapacitor.volts),
    String(facts.pack.supercapacitor.farads),
    ...results.modeEfficiency.map((m) => `${m.proposed}%`),
  ],
  "fig-pipeline": [
    String(rf.mae),
    String(facts.twinSyncError.min),
    String(facts.twinSyncError.max),
    `${results.regression.length} regression models`,
    String(Math.abs(facts.dma.minC)),
    String(facts.dma.maxC),
  ],
  "fig-sensors": [
    granted.grantNo ?? "",
    `${results.regression.length} regression models`,
    facts.project,
    ...facts.boards,
  ],
};

/** The visible variant of the diagram's svg. */
const visibleSvg = (page: Page, id: string) => page.locator(`#${id} svg.pd:visible`);

test.describe("paper diagrams", () => {
  for (const { route, id, number } of PAGES) {
    for (const width of SIZES) {
      test(`${id} at ${width}px: named, readable, contained`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        const svg = visibleSvg(page, id);
        await expect(svg).toHaveCount(1);
        await svg.scrollIntoViewIfNeeded();

        // caption convention: "Figure N." then a source line
        await expect(page.locator(`#${id} figcaption strong`)).toHaveText(`Figure ${number}.`);
        await expect(page.locator(`#${id} .source`)).toContainText("Source:");

        // accessible name and description from <title> and <desc>
        const named = await svg.evaluate((el) => {
          const text = (attr: string) =>
            (el.getAttribute(attr) ?? "")
              .split(" ")
              .map((i) => document.getElementById(i)?.textContent?.trim() ?? "")
              .filter(Boolean);
          return { role: el.getAttribute("role"), parts: text("aria-labelledby") };
        });
        expect(named.role).toBe("img");
        expect(named.parts.length).toBe(2);

        // text equivalent: an ordered list inside a details element
        const items = await page.locator(`#${id} details.pd-text ol li`).count();
        expect(items).toBeGreaterThanOrEqual(5);

        // every text is at least 12 px as rendered, and sits inside its box and inside the viewBox
        const report = await svg.evaluate((el) => {
          const root = el as unknown as SVGSVGElement;
          const scale = root.getScreenCTM()?.a ?? 1;
          const vb = root.viewBox.baseVal;
          const small: string[] = [];
          const outside: string[] = [];
          for (const t of root.querySelectorAll<SVGTextElement>("text")) {
            const size = Number.parseFloat(getComputedStyle(t).fontSize) * scale;
            const label = (t.textContent ?? "").trim().slice(0, 40);
            if (size < 11.95) small.push(`${label} ${size.toFixed(1)}px`);
            const b = t.getBBox();
            if (
              b.x < -0.5 ||
              b.y < -0.5 ||
              b.x + b.width > vb.width + 0.5 ||
              b.y + b.height > vb.height + 0.5
            )
              outside.push(`${label} outside viewBox`);
            const group = t.closest("g.nd, g.chip, g.key");
            const box = group?.querySelector(":scope > rect");
            if (box) {
              const r = box as SVGRectElement;
              const inside =
                b.x >= r.x.baseVal.value - 0.5 &&
                b.x + b.width <= r.x.baseVal.value + r.width.baseVal.value + 0.5 &&
                b.y >= r.y.baseVal.value - 0.5 &&
                b.y + b.height <= r.y.baseVal.value + r.height.baseVal.value + 0.5;
              if (!inside) outside.push(`${label} spills out of its box`);
            }
          }
          return { small, outside };
        });
        expect(report.small, report.small.join("; ")).toEqual([]);
        expect(report.outside, report.outside.join("; ")).toEqual([]);

        // no sideways page scroll
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }

    test(`${id}: numbers equal the data files`, async ({ page }) => {
      await page.goto(route);
      for (const variant of ["pd-wide", "pd-narrow"]) {
        const text = await page.locator(`#${id} svg.${variant}`).evaluate((el) =>
          Array.from(el.querySelectorAll("text"))
            .map((t) =>
              Array.from(t.querySelectorAll(":scope > tspan"))
                .map((l) => l.textContent)
                .join(" "),
            )
            .join(" | ")
            .replace(/\s+/g, " ")
            .replaceAll("\u00a0", " "),
        );
        for (const want of EXPECTED[id]) expect(text, `${variant} shows ${want}`).toContain(want);
      }
    });

    test(`${id}: keys, steps and the figure sit before the first chapter`, async ({ page }) => {
      await page.goto(route);
      const order = await page.evaluate((figId) => {
        const fig = document.getElementById(figId);
        const first = document.querySelector(".study-body .chapter");
        if (!fig || !first) return false;
        return Boolean(fig.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING);
      }, id);
      expect(order).toBe(true);
      // on-this-page links still resolve to headings
      const broken = await page.evaluate(
        () =>
          Array.from(document.querySelectorAll<HTMLAnchorElement>(".rail a")).filter(
            (a) => !document.getElementById(a.getAttribute("href")?.slice(1) ?? ""),
          ).length,
      );
      expect(broken).toBe(0);
    });

    test(`${id}: reduced motion shows the finished diagram`, async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(route);
      const state = await page.evaluate((figId) => {
        const fig = document.getElementById(figId);
        const hidden = Array.from(fig?.querySelectorAll<SVGElement>(".nd, .arr") ?? []).filter(
          (n) => Number(getComputedStyle(n).opacity) < 1,
        ).length;
        return { waiting: fig?.classList.contains("rv-wait"), hidden };
      }, id);
      expect(state.waiting).toBe(false);
      expect(state.hidden).toBe(0);
      await ctx.close();
    });

    test(`${id}: the entrance plays once and ends in the finished state`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "webdriver", { get: () => false });
      });
      await page.goto(route);
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(3200);
      const state = await page.evaluate((figId) => {
        const fig = document.getElementById(figId);
        const running = fig
          ?.getAnimations({ subtree: true })
          .filter((a) => a.playState === "running").length;
        const parts = Array.from(
          fig?.querySelectorAll<SVGElement>("svg.pd .nd, svg.pd .arr") ?? [],
        ).filter((n) => (n.closest("svg") as SVGElement).getBoundingClientRect().width > 0);
        return {
          entered: fig?.classList.contains("rv-in"),
          waiting: fig?.classList.contains("rv-wait"),
          running,
          dim: parts.filter((n) => Number(getComputedStyle(n).opacity) < 1).length,
        };
      }, id);
      expect(state.waiting).toBe(false);
      expect(state.entered).toBe(true);
      expect(state.running).toBe(0);
      expect(state.dim).toBe(0);
      await ctx.close();
    });

    for (const scheme of ["light", "dark"] as const) {
      test(`${id}: axe clean in ${scheme}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(route, { waitUntil: "networkidle" });
        const found = await new AxeBuilder({ page })
          .include(`#${id}`)
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(found.violations, JSON.stringify(found.violations, null, 2)).toEqual([]);
      });
    }
  }

  test("the twin diagram points to the benchmark section instead of repeating it", async ({
    page,
  }) => {
    await page.goto("/research/component-digital-twin");
    const text = await page
      .locator("#fig-pipeline svg.pd-wide")
      .evaluate((el) => el.textContent ?? "");
    for (const m of results.regression.filter((r) => r !== rf))
      expect(text).not.toContain(String(m.mae));
    await expect(page.locator('#fig-pipeline a[href="#benchmark"]')).toHaveCount(1);
  });

  test("figure numbers follow reading order on each page", async ({ page }) => {
    for (const { route } of PAGES) {
      await page.goto(route);
      const nums = await page
        .locator("figcaption strong")
        .allTextContents()
        .then((a) => a.map((t) => Number(t.replace(/\D/g, ""))));
      expect(nums).toEqual(nums.map((_, i) => i + 1));
    }
  });
});
