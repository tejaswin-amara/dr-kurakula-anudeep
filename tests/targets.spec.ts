// Target sizes in lists and references (docs/APPLE_HIG_REVIEW.md M5 and L1, docs/APPLE_MOTION_REVIEW.md A1),
// the prime mark floor (L3) and the "Semester" chips (L4). Sizes are computed in a real browser.
import { expect, type Page, test } from "@playwright/test";

const rects = (page: Page, sel: string) =>
  page.$$eval(sel, (els) =>
    els.flatMap((e) => [...e.getClientRects()].map((r) => Math.round(r.height * 10) / 10)),
  );

for (const width of [320, 390, 1280]) {
  test.describe(`${width} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
    });

    test("the home graph's 'Connections as a list' links are at least 28 px high, and the list stays compact", async ({
      page,
    }) => {
      await page.goto("/");
      await page.locator("details.wm-text > summary").click();
      const items = await page.$$eval("details.wm-text li", (lis) =>
        lis.map((li) => {
          const a = li.querySelector("a") as HTMLElement;
          return {
            link: a.getBoundingClientRect().height,
            row: li.getBoundingClientRect().height,
            text: getComputedStyle(a).display,
          };
        }),
      );
      expect(items.length).toBeGreaterThanOrEqual(20);
      for (const i of items) {
        expect(i.link).toBeGreaterThanOrEqual(28);
        expect(i.link, "28 px, not 44: the list stays compact").toBeLessThan(40);
        expect(i.text).toBe("inline-flex");
      }
      // where the description fits beside the link, a row is the 28 px link and nothing more
      if (width >= 1280) expect(Math.min(...items.map((i) => i.row))).toBeLessThanOrEqual(30);
    });

    test("a DOI link in a reference line has a roomy target and stays on one line", async ({
      page,
    }) => {
      await page.goto("/");
      const all = await page.$$eval(".ref-meta a", (els) =>
        els.map((e) => ({
          rects: e.getClientRects().length,
          h: e.getBoundingClientRect().height,
          right: e.getBoundingClientRect().right,
        })),
      );
      expect(all.length).toBeGreaterThan(0);
      for (const a of all) {
        expect(a.h).toBeGreaterThanOrEqual(28);
        expect(a.right, "a long DOI never pushes the page sideways").toBeLessThanOrEqual(width);
      }
      if (width >= 390) for (const a of all) expect(a.rects, "the DOI is not split").toBe(1);
    });

    test("the padding on a DOI link does not move the line it sits on", async ({ page }) => {
      await page.goto("/");
      const grew = await page.$eval(".ref-meta:has(a)", (p) => {
        const a = p.querySelector("a") as HTMLElement;
        const before = p.getBoundingClientRect().height;
        a.style.setProperty("padding-block", "0", "important");
        a.style.setProperty("margin-block", "0", "important");
        a.style.setProperty("display", "inline", "important");
        const after = p.getBoundingClientRect().height;
        // a wrapped DOI may legitimately add a line; a one-line paragraph must not grow by the padding
        return before - after;
      });
      expect(Math.abs(grew)).toBeLessThan(2);
    });

    test("title links in the research reference lists are at least 28 px on every line", async ({
      page,
    }) => {
      await page.goto("/research/hess-protection");
      const hs = await rects(page, ".plain-list a");
      expect(hs.length).toBeGreaterThan(0);
      for (const h of hs) expect(h).toBeGreaterThanOrEqual(28);
    });
  });
}

test("the DOI underline still draws at the text, not at the padded edge", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const origin = await page.$eval(".ref-meta a", (a) => {
    const cs = getComputedStyle(a);
    return { origin: cs.backgroundOrigin, pad: cs.paddingTop };
  });
  expect(origin.pad).not.toBe("0px");
  expect(origin.origin).toBe("content-box");
});

test.describe("press state of a graph node link", () => {
  const press = async (page: Page) => {
    await page.goto("/");
    const node = page.locator(".workmap .wm-node:visible").first();
    await node.scrollIntoViewIfNeeded();
    const box = await node.locator(".wm-dot").boundingBox();
    if (!box) throw new Error("no node box");
    return { node, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const read = (node: ReturnType<Page["locator"]>) =>
    node.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return {
        dot: Number.parseFloat(getComputedStyle(el.querySelector(".wm-dot") as Element).opacity),
        label: Number.parseFloat(
          getComputedStyle(el.querySelector(".wm-label") as Element).opacity,
        ),
        deco: getComputedStyle(el.querySelector(".wm-label") as Element).textDecorationLine,
        box: [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10),
        svg: (el.closest("svg") as SVGElement).getBoundingClientRect().height,
      };
    });

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`pointer-down dims the mark and its label and moves nothing (${reducedMotion})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      const { node, x, y } = await press(page);
      await page.mouse.move(x, y);
      await page.waitForTimeout(400);
      const rest = await read(node);
      await page.mouse.down();
      await page.waitForTimeout(250);
      const held = await read(node);
      expect(held.dot).toBeLessThan(rest.dot);
      expect(held.label).toBeLessThan(rest.label);
      expect(held.box, "the link does not move or resize").toEqual(rest.box);
      expect(held.svg, "the graph does not change height").toBe(rest.svg);
      await page.mouse.move(2, 2); // let go away from the link: no navigation
      await page.mouse.up();
      await page.waitForTimeout(300);
      const after = await read(node);
      expect(after.dot).toBeCloseTo(1, 1);
      expect(after.label).toBeCloseTo(1, 1);
    });
  }

  test("in forced colours the held label is also underlined", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
    const { node, x, y } = await press(page);
    await page.mouse.move(x, y);
    const rest = await read(node);
    expect(rest.deco).toBe("none");
    await page.mouse.down();
    await page.waitForTimeout(150);
    expect((await read(node)).deco).toContain("underline");
    await page.mouse.move(2, 2);
    await page.mouse.up();
  });
});

test("the prime mark in an equation is at least 11 px, and the equation does not move for it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const route of ["/research/hess-protection", "/research/component-digital-twin"]) {
    await page.goto(route);
    const out = await page.$$eval(".equation", (eqs) =>
      eqs.flatMap((eq) => {
        const primes = [...eq.querySelectorAll<HTMLElement>(".eq-prime")];
        if (!primes.length) return [];
        const math = eq.querySelector("math") as Element;
        const sizes = primes.map((p) => Number.parseFloat(getComputedStyle(p).fontSize));
        const base = [...math.querySelectorAll("mi, mn")].map((e) => e.getBoundingClientRect().top);
        const h = math.getBoundingClientRect().height;
        // the old rendering: the browser's own size for the prime, no margin
        for (const p of primes) {
          p.style.setProperty("font-size", "math", "important");
          p.style.setProperty("margin-block-start", "0", "important");
        }
        const baseOld = [...math.querySelectorAll("mi, mn")].map(
          (e) => e.getBoundingClientRect().top,
        );
        const hOld = math.getBoundingClientRect().height;
        return [
          {
            min: Math.min(...sizes),
            dh: h - hOld,
            dy: Math.max(...base.map((t, i) => Math.abs(t - baseOld[i]))),
          },
        ];
      }),
    );
    expect(out.length, route).toBeGreaterThan(0);
    for (const e of out) {
      expect(e.min).toBeGreaterThanOrEqual(11);
      // under 1 px: Chromium builds with different maths fonts differ by sub-pixel amounts (CI measured 0.98)
      expect(Math.abs(e.dh), "row height").toBeLessThan(1.5);
      expect(e.dy, "letters and baselines").toBeLessThan(0.6);
    }
  }
});

test.describe("/teaching semester chips", () => {
  for (const width of [320, 390, 768, 1280]) {
    test(`read 'Semester I' and 'Semester II', on one line, with no sideways scroll at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/teaching");
      const chips = await page.$$eval(".dt-chip", (els) =>
        els.map((e) => ({
          text: e.textContent?.trim(),
          lines: e.getClientRects().length,
          h: Math.round(e.getBoundingClientRect().height),
        })),
      );
      expect(chips.length).toBe(10);
      for (const c of chips) {
        expect(c.text).toMatch(/^Semester (I|II)$/);
        expect(c.lines).toBe(1);
        expect(c.h, "one line, not a wrapped pill").toBeLessThan(30);
      }
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over).toBeLessThanOrEqual(0);
      expect(await page.locator("body").textContent()).not.toMatch(/\bSem I/);
    });
  }
});
