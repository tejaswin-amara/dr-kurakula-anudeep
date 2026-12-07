import { expect, test } from "@playwright/test";

/*
 * Interactive states (docs/DESIGN_GUARDRAILS.md, check 12). Each kind of control answers hover, a keyboard
 * focus ring and a press. Some answers are drawn on ::before and ::after (the .btn tint and ring), so the
 * snapshot reads those too. Disabled and loading do not exist on this static site: no control is ever
 * disabled and nothing is fetched, and the test below says so, so a future control has to add its state.
 */
const CONTROLS: [string, string, string][] = [
  ["filter button", "/publications", ".filter-btn:nth-of-type(2)"],
  ["search field", "/publications", "#pub-search"],
  ["BibTeX copy button", "/publications", ".ref-copy"],
  ["copy email button", "/contact", "#copy-email"],
  ["print button", "/cv", "[data-print-cv]"],
  ["theme toggle", "/", "[data-theme-toggle]"],
  ["text link", "/research", "main a"],
  ["disclosure summary", "/research/hess-protection", "details summary"],
  ["nav link", "/", "header nav a"],
];

const snap = (e: Element) => {
  const out: string[] = [];
  for (const pseudo of [null, "::before", "::after"] as const) {
    const c = getComputedStyle(e, pseudo);
    out.push(
      c.backgroundColor,
      c.color,
      c.borderColor,
      c.boxShadow,
      c.transform,
      c.opacity,
      c.textDecorationLine,
      c.textDecorationThickness,
      c.outlineStyle + c.outlineWidth,
    );
  }
  return out.join("|");
};

test.use({ viewport: { width: 1280, height: 800 } });

for (const [name, route, selector] of CONTROLS) {
  test.describe(name, () => {
    test("hover answers with a visible change", async ({ page }) => {
      await page.goto(route);
      const el = page.locator(selector).first();
      await el.evaluate((e) => e.scrollIntoView({ block: "center" }));
      await page.mouse.move(0, 0);
      await page.waitForTimeout(250);
      const rest = await el.evaluate(snap);
      await el.hover();
      await page.waitForTimeout(350);
      expect(await el.evaluate(snap)).not.toBe(rest);
    });

    test("keyboard focus shows a ring", async ({ page }) => {
      await page.goto(route);
      const el = page.locator(selector).first();
      await el.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const rest = await el.evaluate(snap);
      await el.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await page.waitForTimeout(250);
      expect(await el.evaluate((e) => e.matches(":focus-visible"))).toBe(true);
      expect(await el.evaluate(snap)).not.toBe(rest);
    });
  });
}

test("a search with no match shows the empty state, and clearing it hides the message", async ({
  page,
}) => {
  await page.goto("/publications");
  const empty = page.locator("#pub-empty");
  await expect(empty).toBeHidden();
  await page.locator("#pub-search").fill("zzzz-no-such-paper");
  await expect(empty).toBeVisible();
  await expect(empty).toContainText("No papers match");
  await page.locator("#pub-search").fill("");
  await expect(empty).toBeHidden();
});

test("no control is disabled or busy: those states are not needed on this site", async ({
  page,
}) => {
  for (const route of [
    "/",
    "/publications",
    "/contact",
    "/cv",
    "/research",
    "/teaching",
    "/about",
  ]) {
    await page.goto(route);
    const n = await page
      .locator(
        "main :is(button, input, select, textarea)[disabled], [aria-busy='true'], [aria-disabled='true']",
      )
      .count();
    expect(n, `${route} has a disabled or busy control, so it needs a disabled state`).toBe(0);
  }
});
