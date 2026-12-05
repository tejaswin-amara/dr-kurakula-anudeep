import { expect, test } from "@playwright/test";

// Placement checks: trace marks sit on their headings, the hero fits the first screen, the work map's
// labels are legible at the rendered scale, and nothing scrolls sideways.
test.use({ reducedMotion: "reduce" });

// The v2 home page has no signal trace; legacy pages keep it until they are rebuilt.
const pages = ["/about", "/publications", "/teaching", "/cv"];
const sizes = [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
];

for (const size of sizes) {
  test.describe(`${size.name} ${size.width}px`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    for (const path of pages) {
      test(`node marks sit on their headings: ${path}`, async ({ page }) => {
        await page.goto(path);
        const offsets = await page.evaluate(() => {
          const out: { heading: string; dy: number }[] = [];
          for (const node of document.querySelectorAll(".traced > .node")) {
            const mark = node.querySelector(":scope > .node-mark");
            const heading = node.querySelector("h2, h3");
            if (!mark || !heading) continue;
            const m = mark.getBoundingClientRect();
            const h = heading.getBoundingClientRect();
            const line = Number.parseFloat(getComputedStyle(heading).lineHeight) || h.height;
            const centre = h.top + Math.min(line, h.height) / 2;
            out.push({
              heading: heading.textContent?.trim() ?? "",
              dy: m.top + m.height / 2 - centre,
            });
          }
          return out;
        });
        expect(offsets.length).toBeGreaterThan(0);
        for (const o of offsets) expect(Math.abs(o.dy), o.heading).toBeLessThanOrEqual(14);
      });

      test(`no horizontal scroll: ${path}`, async ({ page }) => {
        await page.goto(path);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(over).toBeLessThanOrEqual(0);
      });
    }

    test("work map labels render at 12 px or more", async ({ page }) => {
      await page.goto("/research");
      const sizesPx = await page.evaluate(() => {
        const svg = [...document.querySelectorAll<SVGSVGElement>("svg.wm-svg")].find(
          (s) => s.getBoundingClientRect().width > 0,
        );
        if (!svg) return [];
        const scale = svg.getScreenCTM()?.a ?? 0;
        return [...svg.querySelectorAll(".wm-label")].map(
          (t) => Number.parseFloat(getComputedStyle(t).fontSize) * scale,
        );
      });
      expect(sizesPx.length).toBeGreaterThan(5);
      expect(Math.min(...sizesPx)).toBeGreaterThanOrEqual(size.width >= 1024 ? 13 : 12);
    });
  });
}

test("home hero: the name and primary action are visible without scrolling at 1440x900", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  for (const loc of [
    page.locator("h1"),
    page.getByRole("link", { name: "Read the research" }),
    page.getByRole("img", { name: /battery and supercapacitor/ }),
  ]) {
    const box = await loc.boundingBox();
    expect(box).not.toBeNull();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(900);
  }
});

// The work map moved from the home hero to the /research hero (docs/REBUILD_PLAN.md section 8.2).
test("hero map and legend share one column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/research");
  const svg = await page.locator("svg.wm-wide").boundingBox();
  const legend = await page.locator(".wm-legend").boundingBox();
  expect(svg && legend).toBeTruthy();
  expect(Math.abs((legend?.x ?? 0) - (svg?.x ?? 0))).toBeLessThanOrEqual(2);
  expect((legend?.y ?? 0) - ((svg?.y ?? 0) + (svg?.height ?? 0))).toBeLessThanOrEqual(40);
});

for (const [width, height] of [
  [1150, 700],
  [1280, 720],
  [1366, 768],
  [1440, 900],
] as const) {
  test.describe(`research hero at ${width}x${height}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/research");
    });

    test("map and legend sit fully above the fold", async ({ page }) => {
      for (const sel of ["svg.wm-wide", ".wm-legend"]) {
        const box = await page.locator(sel).boundingBox();
        expect(box, sel).not.toBeNull();
        expect((box?.y ?? 0) + (box?.height ?? 0), `${sel} bottom`).toBeLessThanOrEqual(height);
      }
    });

    test("map labels are drawn at 13 px or more", async ({ page }) => {
      const sizes = await page.$$eval("svg.wm-wide .wm-label", (els) =>
        els.map((e) => {
          const svg = (e as SVGTextElement).ownerSVGElement as SVGSVGElement;
          return Number.parseFloat(getComputedStyle(e).fontSize) * (svg.getScreenCTM()?.a ?? 0);
        }),
      );
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
    });

    test("the drawn map fills its box, so the legend lines up with it", async ({ page }) => {
      const drawn = await page.$eval("svg.wm-wide", (e) => {
        const svg = e as unknown as SVGSVGElement;
        const box = svg.getBoundingClientRect();
        const left = svg.getScreenCTM()?.e ?? 0;
        const width = svg.viewBox.baseVal.width * (svg.getScreenCTM()?.a ?? 0);
        return { boxLeft: box.left, boxWidth: box.width, left, width };
      });
      const legend = await page.locator(".wm-legend").boundingBox();
      expect(Math.abs(drawn.left - drawn.boxLeft), "letterbox left").toBeLessThanOrEqual(2);
      expect(Math.abs(drawn.boxWidth - drawn.width), "letterbox width").toBeLessThanOrEqual(4);
      expect(Math.abs((legend?.x ?? 0) - drawn.left)).toBeLessThanOrEqual(2);
    });

    test("space above and below the hero content is balanced", async ({ page }) => {
      const gaps = await page.evaluate(() => {
        const rect = (s: string) => (document.querySelector(s) as Element).getBoundingClientRect();
        const header = rect("header.site-header").bottom;
        const top = Math.min(rect(".hero-text").top, rect(".workmap").top);
        const bottom = Math.max(rect(".hero-text").bottom, rect(".workmap").bottom);
        return { above: top - header, below: window.innerHeight - bottom };
      });
      expect(gaps.above, "gap above").toBeGreaterThanOrEqual(8);
      expect(gaps.below, "gap below").toBeGreaterThanOrEqual(8);
      expect(Math.abs(gaps.above - gaps.below), JSON.stringify(gaps)).toBeLessThanOrEqual(
        height * 0.08,
      );
    });
  });
}
