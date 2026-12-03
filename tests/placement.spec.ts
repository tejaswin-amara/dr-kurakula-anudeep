import { expect, test } from "@playwright/test";

// Placement checks: trace marks sit on their headings, the hero fits the first screen, the work map's
// labels are legible at the rendered scale, and nothing scrolls sideways.
test.use({ reducedMotion: "reduce" });

const pages = ["/about", "/", "/publications", "/teaching", "/cv"];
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
      await page.goto("/");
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

test("hero actions are visible without scrolling at 1440x900", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  for (const sel of [".hero .btn-primary", ".hero .hero-link"]) {
    const box = await page.locator(sel).boundingBox();
    expect(box, sel).not.toBeNull();
    expect((box?.y ?? 0) + (box?.height ?? 0), sel).toBeLessThanOrEqual(900);
  }
});

test("hero map and legend share one column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const svg = await page.locator("svg.wm-wide").boundingBox();
  const legend = await page.locator(".wm-legend").boundingBox();
  expect(svg && legend).toBeTruthy();
  expect(Math.abs((legend?.x ?? 0) - (svg?.x ?? 0))).toBeLessThanOrEqual(2);
  expect((legend?.y ?? 0) - ((svg?.y ?? 0) + (svg?.height ?? 0))).toBeLessThanOrEqual(40);
});

for (const [width, height] of [
  [1280, 720],
  [1366, 768],
  [1440, 900],
] as const) {
  test(`hero map and legend sit above the fold at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    for (const sel of ["svg.wm-wide", ".wm-legend"]) {
      const box = await page.locator(sel).boundingBox();
      expect(box, sel).not.toBeNull();
      expect((box?.y ?? 0) + (box?.height ?? 0), `${sel} bottom`).toBeLessThanOrEqual(height);
    }
    // No big empty band between the header and the hero content
    const top = await page.locator(".hero-text").boundingBox();
    expect((top?.y ?? 0) - 65, "gap under header").toBeLessThanOrEqual(height * 0.3);
  });
}
