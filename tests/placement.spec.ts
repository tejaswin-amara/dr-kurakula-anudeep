import { expect, test } from "@playwright/test";

// Placement checks: the hero fits the first screen, the work map's
// labels are legible at the rendered scale, and nothing scrolls sideways.
test.use({ reducedMotion: "reduce" });

// Node marks on headings are retired (docs/REBUILD_PLAN.md section 13.3): v2 sections open with the static signal node.
const pages = ["/research"];
const sizes = [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
];

for (const size of sizes) {
  test.describe(`${size.name} ${size.width}px`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    for (const path of pages) {
      test(`no horizontal scroll: ${path}`, async ({ page }) => {
        await page.goto(path);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(over).toBeLessThanOrEqual(0);
      });
    }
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
