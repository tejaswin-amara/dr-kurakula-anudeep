import { expect, type Page, test } from "@playwright/test";

// Spring physics (ADR 0012): one lazy chunk, requested only where it is used and only when motion is
// allowed. These tests need the real behaviour, so navigator.webdriver is forced false, as in
// tests/motion.spec.ts. The default (webdriver true, like an audit run) must never request the chunk.

async function realBrowser(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
  });
}

/** URLs of the physics chunk this page asks for, and every console or CSP error it raises. */
function watch(page: Page) {
  const chunks: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => {
    if (/\/physics[.-]/.test(r.url())) chunks.push(r.url());
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return { chunks, errors };
}

test.describe("the chunk is only requested where it is used", () => {
  test("an automated browser (webdriver) never requests it", async ({ page }) => {
    const w = watch(page);
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForTimeout(2500);
    expect(w.chunks).toEqual([]);
    await expect(page.locator(".ph-tilt, .ph-own, .ph-burst")).toHaveCount(0);
  });

  test("reduced motion never requests it", async ({ page }) => {
    await realBrowser(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const w = watch(page);
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForTimeout(2500);
    expect(w.chunks).toEqual([]);
    await expect(page.locator(".ph-tilt, .ph-own, .ph-burst")).toHaveCount(0);
  });

  for (const path of ["/accessibility", "/research/hess-protection"]) {
    test(`${path} has no hook element and requests nothing`, async ({ page }) => {
      await realBrowser(page);
      const w = watch(page);
      await page.goto(path, { waitUntil: "load" });
      await page.waitForTimeout(2500);
      expect(w.chunks).toEqual([]);
    });
  }

  test("a touch screen on a page with only buttons requests nothing", async ({ browser }) => {
    const ctx = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
    });
    const page = await ctx.newPage();
    await realBrowser(page);
    const w = watch(page);
    await page.goto("/contact", { waitUntil: "load" });
    await page.waitForTimeout(2500);
    expect(w.chunks).toEqual([]);
    await ctx.close();
  });

  test("a fine pointer on a page with hooks requests it once, after load", async ({ page }) => {
    await realBrowser(page);
    const w = watch(page);
    await page.goto("/publications", { waitUntil: "load" });
    await expect.poll(() => w.chunks.length).toBe(1);
    expect(w.errors).toEqual([]);
  });
});

test.describe("granted stamp burst", () => {
  test("throws 18 particles from an aria-hidden box, then leaves no DOM and no animation", async ({
    page,
  }) => {
    await realBrowser(page);
    const w = watch(page);
    await page.goto("/publications", { waitUntil: "load" });
    const stamp = page.locator(".stamp-granted").first();
    await page.waitForSelector(".ph-burst");
    const info = await stamp.evaluate((s) => {
      const box = s.querySelector(".ph-burst");
      return {
        hidden: box?.getAttribute("aria-hidden"),
        count: box?.querySelectorAll(".ph-p").length,
        events: box ? getComputedStyle(box).pointerEvents : "",
        inside: !!box && s.contains(box),
        amber: box?.querySelectorAll(".ph-p.is-amber").length,
        animated: box ? box.getAnimations({ subtree: true }).length : 0,
      };
    });
    expect(info).toMatchObject({
      hidden: "true",
      count: 18,
      events: "none",
      inside: true,
      amber: 9,
    });
    expect(info.animated).toBe(18);
    // every particle plays transform and opacity only
    const props = await stamp.evaluate((s) => {
      const names = new Set<string>();
      for (const a of s.querySelector(".ph-burst")?.getAnimations({ subtree: true }) ?? [])
        for (const k of (a.effect as KeyframeEffect).getKeyframes())
          for (const key of Object.keys(k)) names.add(key);
      return [...names].sort();
    });
    expect(
      props.filter(
        (n) =>
          !["composite", "easing", "offset", "computedOffset", "opacity", "transform"].includes(n),
      ),
    ).toEqual([]);
    // about a second later it is gone: box removed, nothing left running on the stamp
    await page.waitForSelector(".ph-burst", { state: "detached", timeout: 4000 });
    await expect(page.locator(".ph-p")).toHaveCount(0);
    expect(await stamp.evaluate((s) => s.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await stamp.evaluate((s) => s.getAttribute("style"))).toBeNull();
    expect(w.errors).toEqual([]);
  });

  test("plays once: scrolling away and back does not throw it again", async ({ page }) => {
    await realBrowser(page);
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForSelector(".ph-burst");
    await page.waitForSelector(".ph-burst", { state: "detached", timeout: 4000 });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(800);
    await expect(page.locator(".ph-burst")).toHaveCount(0);
  });

  test("forced colours: no burst", async ({ page }) => {
    await realBrowser(page);
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForTimeout(2500);
    await expect(page.locator(".ph-burst, .ph-own")).toHaveCount(0);
  });

  test("print: the burst is cleared and cannot be shown", async ({ page }) => {
    await realBrowser(page);
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForSelector(".ph-burst");
    await page.emulateMedia({ media: "print" });
    await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
    await expect(page.locator(".ph-burst")).toHaveCount(0);
  });

  test("a stamp still below the fold lands on a spring and then bursts", async ({ page }) => {
    await realBrowser(page);
    await page.setViewportSize({ width: 1280, height: 360 });
    await page.goto("/publications", { waitUntil: "load" });
    const stamp = page.locator(".stamp-granted").first();
    // below the fold at load, so the reveal is still waiting when the chunk arrives and the chunk owns the landing
    await page.waitForFunction(() => document.querySelector(".stamp-granted.ph-own"));
    await expect(page.locator(".ph-burst")).toHaveCount(0);
    await stamp.evaluate((e) => e.closest(".cert")?.scrollIntoView({ block: "center" }));
    await page.waitForSelector(".stamp-granted .ph-burst");
    // the landing is a scale spring with a CSS linear() easing, and the CSS landing animation is off
    const landing = await stamp.evaluate((e) => ({
      cssAnimation: getComputedStyle(e).animationName,
      springs: e
        .getAnimations()
        .filter((a) => (a.effect as KeyframeEffect).getKeyframes().some((k) => "scale" in k))
        .map((a) => (a.effect as KeyframeEffect).getTiming().easing?.startsWith("linear(")),
    }));
    expect(landing.cssAnimation).toBe("none");
    expect(landing.springs).toContain(true);
    await page.waitForSelector(".stamp-granted .ph-burst", { state: "detached", timeout: 4000 });
    await expect(stamp).toHaveCSS("opacity", "1");
    expect(await stamp.evaluate((e) => e.getAnimations().length)).toBe(0);
  });

  test("the burst adds no layout shift and no horizontal scroll", async ({ page }) => {
    await realBrowser(page);
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as {
          hadRecentInput: boolean;
          value: number;
        }[])
          if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForSelector(".ph-burst");
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    await page.waitForSelector(".ph-burst", { state: "detached", timeout: 4000 });
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    expect(wide).toBe(false);
    expect(cls).toBeLessThan(0.01);
  });
});

test.describe("spring tilt", () => {
  test("follows the pointer, overshoots on leaving and returns to rest with no inline style left", async ({
    page,
  }) => {
    await realBrowser(page);
    const w = watch(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForSelector(".cert.ph-tilt");
    const card = page.locator(".cert").first();
    await card.scrollIntoViewIfNeeded();
    const box = (await card.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await expect(card).not.toHaveAttribute("style", /transform/);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width * 0.92, box.y + box.height * 0.12, { steps: 6 });
    await page.waitForTimeout(350);
    const held = await card.evaluate((e) => {
      const h = e as HTMLElement;
      const m = h.style.transform.match(
        /translate3d\(([-\d.]+)px, ([-\d.]+)px.*rotateX\(([-\d.]+)deg\) rotateY\(([-\d.]+)deg\)/,
      );
      return { will: h.style.willChange, nums: m ? m.slice(1).map(Number) : [] };
    });
    expect(held.will).toBe("transform");
    const [tx, ty, rx, ry] = held.nums;
    expect(Math.abs(tx)).toBeLessThanOrEqual(6);
    expect(Math.abs(ty)).toBeLessThanOrEqual(6);
    expect(Math.abs(rx)).toBeLessThanOrEqual(4.01);
    expect(Math.abs(ry)).toBeLessThanOrEqual(4.01);
    expect(ry).toBeGreaterThan(2); // pointer at the right edge: tipped toward it
    // leave: sign of rotateY flips at least once (overshoot) before it settles
    await page.mouse.move(3, 3, { steps: 2 });
    const seen: number[] = [];
    for (let i = 0; i < 40; i++) {
      seen.push(
        await card.evaluate((e) =>
          Number((e as HTMLElement).style.transform.match(/rotateY\(([-\d.]+)deg/)?.[1] ?? 0),
        ),
      );
      await page.waitForTimeout(25);
    }
    expect(Math.min(...seen)).toBeLessThan(-0.02);
    await page.waitForTimeout(800);
    // rest: the element is back in CSS's hands
    expect(await card.evaluate((e) => (e as HTMLElement).style.transform)).toBe("");
    expect(await card.evaluate((e) => (e as HTMLElement).style.willChange)).toBe("");
    expect(await card.evaluate((e) => getComputedStyle(e).transform)).toBe("none");
    expect(w.errors).toEqual([]);
  });

  test("a publication row tilts by at most 2 degrees and rests", async ({ page }) => {
    await realBrowser(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForSelector(".pub-card.ph-tilt");
    const row = page.locator(".pub-card").first();
    await row.scrollIntoViewIfNeeded();
    const box = (await row.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await page.mouse.move(box.x + 4, box.y + 4);
    await page.mouse.move(box.x + box.width - 4, box.y + box.height - 4, { steps: 5 });
    await page.waitForTimeout(350);
    const deg = await row.evaluate((e) =>
      Number((e as HTMLElement).style.transform.match(/rotateY\(([-\d.]+)deg/)?.[1]),
    );
    expect(Math.abs(deg)).toBeGreaterThan(0.5);
    expect(Math.abs(deg)).toBeLessThanOrEqual(2);
    await page.mouse.move(2, 2, { steps: 2 });
    await page.waitForTimeout(1200);
    expect(await row.evaluate((e) => (e as HTMLElement).style.transform)).toBe("");
  });

  test("keyboard focus gets a settle that ends at rest", async ({ page }) => {
    await realBrowser(page);
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForSelector(".pub-card.ph-tilt");
    await page.keyboard.press("Tab");
    for (let i = 0; i < 40; i++) {
      if (await page.evaluate(() => !!document.activeElement?.closest(".pub-card"))) break;
      await page.keyboard.press("Tab");
    }
    const row = page
      .locator(".pub-card")
      .filter({ has: page.locator(":focus") })
      .first();
    await expect(row).toHaveCount(1);
    // the settle starts at once: a transform is written within a few frames
    await expect
      .poll(() => row.evaluate((e) => (e as HTMLElement).style.transform), { timeout: 400 })
      .not.toBe("");
    await expect
      .poll(() => row.evaluate((e) => (e as HTMLElement).style.transform), { timeout: 3000 })
      .toBe("");
  });

  test("the plain CSS lift stands down on a card that springs", async ({ page }) => {
    await realBrowser(page);
    await page.goto("/publications", { waitUntil: "load" });
    await page.waitForSelector(".cert.ph-tilt");
    const t = await page
      .locator(".cert")
      .first()
      .evaluate((e) => {
        const s = getComputedStyle(e);
        return { transition: s.transitionProperty, duration: s.transitionDuration };
      });
    expect(t.duration).toBe("0s");
  });
});

test.describe("spring press", () => {
  test("a primary button presses to 0.96, releases with overshoot and rests with no animation left", async ({
    page,
  }) => {
    await realBrowser(page);
    const w = watch(page);
    await page.goto("/contact", { waitUntil: "load" });
    await page.waitForSelector(".btn-primary.ph-press");
    const btn = page.locator("#copy-email");
    const box = (await btn.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const scale = () => btn.evaluate((e) => Number.parseFloat(getComputedStyle(e).scale) || 1);
    await page.mouse.down();
    await page.waitForTimeout(250);
    expect(await scale()).toBeCloseTo(0.96, 2);
    await page.mouse.up();
    const seen: number[] = [];
    for (let i = 0; i < 30; i++) {
      seen.push(await scale());
      await page.waitForTimeout(20);
    }
    expect(Math.max(...seen)).toBeGreaterThan(1.005); // overshoot past rest
    await page.waitForTimeout(900);
    expect(await scale()).toBe(1);
    expect(await btn.evaluate((e) => e.getAnimations().length)).toBe(0);
    expect(w.errors).toEqual([]);
  });

  test("a quick tap releases from where the press had got to, not from a jump", async ({
    page,
  }) => {
    await realBrowser(page);
    await page.goto("/contact", { waitUntil: "load" });
    await page.waitForSelector(".btn-primary.ph-press");
    const btn = page.locator("#copy-email");
    const box = (await btn.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(25);
    await page.mouse.up();
    const first = await btn.evaluate((e) => Number.parseFloat(getComputedStyle(e).scale) || 1);
    expect(first).toBeLessThan(1);
    expect(first).toBeGreaterThan(0.95);
  });
});
