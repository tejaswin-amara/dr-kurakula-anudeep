// Cross-browser smoke suite. Every test here carries the @xbrowser tag, and the Firefox, WebKit and
// mobile-WebKit projects in playwright.config.ts run ONLY tests that match /@xbrowser/. The much larger
// suite in the other spec files is tuned on Chromium (pixel and sub-pixel measurements) and stays there.
// Keep this file compact: a few routes, one behaviour per test, no per-route duplicates of other specs.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const ROUTES = [
  "/",
  "/about",
  "/research",
  "/research/hess-protection",
  "/publications",
  "/teaching",
  "/cv",
  "/contact",
  "/accessibility",
] as const;
const AXE_ROUTES = ["/", "/research/hess-protection", "/publications", "/contact"] as const;
const WIDTHS = [320, 390, 768, 1280] as const;
const NAME = "Dr. Kurakula Anudeep";
// One deliberate origin, read from the Astro config so a host change edits one place.
const ORIGIN = /site:\s*"([^"]+)"/.exec(readFileSync("astro.config.mjs", "utf8"))?.[1] ?? "";
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Collects console errors, uncaught page errors, failed requests and HTTP errors for one page. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) =>
    problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText ?? ""}`),
  );
  page.on("response", (r) => {
    if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`);
  });
  return problems;
}

test.describe("smoke", { tag: "@xbrowser" }, () => {
  for (const route of ROUTES) {
    test(`${route} loads cleanly with metadata, nav and a first screen`, async ({ page }) => {
      const problems = watch(page);
      const res = await page.goto(route, { waitUntil: "load" });
      expect(res?.status()).toBe(200);
      await page.evaluate(() => document.fonts.ready); // networkidle is unreliable in WebKit under load
      expect(problems, problems.join("\n")).toEqual([]);

      const title = await page.title();
      expect(title, "title").toContain(NAME);
      expect(title.length).toBeLessThanOrEqual(60);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical, "canonical").toBe(new URL(route, ORIGIN).href);
      expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();

      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("main")).toBeVisible();
      // First screen: the h1 starts inside the initial viewport and the primary nav is reachable
      // (inline links, or a menu button on a narrow screen).
      const h1 = await page.locator("h1").boundingBox();
      const vh = page.viewportSize()?.height ?? 0;
      expect(h1 && h1.width > 0 && h1.height > 0 && h1.y < vh, "h1 in first screen").toBe(true);
      const nav = page.locator('nav[aria-label="Primary navigation"]');
      await expect(nav).toHaveCount(1);
      const reachable = await nav
        .locator("a, button")
        .evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).length);
      expect(reachable, "visible nav links or menu button").toBeGreaterThan(0);
    });
  }

  test("light and dark colour schemes both apply", async ({ page }) => {
    const luminance = async (scheme: "light" | "dark") => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/", { waitUntil: "load" });
      return page.evaluate(() => {
        const [r, g, b] = getComputedStyle(document.body)
          .color.match(/[\d.]+/g)
          ?.slice(0, 3)
          .map(Number) ?? [Number.NaN, Number.NaN, Number.NaN];
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      });
    };
    // The body paints no background of its own, so the text colour tells the schemes apart.
    expect(await luminance("light"), "light body text luminance").toBeLessThan(90);
    expect(await luminance("dark"), "dark body text luminance").toBeGreaterThan(160);
  });

  for (const scheme of ["light", "dark"] as const) {
    for (const route of AXE_ROUTES) {
      test(`axe WCAG 2.2 AA: ${route} (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(route, { waitUntil: "networkidle" });
        const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
      });
    }
  }

  test("keyboard: Tab starts at the skip link and every stop shows a focus indicator", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "load" });
    const stops: { tag: string; text: string; visible: boolean }[] = [];
    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press("Tab");
      stops.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const cs = getComputedStyle(el);
          const outline = cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0;
          const shadow = cs.boxShadow !== "none";
          const r = el.getBoundingClientRect();
          return {
            tag: el.tagName,
            text: (el.textContent ?? "").trim().slice(0, 40),
            visible: (outline || shadow) && r.width > 0 && r.height > 0,
          };
        }),
      );
    }
    expect(stops[0].text.toLowerCase(), "first Tab stop").toContain("skip");
    expect(new Set(stops.map((s) => s.text)).size, "distinct stops").toBeGreaterThan(4);
    for (const s of stops) expect(s.visible, `focus indicator on ${s.tag} "${s.text}"`).toBe(true);
    // The skip link works: activating it moves to the main content.
    await page.goto("/about", { waitUntil: "load" });
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
  });

  test("MathML equations render with real size and no raw TeX", async ({ page }) => {
    await page.goto("/research/hess-protection", { waitUntil: "load" });
    const maths = await page.evaluate(() =>
      [...document.querySelectorAll("math")].map((m) => {
        const r = m.getBoundingClientRect();
        const note = m.querySelector("annotation")?.getBoundingClientRect();
        return {
          ns: m.namespaceURI,
          w: r.width,
          h: r.height,
          // What a sighted reader sees: raw TeX would show backslash commands.
          // biome-ignore lint/performance/useDomNodeTextContent: textContent would include the hidden TeX annotation
          raw: /\\[a-zA-Z]+/.test((m as unknown as HTMLElement).innerText ?? ""),
          annotationShown: !!note && note.width > 0 && note.height > 0,
          native: typeof MathMLElement !== "undefined" && m instanceof MathMLElement,
        };
      }),
    );
    expect(maths.length, "math elements").toBeGreaterThan(0);
    for (const m of maths) {
      expect(m.ns).toBe("http://www.w3.org/1998/Math/MathML");
      expect(m.native, "parsed as MathMLElement").toBe(true);
      expect(m.w, "math width").toBeGreaterThan(5);
      expect(m.h, "math height").toBeGreaterThan(5);
      expect(m.raw, "raw TeX visible").toBe(false);
      expect(m.annotationShown, "TeX annotation rendered").toBe(false);
    }
  });

  for (const route of ["/", "/research/hess-protection", "/research/component-digital-twin"]) {
    test(`figures: ${route} charts and diagrams render with an accessible name`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: "load" });
      const figs = await page.evaluate(() => {
        const shown = [...document.querySelectorAll<SVGElement>("svg[role=img]")].filter(
          (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden",
        );
        return shown.map((e) => {
          const ids = (e.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean);
          const name =
            e.getAttribute("aria-label") ??
            ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
          const r = e.getBoundingClientRect();
          return { tag: e.tagName, w: r.width, h: r.height, name: name.trim() };
        });
      });
      expect(figs.length, "visible role=img figures").toBeGreaterThan(0);
      for (const f of figs) {
        expect(f.w, `${f.tag} width`).toBeGreaterThan(20);
        expect(f.h, `${f.tag} height`).toBeGreaterThan(20);
        expect(f.name.length, `${f.tag} accessible name`).toBeGreaterThan(10);
      }
    });
  }

  for (const width of WIDTHS) {
    test(`no page-level horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const route of ROUTES) {
        await page.goto(route, { waitUntil: "load" });
        const o = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          bw: document.body.scrollWidth,
        }));
        expect(o.sw, `${route} documentElement scrollWidth`).toBeLessThanOrEqual(o.cw + 1);
        expect(o.bw, `${route} body scrollWidth`).toBeLessThanOrEqual(o.cw + 1);
      }
    });
  }

  test("publications: ?type= and ?q= filter the list and the URL follows the controls", async ({
    page,
  }) => {
    await page.goto("/publications", { waitUntil: "load" });
    const total = await page.locator(".pub-card").count();
    expect(total).toBeGreaterThan(5);
    const shown = page.locator(".pub-card:not([hidden])");

    await page.goto("/publications?type=journal", { waitUntil: "load" });
    await expect(page.locator('.filter-btn[data-filter="journal"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const types = await shown.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.type));
    expect(types.length).toBeGreaterThan(0);
    expect(types.length).toBeLessThan(total);
    expect(new Set(types)).toEqual(new Set(["journal"]));
    await expect(page.locator("#pub-status")).toContainText(`${types.length} of ${total}`);

    await page.goto("/publications?q=twin", { waitUntil: "load" });
    await expect(page.locator("#pub-search")).toHaveValue("twin");
    const hits = await shown.evaluateAll((els) =>
      els.map((e) => (e as HTMLElement).dataset.search ?? ""),
    );
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.length).toBeLessThan(total);
    for (const h of hits) expect(h).toContain("twin");

    // Controls write back to the URL.
    await page.goto("/publications", { waitUntil: "load" });
    await page.locator('.filter-btn[data-filter="conference"]').click();
    await expect(page).toHaveURL(/[?&]type=conference/);
    await page.locator("#pub-search").fill("zzzz-no-such-paper");
    await expect(page).toHaveURL(/[?&]q=zzzz/);
    await expect(shown).toHaveCount(0);
    await expect(page.locator("#pub-empty")).toBeVisible();
    await page.locator('.filter-btn[data-filter="all"]').click();
    await page.locator("#pub-search").fill("");
    await expect(page).not.toHaveURL(/[?&](type|q)=/);
    await expect(shown).toHaveCount(total);

    // An unknown type falls back to All instead of an empty list.
    await page.goto("/publications?type=nonsense", { waitUntil: "load" });
    await expect(shown).toHaveCount(total);
  });

  test.describe("JavaScript disabled", () => {
    test.use({ javaScriptEnabled: false });

    test("content is visible and script-only controls are hidden", async ({ page }) => {
      for (const route of ROUTES) {
        const res = await page.goto(route, { waitUntil: "load" });
        expect(res?.status(), route).toBe(200);
        await expect(page.locator("h1"), route).toBeVisible();
        await expect(page.locator("main"), route).toBeVisible();
        // biome-ignore lint/performance/useDomNodeTextContent: rendered text, not DOM text
        const text = await page.locator("main").innerText();
        expect(text.trim().length, `${route} main text`).toBeGreaterThan(200);
      }
      await page.goto("/publications");
      await expect(page.locator(".filter-bar")).toBeHidden();
      await expect(page.locator(".copy-bibtex-btn").first()).toBeHidden();
      expect(await page.locator(".pub-card:not([hidden])").count()).toBeGreaterThan(5);
      await expect(page.locator('a[href^="https://doi.org/"]').first()).toBeVisible();
      await page.goto("/contact");
      await expect(page.locator("#copy-email")).toBeHidden();
      await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible();
      // Equations are static MathML, so they stay drawn without script.
      await page.goto("/research/hess-protection");
      expect(await page.locator("math").count()).toBeGreaterThan(0);
    });
  });
});
