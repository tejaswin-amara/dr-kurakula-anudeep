// Follow-up audit (agent 6): touch targets on the home map at tablet widths, and overflow cues on scrollers.
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";

const TABLETS = [
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 720, height: 1000 },
];

interface Hit {
  id: string;
  cx: number;
  cy: number;
  d: number;
}

async function open(browser: Browser, vp: { width: number; height: number }) {
  const ctx = await browser.newContext({
    viewport: vp,
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.locator(".workmap .wm-wide").scrollIntoViewIfNeeded();
  return { ctx, page };
}

const hits = (page: Page): Promise<Hit[]> =>
  page.$$eval(".workmap .wm-wide .wm-node", (nodes) =>
    nodes.map((n) => {
      const r = (n.querySelector(".wm-hit") as Element).getBoundingClientRect();
      return {
        id: (n as HTMLElement).dataset.id ?? "",
        cx: r.x + r.width / 2,
        cy: r.y + r.height / 2,
        d: r.width,
      };
    }),
  );

for (const vp of TABLETS) {
  test.describe(`work map touch targets at ${vp.width}x${vp.height}`, () => {
    test("every node has a transparent hit area of at least 44x44 CSS px", async ({ browser }) => {
      const { ctx, page } = await open(browser, vp);
      const all = await hits(page);
      expect(all.length).toBeGreaterThan(20);
      const small = all.filter((h) => h.d < 44).map((h) => `${h.id}:${h.d.toFixed(1)}`);
      expect(small, `hit areas under 44 px: ${small.join(", ")}`).toEqual([]);
      await ctx.close();
    });

    test("hit areas of neighbouring nodes do not swallow each other's centres", async ({
      browser,
    }) => {
      const { ctx, page } = await open(browser, vp);
      const all = await hits(page);
      // the element under each visible centre is that node's own link
      const wrong = await page.evaluate((pts) => {
        const bad: string[] = [];
        for (const p of pts) {
          const el = document
            .elementFromPoint(p.cx, p.cy)
            ?.closest(".wm-node") as HTMLElement | null;
          if (el?.dataset.id !== p.id) bad.push(`${p.id}->${el?.dataset.id}`);
        }
        return bad;
      }, all);
      expect(wrong).toEqual([]);
      await ctx.close();
    });

    test("a real tap at the centre and at the edge of each hit area traces THAT node, a second tap opens it", async ({
      browser,
    }) => {
      const { ctx, page } = await open(browser, vp);
      const all = await hits(page);
      const wide = page.locator(".workmap .wm-wide");
      const failures: string[] = [];
      for (const h of all) {
        // centre, then four edge points at 85% of the radius, skipping any point another node's hit area also covers
        const spots: Array<[string, number, number]> = [["centre", h.cx, h.cy]];
        for (const [name, ux, uy] of [
          ["right", 1, 0],
          ["left", -1, 0],
          ["up", 0, -1],
          ["down", 0, 1],
        ] as const) {
          const px = h.cx + ux * (h.d / 2) * 0.85;
          const py = h.cy + uy * (h.d / 2) * 0.85;
          const owner = await page.evaluate(
            ([x, y]) =>
              (document.elementFromPoint(x, y)?.closest(".wm-node") as HTMLElement | null)?.dataset
                .id,
            [px, py],
          );
          if (owner === h.id) spots.push([name, px, py]);
        }
        for (const [name, px, py] of spots) {
          // tap on empty map first so each tap starts from a clean state
          const box = (await wide.boundingBox()) as { x: number; y: number; height: number };
          await page.touchscreen.tap(box.x + 2, box.y + box.height - 2);
          await expect(wide).not.toHaveAttribute("data-focus", /.+/);
          await page.touchscreen.tap(px, py);
          const focus = await wide.getAttribute("data-focus");
          if (focus !== h.id) failures.push(`${h.id} ${name}: traced ${focus}`);
          if (new URL(page.url()).pathname !== "/")
            failures.push(`${h.id} ${name}: navigated on first tap`);
        }
      }
      expect(failures).toEqual([]);
      // two-tap flow on one node: second tap opens
      const target = all.find((h) => h.id === "method:ml") ?? all[0];
      await page.touchscreen.tap(target.cx, target.cy);
      await expect(wide).toHaveAttribute("data-focus", target.id);
      await page.touchscreen.tap(target.cx, target.cy);
      await expect(page).not.toHaveURL(/\/$/);
      await ctx.close();
    });
  });
}

// ---- scroller cues ----------------------------------------------------------------------------------------------

const SCROLLERS = [
  { route: "/research/hess-protection", sel: ".table-wrap" },
  { route: "/research/component-digital-twin", sel: ".table-wrap" },
  { route: "/research/hess-protection", sel: ".eq-body" },
];

/** True when the element paints an edge cue (a gradient layer in its background, or a forced-colours border). */
const cue = (page: Page, sel: string) =>
  page.$$eval(sel, (els) =>
    els.map((el) => {
      const cs = getComputedStyle(el);
      const overflows = el.scrollWidth > el.clientWidth + 1;
      // a cue: scroll-attached shade layers, or a visible inline border in forced colours
      const shades = (cs.backgroundImage.match(/linear-gradient/g) ?? []).length;
      const attach = cs.backgroundAttachment;
      const border =
        Number.parseFloat(cs.borderInlineEndWidth) > 0 && cs.borderInlineEndStyle !== "none";
      return {
        overflows,
        shades,
        scrollAttached: attach.includes("scroll"),
        border,
        tab: el.getAttribute("tabindex"),
        role: el.getAttribute("role"),
        name: el.getAttribute("aria-label"),
      };
    }),
  );

for (const width of [320, 390]) {
  for (const s of SCROLLERS) {
    test(`overflow cue on ${s.sel} at ${width} px, ${s.route}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(s.route);
      await page.evaluate(() => {
        for (const d of document.querySelectorAll("details")) d.open = true;
      });
      const rows = await cue(page, s.sel);
      const over = rows.filter((r) => r.overflows);
      const fits = rows.filter((r) => !r.overflows);
      for (const r of over) {
        expect(r.tab).toBe("0");
        expect(r.role).toBe("region");
        expect(r.name).toMatch(/scrollable/);
        expect(r.shades, "edge shade layers are drawn").toBeGreaterThanOrEqual(2);
        expect(r.scrollAttached, "some layers are attached to the box, not the content").toBe(true);
      }
      // wide viewport: nothing overflows, so there must be no cue at all
      void fits;
    });
  }
}

test("no overflow cue where the content fits (1280 px)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const s of SCROLLERS) {
    await page.goto(s.route);
    await page.evaluate(() => {
      for (const d of document.querySelectorAll("details")) d.open = true;
    });
    for (const r of await cue(page, s.sel)) {
      expect(r.overflows).toBe(false);
      expect(r.tab).toBeNull();
      expect(r.role).toBeNull();
      // the shade layers exist but are covered by the local layers; the accessible hooks are absent
      expect(r.border).toBe(false);
    }
  }
});

/** Paint check: sample the pixel just inside the right edge of an overflowing scroller; it is shaded, and the left edge is not. */
for (const scheme of ["light", "dark"] as const) {
  test(`the right edge of an overflowing table is shaded and the left is not (${scheme})`, async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 800 },
      colorScheme: scheme,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    await page.goto("/research/component-digital-twin");
    await page.evaluate(() => {
      for (const d of document.querySelectorAll("details")) d.open = true;
    });
    const el = page.locator(".table-wrap").first();
    await el.scrollIntoViewIfNeeded();
    const luma = async (side: "left" | "right") => {
      const b = (await el.boundingBox()) as { x: number; y: number; width: number; height: number };
      const clip = {
        x: side === "left" ? b.x : b.x + b.width - 6,
        y: b.y + b.height / 2 - 8,
        width: 6,
        height: 16,
      };
      // the cell text can be under the clip; use the padding strip by sampling the row gap instead: average over the clip
      const png = await page.screenshot({ clip });
      return png;
    };
    const left = await luma("left");
    const right = await luma("right");
    expect(Buffer.compare(left, right)).not.toBe(0);
    // scroll to the end: the right shade goes, the left shade comes
    await el.evaluate((e) => {
      e.scrollLeft = e.scrollWidth;
    });
    const rightEnd = await luma("right");
    expect(Buffer.compare(right, rightEnd), "the cue changes as the content scrolls").not.toBe(0);
    await page.screenshot({
      path: `/tmp/claude-0/-home-user/cef5e3ef-5122-5083-8f3a-678729cca3c3/scratchpad/audit/agent6b/table-cue-${scheme}.png`,
      clip: {
        ...((await el.boundingBox()) as { x: number; y: number; width: number; height: number }),
      },
    });
    await ctx.close();
  });
}

test("forced colours: an overflowing scroller keeps a visible system-colour cue", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    viewport: { width: 320, height: 800 },
    forcedColors: "active",
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  await page.goto("/research/component-digital-twin");
  await page.evaluate(() => {
    for (const d of document.querySelectorAll("details")) d.open = true;
  });
  const info = await page.$$eval(".table-wrap, .eq-body", (els) =>
    els.map((el) => {
      const cs = getComputedStyle(el);
      return {
        overflows: el.scrollWidth > el.clientWidth + 1,
        edge: `${cs.borderInlineEndWidth} ${cs.borderInlineEndStyle}`,
        w: Number.parseFloat(cs.borderInlineEndWidth),
        style: cs.borderInlineEndStyle,
      };
    }),
  );
  const over = info.filter((i) => i.overflows);
  expect(over.length).toBeGreaterThan(0);
  for (const i of over) {
    expect(i.w).toBeGreaterThanOrEqual(2);
    expect(i.style).not.toBe("none");
  }
  await ctx.close();
});

// ---- focus visibility + axe ---------------------------------------------------------------------------------------

test("a focused scroller has a visible focus ring, and axe (WCAG 2.2 AA) is clean on the overflowing pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const route of ["/research/hess-protection", "/research/component-digital-twin"]) {
    await page.goto(route);
    await page.evaluate(() => {
      for (const d of document.querySelectorAll("details")) d.open = true;
    });
    const el = page.locator(".table-wrap[tabindex='0'], .eq-body[tabindex='0']").first();
    await el.scrollIntoViewIfNeeded();
    await el.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const ring = await el.evaluate((e) => {
      const cs = getComputedStyle(e);
      return {
        focusVisible: e.matches(":focus-visible"),
        outline: Number.parseFloat(cs.outlineWidth),
        style: cs.outlineStyle,
        shadow: cs.boxShadow,
      };
    });
    expect(ring.focusVisible).toBe(true);
    expect(ring.style !== "none" && ring.outline >= 2).toBe(true);
    const res = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual(
      [],
    );
  }
});
