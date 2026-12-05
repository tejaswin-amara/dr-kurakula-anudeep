import { expect, type Page, test } from "@playwright/test";

// Motion robustness: every reveal is triggered once and ends in the finished state, whatever the
// route to it (scrolling, no JavaScript, reduced motion). Layout must not shift.

const PAGES = ["/", "/about", "/teaching", "/publications", "/cv", "/contact", "/accessibility"];

const SIZES = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

/** Automated browsers skip reveals on purpose (static captures); these tests want the real behaviour. */
async function realBrowser(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
  });
}

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = await page.evaluate(() => innerHeight);
  for (let y = 0; y <= height; y += Math.round(vh * 0.5)) {
    await page.evaluate((top) => scrollTo(0, top), y);
    await page.waitForTimeout(70);
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1300);
}

for (const size of SIZES) {
  test.describe(`scroll reveals at ${size.width}`, () => {
    test.use({ viewport: size });
    for (const path of PAGES) {
      test(`${path} ends fully revealed`, async ({ page }) => {
        await realBrowser(page);
        await page.goto(path);
        await page.waitForLoadState("load");
        const waited = await page.evaluate(() => document.querySelectorAll(".rv-wait").length);
        await scrollThrough(page);
        const left = await page.evaluate(() =>
          Array.from(document.querySelectorAll(".rv-wait")).map(
            (el) => `${el.tagName}.${el.className}`,
          ),
        );
        expect(left, `${waited} elements waited, these never revealed`).toEqual([]);
        // every revealed element also carries rv-in, never both
        expect(await page.locator(".rv-wait.rv-in").count()).toBe(0);
      });
    }
  });
}

test.describe("default is the finished state", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    for (const path of PAGES) {
      test(`${path} hides nothing`, async ({ page }) => {
        await realBrowser(page);
        await page.goto(path);
        expect(await page.locator(".rv-wait").count()).toBe(0);
      });
    }
  });
});

test.describe("layout shift", () => {
  for (const [width, height, path] of [
    [1440, 900, "/"],
    [1440, 900, "/about"],
    [1280, 720, "/"],
  ] as const) {
    test(`${path} shifts less than 0.01 at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await realBrowser(page);
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number };
        w.__cls = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as {
            value: number;
            hadRecentInput: boolean;
          }[]) {
            if (!e.hadRecentInput) w.__cls += e.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(path);
      await page.waitForLoadState("load");
      await page.waitForTimeout(800);
      await scrollThrough(page);
      const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
      expect(cls).toBeLessThan(0.01);
    });
  }
});

// ---------------------------------------------------------------------------------------------------
// Site-wide motion language (src/styles/motion.css, src/lib/motion.ts, src/lib/graph-entrance.ts).

const ALL_ROUTES = [
  "/",
  "/research",
  "/research/hess-protection",
  "/research/component-digital-twin",
  "/research/embedded-iot",
  "/publications",
  "/about",
  "/teaching",
  "/cv",
  "/contact",
  "/news",
  "/accessibility",
  "/ask",
  "/no-such-page",
];

/** Entrance targets that ended up transparent (the graph parts are checked separately). */
async function transparent(page: Page) {
  return page.evaluate(() => {
    const bad: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(
      "[data-enter], [data-rv], [data-rv] > *, .rfig",
    )) {
      if (el.closest("[hidden]")) continue;
      const cs = getComputedStyle(el);
      if (cs.display !== "none" && cs.opacity !== "1") {
        bad.push(`${el.tagName}.${el.className} opacity ${cs.opacity}`);
      }
    }
    return bad;
  });
}

test.describe("motion completes and nothing stays invisible", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  for (const path of ALL_ROUTES) {
    test(`${path}`, async ({ page }) => {
      await realBrowser(page);
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.classList.contains("motion"))).toBe(
        true,
      );
      await scrollThrough(page);
      await page.waitForTimeout(3200); // the longest entrance (the graph) is under 3 s
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      expect(await page.locator(".rv-wait").count()).toBe(0);
      expect(await transparent(page)).toEqual([]);
    });
  }
});

test.describe("reduced motion reaches the final state at once", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  for (const path of ["/", "/research", "/research/hess-protection", "/publications"]) {
    test(`${path}`, async ({ page }) => {
      await realBrowser(page);
      await page.goto(path);
      const state = await page.evaluate(() => ({
        motion: document.documentElement.classList.contains("motion"),
        running: document.getAnimations().filter((a) => a.playState === "running").length,
        waiting: document.querySelectorAll(".rv-wait").length,
        h1: getComputedStyle(document.querySelector("h1") as Element).opacity,
      }));
      expect(state).toEqual({ motion: false, running: 0, waiting: 0, h1: "1" });
      expect(await transparent(page)).toEqual([]);
    });
  }
});

test.describe("automation sees the static page", () => {
  test("navigator.webdriver: no motion class, nothing waiting", async ({ page }) => {
    await page.goto("/");
    const s = await page.evaluate(() => ({
      motion: document.documentElement.classList.contains("motion"),
      waiting: document.querySelectorAll(".rv-wait").length,
    }));
    expect(s).toEqual({ motion: false, waiting: 0 });
  });
});

test.describe("JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  for (const path of ["/", "/research", "/research/hess-protection", "/publications"]) {
    test(`${path} is complete`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.locator("h1").first()).toHaveCSS("opacity", "1");
      expect(await page.locator("html.motion").count()).toBe(0);
      expect(await page.locator(".rv-wait").count()).toBe(0);
      if (path === "/" || path === "/research") {
        const edges = page.locator(".hg-wide .hg-edge");
        expect(await edges.count()).toBeGreaterThan(10);
        await expect(edges.first()).toHaveCSS("opacity", "1");
        await expect(page.locator(".hg-wide .hg-label").first()).toHaveCSS("opacity", "1");
      }
    });
  }
});

test.describe("print turns motion off", () => {
  test("hidden-by-default states do not apply in print", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await realBrowser(page);
    await page.goto("/research/hess-protection");
    expect(await page.locator(".rv-wait").count()).toBeGreaterThan(0); // something is below the fold
    await page.emulateMedia({ media: "print" });
    const bad = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>(".rv-wait")) {
        for (const c of [el, ...Array.from(el.querySelectorAll<HTMLElement>("*"))]) {
          const cs = getComputedStyle(c);
          if (cs.animationName !== "none") out.push(`animation ${c.tagName}`);
          if (cs.opacity === "0") out.push(`opacity ${c.tagName}.${c.className}`);
          if (cs.transform.startsWith("matrix(0,")) out.push(`collapsed ${c.tagName}`);
        }
      }
      return out;
    });
    expect(bad).toEqual([]);
  });
});

test.describe("navigation", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("cross-document view transitions run, and not under reduced motion", async ({ page }) => {
    await realBrowser(page);
    await page.addInitScript(() => {
      addEventListener("pageswap", (e) => {
        const vt = (e as unknown as { viewTransition: unknown }).viewTransition;
        sessionStorage.setItem("vt", vt ? "1" : "0");
      });
    });
    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    await page.goto("/");
    await nav.getByRole("link", { name: "About" }).click();
    await page.waitForURL("**/about");
    expect(await page.evaluate(() => sessionStorage.getItem("vt"))).toBe("1");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await nav.getByRole("link", { name: "Teaching" }).click();
    await page.waitForURL("**/teaching");
    expect(await page.evaluate(() => sessionStorage.getItem("vt"))).toBe("0");
  });

  test("rapid navigation and back/forward never observe an element twice", async ({ page }) => {
    await realBrowser(page);
    await page.addInitScript(() => {
      const w = window as unknown as { __seen: Map<Element, number> };
      w.__seen = new Map();
      const observe = IntersectionObserver.prototype.observe;
      IntersectionObserver.prototype.observe = function (el: Element) {
        w.__seen.set(el, (w.__seen.get(el) ?? 0) + 1);
        return observe.call(this, el);
      };
    });
    const hops = ["/", "/research", "/research/hess-protection", "/about", "/", "/publications"];
    for (const h of hops) await page.goto(h, { waitUntil: "domcontentloaded" });
    for (let i = 0; i < 3; i++) await page.goBack({ waitUntil: "domcontentloaded" });
    await page.goForward({ waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await page.evaluate(() =>
      dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
    );
    await scrollThrough(page);
    const max = await page.evaluate(() =>
      Math.max(0, ...(window as unknown as { __seen: Map<Element, number> }).__seen.values()),
    );
    expect(max).toBeLessThanOrEqual(1);
    expect(await page.locator(".rv-wait").count()).toBe(0);
  });
});

test.describe("work graph entrance", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  /** The computed look of every part of the wide graph. */
  const look = (page: Page) =>
    page.evaluate(() =>
      Array.from(
        document.querySelectorAll<SVGElement>(
          ".hg-wide .hg-land, .hg-wide .hg-edge, .hg-wide .hg-dot, .hg-wide .hg-halo, .hg-wide .hg-label",
        ),
      ).map((el) => {
        const cs = getComputedStyle(el);
        return [
          el.getAttribute("class"),
          cs.opacity,
          cs.transform,
          cs.strokeDasharray,
          cs.strokeDashoffset,
        ].join("|");
      }),
    );

  for (const path of ["/", "/research"]) {
    test(`${path}: plays in under 3 s and ends in the static state`, async ({ page }) => {
      // the static reference: automation skips the entrance
      await page.goto(path);
      const staticLook = await look(page);
      expect(staticLook.length).toBeGreaterThan(40);

      await realBrowser(page);
      await page.goto(path);
      await page.locator("[data-hero-figure]").scrollIntoViewIfNeeded();
      await page.waitForTimeout(350);
      const mid = await page.evaluate(() => {
        const anims = (document.querySelector("[data-hero-figure]") as Element).getAnimations({
          subtree: true,
        });
        let end = 0;
        for (const a of anims)
          end = Math.max(end, Number(a.effect?.getComputedTiming().endTime ?? 0));
        const paper = document.querySelector(".hg-wide .k-paper .hg-dot") as SVGElement;
        return { running: anims.length, end, paper: getComputedStyle(paper).opacity };
      });
      expect(mid.running).toBeGreaterThan(20);
      expect(mid.end).toBeLessThanOrEqual(3000);
      expect(Number(mid.paper)).toBeLessThan(0.05); // papers come late in the sequence
      await page.waitForTimeout(3000);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      expect(await look(page)).toEqual(staticLook);
    });
  }

  test("hover focus still lights neighbours and dims the rest", async ({ page }) => {
    await realBrowser(page);
    await page.goto("/");
    await page.waitForTimeout(3300);
    await page.locator(".hg-wide .hg-node.k-thread").first().hover();
    await expect(page.locator(".hg-wide[data-focus]")).toHaveCount(1);
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll(".hg-wide .hg-node:not(.on)")).every(
            (n) => getComputedStyle(n).opacity === "0.18",
          ),
        ),
      )
      .toBe(true);
  });

  test("hovering mid-entrance finishes it", async ({ page }) => {
    await realBrowser(page);
    await page.goto("/");
    await page.waitForTimeout(300);
    await page.locator(".hg-wide .hg-node.k-thread").first().hover();
    await page.waitForTimeout(100);
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => !(a instanceof CSSTransition) && a.playState === "running").length,
    );
    expect(running).toBe(0);
  });
});
