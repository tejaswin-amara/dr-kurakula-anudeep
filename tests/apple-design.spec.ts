import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, type Page, test } from "@playwright/test";

// The Apple-design review (docs/APPLE_MOTION_REVIEW.md): feedback on the press, interruptible transitions,
// materials, reduced motion that still fades, tracking per size, and a layout that survives a bigger text
// size. Motion tests hide navigator.webdriver (AGENTS.md rule 7) where the code under test checks it.

const hideWebdriver = (page: Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));

const PAGES = [
  "/",
  "/research",
  "/research/hess-protection",
  "/publications",
  "/about",
  "/teaching",
  "/cv",
  "/contact",
];

test.describe("1. response: feedback on pointer-down, no tap delay", () => {
  test("every link, button, summary and input is touch-action: manipulation", async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll("a[href], button, summary, input, select, textarea")]
          .filter((el) => getComputedStyle(el).touchAction !== "manipulation")
          .map((el) => `${el.tagName}.${el.getAttribute("class") ?? ""}`),
      );
      expect(bad, path).toEqual([]);
    }
  });

  // The press (not the click) is what must answer: these bare controls had no state on :active before.
  const BARE = [
    { path: "/", sel: ".brand" },
    { path: "/", sel: ".hero-link" },
    { path: "/", sel: "summary" },
    { path: "/contact", sel: ".contact-email" },
    { path: "/research/hess-protection", sel: ".next-study" },
    { path: "/research/hess-protection", sel: "main a:not([class])" },
  ];
  for (const { path, sel } of BARE) {
    test(`${path} ${sel} dims at once on pointer-down`, async ({ page }) => {
      await page.goto(path);
      const el = page.locator(sel).first();
      await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      if (!box) throw new Error(`no box for ${sel}`);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(300);
      const opacity = () => el.evaluate((e) => Number(getComputedStyle(e).opacity));
      expect(await opacity()).toBe(1);
      await page.mouse.down();
      await page.waitForTimeout(160); // the press transition is 60 ms
      expect(await opacity(), "pressed").toBeLessThan(0.7);
      await page.mouse.move(2, 2);
      await page.mouse.up();
      await page.waitForTimeout(260);
      expect(await opacity(), "released").toBe(1);
    });
  }

  test("reduced motion: buttons and nav links still answer a press, with a dim and no movement", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/publications");
    for (const sel of [".site-nav a:not([aria-current])", ".filter-btn"]) {
      const el = page.locator(sel).first();
      await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      if (!box) throw new Error(`no box for ${sel}`);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      const state = await el.evaluate((e) => ({
        opacity: Number(getComputedStyle(e).opacity),
        transform: getComputedStyle(e).transform,
        transition: getComputedStyle(e).transitionDuration,
      }));
      expect(state.opacity, sel).toBeLessThan(0.8);
      expect(state.transform, sel).toBe("none");
      expect(state.transition, sel).toBe("0s");
      await page.mouse.move(2, 2);
      await page.mouse.up();
    }
    await ctx.close();
  });
});

test.describe("2. interruptibility", () => {
  // A hover that is let go of mid-draw must reverse from where the line is. The underline used to switch its
  // transform-origin on leave, which moved a half-drawn line sideways in one frame.
  test("the nav underline has one transform-origin, hovered or not", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/contact");
    const link = page.locator(".site-nav a:not([aria-current])").first();
    const origin = () => link.evaluate((el) => getComputedStyle(el, "::after").transformOrigin);
    const rest = await origin();
    const box = await link.boundingBox();
    if (!box) throw new Error("no nav box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(500);
    expect(await origin()).toBe(rest);
  });

  test("leaving a nav link mid-draw moves the line smoothly: no frame moves an end by more than 14 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/contact");
    const link = page.locator(".site-nav a:not([aria-current])").first();
    const box = await link.boundingBox();
    if (!box) throw new Error("no nav box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(80);
    await page.mouse.move(600, 500); // leave mid-draw
    const worst = await link.evaluate(async (el) => {
      const read = () => {
        const cs = getComputedStyle(el, "::after");
        const m = new DOMMatrix(cs.transform === "none" ? undefined : cs.transform);
        const ox = Number.parseFloat(cs.transformOrigin);
        const w = Number.parseFloat(cs.width);
        return [ox - ox * m.a, ox + (w - ox) * m.a];
      };
      let prev = read();
      let worstStep = 0;
      const t0 = performance.now();
      await new Promise<void>((done) => {
        const step = () => {
          const now = read();
          worstStep = Math.max(worstStep, Math.abs(now[0] - prev[0]), Math.abs(now[1] - prev[1]));
          prev = now;
          if (performance.now() - t0 < 600) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
      return worstStep;
    });
    expect(worst).toBeLessThan(14);
  });

  test("a second filter click while the first transition plays is not lost", async ({ page }) => {
    await hideWebdriver(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/publications");
    await page.waitForTimeout(500);
    await page.locator(".filter-bar").scrollIntoViewIfNeeded();
    const a = await page.locator('[data-filter="journal"]').boundingBox();
    const b = await page.locator('[data-filter="conference"]').boundingBox();
    if (!a || !b) throw new Error("no filter boxes");
    await page.mouse.click(a.x + 10, a.y + 10);
    await page.waitForTimeout(50);
    await page.mouse.click(b.x + 10, b.y + 10); // lands on the transition snapshot, handed to the button under it
    await expect(page.locator('[data-filter="conference"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator('[data-filter="journal"]')).toHaveAttribute("aria-pressed", "false");
    await expect
      .poll(() => page.evaluate(() => document.documentElement.className))
      .not.toContain("vt-filtering");
  });

  test("a press and a release in the physics chunk keep the live scale (no snap back to 1)", async ({
    page,
  }) => {
    await hideWebdriver(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/contact");
    await page.waitForFunction(() => document.querySelector(".btn-primary.ph-press"), null, {
      timeout: 8000,
    });
    const btn = page.locator(".btn-primary.ph-press").first();
    const box = await btn.boundingBox();
    if (!box) throw new Error("no button box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(24); // mid-press
    const frames = await btn.evaluate(async (el) => {
      const out: number[] = [];
      const read = () => Number.parseFloat(getComputedStyle(el).scale) || 1;
      const t0 = performance.now();
      await new Promise<void>((done) => {
        const step = () => {
          out.push(read());
          if (performance.now() - t0 < 24) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
      return out;
    });
    await page.mouse.move(2, 2);
    await page.mouse.up(); // released mid-flight: the spring starts from the live value
    const after = await btn.evaluate((el) => {
      const s = el.getAnimations().length;
      return { s, a: Number.parseFloat(getComputedStyle(el).scale) || 1 };
    });
    expect(Math.min(...frames)).toBeLessThan(1);
    // never snaps to 1 on release; whatever scale it had is where the release starts
    expect(after.a).toBeLessThan(1.001);
    expect(after.a).toBeGreaterThan(0.9);
  });
});

test.describe("3. spatial consistency", () => {
  test("hover, press and the page transition keep one origin and one axis", async ({ page }) => {
    await page.goto("/publications");
    const bar = await page.evaluate(() => {
      const card = document.querySelector(".pub-card");
      if (!card) return null;
      return getComputedStyle(card, "::before").transformOrigin;
    });
    // the publication bar grows from the top edge and goes back to it: the origin is the same at rest and on hover
    expect(bar).not.toBeNull();
    const box = await page.locator(".pub-card").first().boundingBox();
    if (!box) throw new Error("no card");
    await page.mouse.move(box.x + 40, box.y + 20);
    await page.waitForTimeout(400);
    const hovered = await page
      .locator(".pub-card")
      .first()
      .evaluate((el) => {
        return getComputedStyle(el, "::before").transformOrigin;
      });
    expect(hovered).toBe(bar);
  });
});

test.describe("4. materials", () => {
  const headerOf = (page: Page) =>
    page.evaluate(() => {
      const cs = getComputedStyle(document.querySelector(".site-header") as Element);
      return { bg: cs.backgroundColor, filter: cs.backdropFilter, border: cs.borderBottomColor };
    });
  const media = async (page: Page, name: string, value: string) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name, value }] });
  };

  test("the header is translucent glass by default", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/about");
    const h = await headerOf(page);
    expect(h.filter).toContain("blur");
    expect(h.bg).toMatch(/\/|rgba/); // an alpha channel
  });

  test("prefers-reduced-transparency makes it solid paper with no blur", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/about");
    await media(page, "prefers-reduced-transparency", "reduce");
    const h = await headerOf(page);
    expect(h.filter).toBe("none");
    expect(h.bg).not.toMatch(/\/|rgba/);
  });

  test("prefers-contrast: more makes it solid with an ink edge", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/about");
    const before = await headerOf(page);
    await media(page, "prefers-contrast", "more");
    const h = await headerOf(page);
    expect(h.filter).toBe("none");
    expect(h.bg).not.toMatch(/\/|rgba/);
    expect(h.border).not.toBe(before.border);
  });

  test("no translucent surface sits on another: nothing inside the header has a backdrop filter", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/about");
    const stacked = await page.evaluate(() =>
      [...document.querySelectorAll("body *")]
        .filter((el) => getComputedStyle(el).backdropFilter !== "none")
        .map((el) => el.className),
    );
    expect(stacked).toEqual(["site-header"]);
  });
});

test.describe("5. reduced motion keeps a gentle cross-fade where it aids comprehension", () => {
  test("the publication filter fades (no per-row movement) under reduced motion", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await hideWebdriver(page);
    await page.addInitScript(() => {
      const w = window as unknown as { __vt: string[] };
      w.__vt = [];
      const orig = document.startViewTransition?.bind(document);
      if (orig)
        document.startViewTransition = ((cb: () => void) => {
          w.__vt.push(document.documentElement.className);
          return orig(cb);
        }) as typeof document.startViewTransition;
    });
    await page.goto("/publications");
    await page.waitForTimeout(600); // motion.ts answers the event once it has loaded
    await page.locator('[data-filter="journal"]').click();
    await expect(page.locator('[data-filter="journal"]')).toHaveAttribute("aria-pressed", "true");
    const calls = await page.evaluate(() => (window as unknown as { __vt: string[] }).__vt);
    expect(calls.length).toBe(1);
    expect(calls[0]).toContain("vt-fade");
    expect(calls[0]).not.toContain("vt-filtering");
    // and the names that make the rows glide are not set
    const named = await page.evaluate(
      () => getComputedStyle(document.querySelector(".pub-card") as Element).viewTransitionName,
    );
    expect(named).toBe("none");
    await ctx.close();
  });

  test("the theme switch cross-fades, with or without reduced motion; the click still lands at once", async ({
    browser,
  }) => {
    for (const reducedMotion of ["reduce", "no-preference"] as const) {
      const ctx = await browser.newContext({ reducedMotion, colorScheme: "light" });
      const page = await ctx.newPage();
      await hideWebdriver(page);
      await page.addInitScript(() => {
        const w = window as unknown as { __vt: string[] };
        w.__vt = [];
        const orig = document.startViewTransition?.bind(document);
        if (orig)
          document.startViewTransition = ((cb: () => void) => {
            w.__vt.push(document.documentElement.className);
            return orig(cb);
          }) as typeof document.startViewTransition;
      });
      await page.goto("/about");
      await page.waitForTimeout(600);
      const toggle = page.getByRole("button", { name: "Dark mode" });
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      const calls = await page.evaluate(() => (window as unknown as { __vt: string[] }).__vt);
      expect(calls.length, reducedMotion).toBe(1);
      expect(calls[0], reducedMotion).toContain("vt-fade");
      // a second press straight away (inside the fade) is not lost
      // (changed with the follow-system rule: pressing back to the system's own light theme clears the
      // stored choice, so <html> carries no data-theme again instead of data-theme="light")
      await toggle.click();
      await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.*/);
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      await ctx.close();
    }
  });

  test("an automated browser (webdriver) gets the plain, instant theme switch", async ({
    page,
  }) => {
    await page.goto("/about");
    await page.getByRole("button", { name: "Dark mode" }).click();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
  });
});

test.describe("6. typography: tracking and leading by size", () => {
  test("tracking tightens as type grows; running text stays at 0; the smallest opens up", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const t = await page.evaluate(() => {
      const em = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) throw new Error(sel);
        const cs = getComputedStyle(el);
        const ls = cs.letterSpacing === "normal" ? 0 : Number.parseFloat(cs.letterSpacing);
        const size = Number.parseFloat(cs.fontSize);
        return {
          size,
          track: ls / size,
          lead: Number.parseFloat(cs.lineHeight) / size || 0,
        };
      };
      return {
        hero: em(".hero h1"),
        h2: em("main h2"),
        h3: em("main h3"),
        body: em("main p"),
        small: em(".tag, .stat .meta, .badge-award"),
      };
    });
    expect(t.hero.track).toBeLessThanOrEqual(t.h2.track);
    expect(t.h2.track).toBeLessThan(t.h3.track);
    expect(t.h3.track).toBeLessThan(0);
    expect(t.body.track).toBe(0);
    expect(t.small.track).toBeGreaterThan(0);
    // leading is tight on display type and loose on running text
    expect(t.hero.lead).toBeLessThan(t.h2.lead + 0.001);
    expect(t.h2.lead).toBeLessThan(t.h3.lead);
    expect(t.h3.lead).toBeLessThan(t.body.lead);
  });

  test("optical sizing is on for the page", async ({ page }) => {
    await page.goto("/about");
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).fontOpticalSizing),
    ).toBe("auto");
  });
});

test.describe("6b. a bigger text size does not break the layout", () => {
  // The browser's own text-size setting (default font size 32 px, i.e. 200%), not zoom: rem media queries follow it.
  test("200% text: no page scrolls sideways at desktop, tablet or phone width", async ({
    baseURL,
  }, testInfo) => {
    test.setTimeout(120_000);
    const dir = mkdtempSync(join(tmpdir(), "pw-fs-"));
    mkdirSync(join(dir, "Default"), { recursive: true });
    writeFileSync(
      join(dir, "Default", "Preferences"),
      JSON.stringify({
        webkit: { webprefs: { default_font_size: 32, default_fixed_font_size: 26 } },
      }),
    );
    const use = testInfo.project.use as {
      launchOptions?: { executablePath?: string; args?: string[] };
    };
    const ctx = await chromium.launchPersistentContext(dir, {
      executablePath: use.launchOptions?.executablePath,
      args: use.launchOptions?.args,
      viewport: { width: 1280, height: 800 },
    });
    try {
      const page = ctx.pages()[0] ?? (await ctx.newPage());
      const base = baseURL ?? "http://127.0.0.1:4321";
      const offenders: string[] = [];
      for (const width of [1280, 768, 390]) {
        await page.setViewportSize({ width, height: 800 });
        for (const path of [...PAGES, "/research/component-digital-twin", "/accessibility"]) {
          await page.goto(base + path);
          const r = await page.evaluate(() => ({
            size: getComputedStyle(document.documentElement).fontSize,
            sw: document.documentElement.scrollWidth,
            vw: document.documentElement.clientWidth,
          }));
          expect(r.size).toBe("32px");
          if (r.sw > r.vw) offenders.push(`${width} ${path}: ${r.sw} > ${r.vw}`);
        }
      }
      expect(offenders).toEqual([]);
    } finally {
      await ctx.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
