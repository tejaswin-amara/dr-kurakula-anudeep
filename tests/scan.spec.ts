import { type Browser, expect, type Page, test } from "@playwright/test";

// The scan (ADR 0011): one sweep line across the home work map and each page head, a build-time readout,
// and a scope cursor on a fine pointer. Real motion needs navigator.webdriver hidden (AGENTS.md rule 7).

const HEADS = ["/research", "/publications", "/teaching", "/about", "/cv", "/accessibility"];
const realBrowser = (page: Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));

type Ctx = Parameters<Browser["newContext"]>[0];
async function open(browser: Browser, path: string, options: Ctx = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await ctx.newPage();
  await realBrowser(page);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    document.addEventListener("securitypolicyviolation", (e) => {
      console.error(`CSP ${e.violatedDirective} ${e.blockedURI}`);
    }),
  );
  await page.goto(path);
  return { ctx, page, errors };
}

const mapAnimations = (page: Page) =>
  page.evaluate(() =>
    (document.querySelector(".workmap")?.getAnimations({ subtree: true }) ?? []).map((a) => {
      const t = a.effect?.getComputedTiming();
      return { end: Number(t?.endTime ?? 0), infinite: t?.iterations === Number.POSITIVE_INFINITY };
    }),
  );

test("the home sweep is finite, plays once and ends in the static map", async ({ browser }) => {
  const { ctx, page, errors } = await open(browser, "/");
  const run = await mapAnimations(page);
  expect(run.length).toBeGreaterThan(20);
  expect(run.some((a) => a.infinite)).toBe(false);
  expect(Math.max(...run.map((a) => a.end))).toBeLessThanOrEqual(1700);
  // one line, transform only, not interactive, hidden from assistive technology
  const line = await page.evaluate(() => {
    const l = document.querySelector(".workmap .scan-line");
    const layer = l?.parentElement;
    return {
      found: !!l,
      events: layer ? getComputedStyle(layer).pointerEvents : "",
      hidden: layer?.getAttribute("aria-hidden"),
      props: l
        ?.getAnimations()
        .flatMap((a) =>
          (a.effect as KeyframeEffect)
            .getKeyframes()
            .flatMap((k) =>
              Object.keys(k).filter(
                (p) => !["offset", "easing", "composite", "computedOffset"].includes(p),
              ),
            ),
        ),
    };
  });
  expect(line.found).toBe(true);
  expect(line.events).toBe("none");
  expect(line.hidden).toBe("true");
  expect([...new Set(line.props)]).toEqual(["transform"]);
  await expect.poll(async () => (await mapAnimations(page)).length, { timeout: 3500 }).toBe(0);
  expect(await page.locator(".workmap .scan-line").count()).toBe(0);
  const finished = await page.evaluate(() => ({
    dots: [...document.querySelectorAll(".wm-svg:not([style*='none']) .wm-dot")].every(
      (e) => getComputedStyle(e).opacity === "1" && getComputedStyle(e).transform === "none",
    ),
    wires: [...document.querySelectorAll(".wm-edge")].every(
      (e) => getComputedStyle(e).strokeDasharray === "none",
    ),
    readout: getComputedStyle(document.querySelector(".wm-readout.wm-wide-only") as Element)
      .opacity,
  }));
  expect(finished).toEqual({ dots: true, wires: true, readout: "1" });
  // once: nothing starts again
  await page.waitForTimeout(500);
  expect((await mapAnimations(page)).length).toBe(0);
  expect(errors).toEqual([]);
  await ctx.close();
});

test("node and wire delays follow the node's own x", async ({ browser }) => {
  const { ctx, page } = await open(browser, "/");
  const m = await page.evaluate(() => {
    const svg = [...document.querySelectorAll<SVGSVGElement>("svg.wm-svg")].find(
      (s) => s.getClientRects().length > 0,
    ) as SVGSVGElement;
    const W = svg.viewBox.baseVal.width;
    const x = new Map<string, number>();
    for (const n of svg.querySelectorAll<SVGAElement>(".wm-node")) {
      const t = /translate\(([-\d.]+)/.exec(n.firstElementChild?.getAttribute("transform") ?? "");
      x.set(n.dataset.id ?? "", Number(t?.[1]));
    }
    const nodes = svg
      .getAnimations({ subtree: true })
      .filter((a) => (a.effect as KeyframeEffect).target?.classList.contains("wm-dot"))
      .map((a) => ({
        x:
          x.get(
            ((a.effect as KeyframeEffect).target as Element)
              .closest(".wm-node")
              ?.getAttribute("data-id") ?? "",
          ) ?? -1,
        delay: Number(a.effect?.getTiming().delay),
      }));
    const wires = svg
      .getAnimations({ subtree: true })
      .filter((a) => (a.effect as KeyframeEffect).target?.classList.contains("wm-edge"))
      .map((a) => {
        const el = (a.effect as KeyframeEffect).target as SVGElement;
        return {
          left: Math.min(x.get(el.dataset.a ?? "") ?? 0, x.get(el.dataset.b ?? "") ?? 0),
          delay: Number(a.effect?.getTiming().delay),
        };
      });
    return { W, nodes, wires };
  });
  expect(m.nodes.length).toBeGreaterThan(15);
  for (const n of [...m.nodes, ...m.wires.map((w) => ({ x: w.left, delay: w.delay }))])
    expect(Math.abs(n.delay - (n.x / m.W) * 1200)).toBeLessThan(1);
  const sorted = [...m.nodes].sort((a, b) => a.x - b.x);
  for (let i = 1; i < sorted.length; i++)
    expect(sorted[i].delay).toBeGreaterThanOrEqual(sorted[i - 1].delay);
  await ctx.close();
});

test("the readout is in the static HTML and equals the graph's counts", async ({ browser }) => {
  for (const [width, cls] of [
    [1440, "wm-wide-only"],
    [390, "wm-narrow-only"],
  ] as const) {
    const ctx = await browser.newContext({
      viewport: { width, height: 844 },
      javaScriptEnabled: false,
    });
    const page = await ctx.newPage();
    await page.goto("/");
    const r = page.locator(`.workmap .wm-readout.${cls}`);
    await expect(r).toBeVisible();
    const text = (await r.textContent()) ?? "";
    const counts = await page.evaluate((c) => {
      const svg = document.querySelector(
        `svg.wm-svg.${c === "wm-wide-only" ? "wm-wide" : "wm-narrow"}`,
      ) as SVGSVGElement;
      return {
        nodes: svg.querySelectorAll(".wm-node").length,
        links: svg.querySelectorAll(".wm-edge").length,
      };
    }, cls);
    expect(text.replace(/\s+/g, " ").trim()).toBe(
      `Scan complete, ${counts.nodes} nodes, ${counts.links} links`,
    );
    // decorative repeat of the svg's own label, so hidden from assistive technology
    expect(await r.getAttribute("aria-hidden")).toBe("true");
    // no script: the finished graph, nothing hidden
    expect(await page.locator(".workmap .scan-line, .workmap .wm-scope").count()).toBe(0);
    expect(
      await page.$eval(
        ".workmap .wm-svg:not(.wm-narrow), .workmap .wm-narrow",
        (e) => getComputedStyle(e).opacity,
      ),
    ).toBe("1");
    await ctx.close();
  }
});

test("reduced motion, forced colours and print show the finished page with no scan", async ({
  browser,
}) => {
  const calm = await open(browser, "/", { reducedMotion: "reduce" });
  expect(await mapAnimations(calm.page)).toEqual([]);
  expect(await calm.page.locator(".scan-line, .wm-scope").count()).toBe(0);
  await calm.page.goto("/teaching");
  expect(await calm.page.locator(".scan-line").count()).toBe(0);
  await calm.ctx.close();

  const forced = await open(browser, "/", { forcedColors: "active" });
  expect(await forced.page.locator(".scan-line, .wm-scope").count()).toBe(0);
  await forced.ctx.close();

  const printed = await open(browser, "/teaching");
  await printed.page.emulateMedia({ media: "print" });
  const shown = await printed.page.evaluate(() =>
    [...document.querySelectorAll(".scan-line")].map((e) => getComputedStyle(e).display),
  );
  expect(shown.every((d) => d === "none")).toBe(true);
  await printed.ctx.close();
});

test("the scope cursor needs a fine pointer, follows it, lights neighbours and leaves", async ({
  browser,
}) => {
  const { ctx, page, errors } = await open(browser, "/");
  await expect(page.locator(".workmap .wm-scope")).toHaveCount(1);
  expect(await page.locator(".workmap .wm-scope").getAttribute("aria-hidden")).toBe("true");
  const spot = await page.evaluate(() => {
    const svg = [...document.querySelectorAll<SVGSVGElement>("svg.wm-svg")].find(
      (s) => s.getClientRects().length > 0,
    ) as SVGSVGElement;
    const n = svg.querySelector(".k-thread .wm-dot") as Element;
    const r = n.getBoundingClientRect();
    return { x: r.left + r.width / 2 + 26, y: r.top + r.height / 2 + 26 };
  });
  await page.mouse.move(spot.x, spot.y, { steps: 4 });
  await expect(page.locator(".wm-scope")).toHaveAttribute("data-on", "");
  await expect(page.locator("svg.wm-svg[data-focus]")).toHaveCount(1);
  expect(await page.locator("svg.wm-svg[data-focus] .wm-node.on").count()).toBeGreaterThan(1);
  // two hairlines, positioned by transform, tracking the pointer
  const tracked = await page.evaluate(() => {
    const v = document.querySelector(".wm-scope .v") as HTMLElement;
    const box = (document.querySelector(".wm-scope") as HTMLElement).getBoundingClientRect();
    return { x: new DOMMatrix(getComputedStyle(v).transform).m41 + box.left };
  });
  expect(Math.abs(tracked.x - spot.x)).toBeLessThan(2);
  await page.mouse.move(5, 5);
  await expect(page.locator(".wm-scope")).not.toHaveAttribute("data-on", "");
  await expect.poll(() => page.$eval(".wm-scope", (e) => getComputedStyle(e).opacity)).toBe("0");
  await expect(page.locator("svg.wm-svg[data-focus]")).toHaveCount(0);
  expect(errors).toEqual([]);
  await ctx.close();

  const touch = await open(browser, "/", {
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  expect(await touch.page.locator(".wm-scope").count()).toBe(0);
  await touch.ctx.close();
});

test("the page head sweep plays once on every interior page", async ({ browser }) => {
  for (const path of HEADS) {
    const { ctx, page, errors } = await open(browser, path);
    const during = await page.evaluate(() => {
      const l = document.querySelector(".page-head .scan-line");
      const a = l?.getAnimations()[0]?.effect?.getComputedTiming();
      return {
        found: !!l,
        hidden: l?.getAttribute("aria-hidden"),
        events: l ? getComputedStyle(l).pointerEvents : "",
        end: Number(a?.endTime),
        finite: a?.iterations === 1,
      };
    });
    expect(during, path).toMatchObject({
      found: true,
      hidden: "true",
      events: "none",
      finite: true,
    });
    expect(during.end).toBeLessThanOrEqual(1200);
    await expect(page.locator(".page-head .scan-line")).toHaveCount(0, { timeout: 3000 });
    await page.waitForTimeout(600);
    expect(await page.locator(".page-head .scan-line").count(), path).toBe(0);
    expect(errors, path).toEqual([]);
    await ctx.close();
  }
});

test("the scan adds no layout shift", async ({ browser }) => {
  for (const path of ["/", "/teaching"]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await realBrowser(page);
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as {
          value: number;
          hadRecentInput: boolean;
        }[])
          if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(path);
    await page.waitForTimeout(2200);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    expect(cls, path).toBeLessThan(0.01);
    await ctx.close();
  }
});
