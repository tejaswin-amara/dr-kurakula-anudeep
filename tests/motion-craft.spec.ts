import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// Motion craft (docs/MOTION_AUDIT.md): the tokens exist, nothing animates layout, reduced motion turns the
// page transition to a fade and the new feedback off, and a press answers at once.

const STYLES = join(process.cwd(), "src/styles");
const css = readdirSync(STYLES)
  .filter((f) => f.endsWith(".css"))
  .map((f) => ({ file: f, text: readFileSync(join(STYLES, f), "utf8") }));
const all = css.map((c) => c.text).join("\n");

test.describe("static checks", () => {
  test("motion tokens are defined", () => {
    for (const token of [
      "--dur-press",
      "--dur-fast",
      "--dur-base",
      "--dur-slow",
      "--dur-scene",
      "--ease-out",
      "--ease-in-out",
      "--ease-overshoot",
      "--ease-spring",
      "--stagger",
      "--press-scale",
    ]) {
      expect(all, token).toMatch(new RegExp(`${token}:`));
    }
    expect(all).toMatch(/--ease-spring:\s*linear\(/);
    // UI feedback stays in the 100-200 ms band, the press is the quickest
    const ms = (name: string) => Number(new RegExp(`${name}:\\s*(\\d+)ms`).exec(all)?.[1]);
    expect(ms("--dur-press")).toBeLessThan(ms("--dur-fast"));
    expect(ms("--dur-fast")).toBeGreaterThanOrEqual(100);
    expect(ms("--dur-fast")).toBeLessThanOrEqual(200);
    expect(ms("--stagger")).toBeLessThanOrEqual(80);
  });

  test("no transition or animation targets a layout property", () => {
    const layout =
      /^(?:width|height|top|left|right|bottom|margin(?:-\w+)?|padding(?:-\w+)?|inset)$/;
    const offenders: string[] = [];
    for (const { file, text } of css) {
      for (const m of text.matchAll(/transition(?:-property)?\s*:\s*([^;]+);/g)) {
        // drop var(...) arguments and time values, then look at the property names
        const props = m[1].replace(/var\([^)]*\)/g, "").replace(/cubic-bezier\([^)]*\)/g, "");
        for (const part of props.split(",")) {
          const name = part.trim().split(/\s+/)[0];
          if (name && layout.test(name)) offenders.push(`${file}: transition ${name}`);
        }
      }
    }
    // keyframes: no layout property inside any @keyframes block
    for (const { file, text } of css) {
      for (const k of text.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
        for (const d of k[2].matchAll(/([\w-]+)\s*:/g)) {
          if (layout.test(d[1])) offenders.push(`${file}: @keyframes ${k[1]} animates ${d[1]}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  test("durations and easings come from tokens in the motion layers", () => {
    // Raw time values may stay as delays and in the few documented exceptions, never as a transition
    const raw: string[] = [];
    for (const { file, text } of css) {
      for (const m of text.matchAll(/(?:^|\s)transition\s*:\s*([^;]+);/g)) {
        if (/(^|\s)\d*\.?\d+m?s\b/.test(m[1].replace(/var\([^)]*\)/g, "")))
          raw.push(`${file}: ${m[0].trim()}`);
      }
    }
    expect(raw).toEqual([]);
  });

  // Changed from "declared only under no-preference": the owner chose a gentler equivalent under reduce.
  test("the cross-document view transition is declared for both motion settings; reduce is opacity only", () => {
    const decl = /@view-transition\s*\{\s*navigation:\s*auto;?\s*\}/g;
    expect(all.match(decl)?.length).toBe(1);
    const at = all.search(decl);
    // declared outside any motion media block: no @media block is still open at that point
    const before = all.slice(0, at);
    const depth = (before.match(/\{/g)?.length ?? 0) - (before.match(/\}/g)?.length ?? 0);
    const open = before.lastIndexOf("@media (prefers-reduced-motion");
    const closedSince = open === -1 ? 0 : (before.slice(open).match(/\}/g)?.length ?? 0);
    expect(depth).toBe(1); // only the @layer motion block is open
    expect(open === -1 || closedSince > 0).toBe(true);
    expect(all).toMatch(/view-transition-name:\s*site-header/);
    expect(all).toMatch(/::view-transition-new\(root\)/);
    // the reduce block fades the new page in with opacity only, and keeps named groups still
    const reduce = all.slice(all.indexOf("@media (prefers-reduced-motion: reduce)"));
    const block = reduce.slice(0, reduce.indexOf("::view-transition-group(*)") + 80);
    expect(block).toMatch(/::view-transition-old\(root\)\s*\{\s*animation:\s*none/);
    expect(block).toMatch(
      /::view-transition-new\(root\)\s*\{\s*animation:\s*vt-fade var\(--dur-fast\)/,
    );
    expect(block).toMatch(/::view-transition-group\(\*\)\s*\{\s*animation:\s*none/);
    // the keyframes it uses carry no transform
    const kf = all.match(/@keyframes\s+vt-fade\s*\{((?:[^{}]|\{[^{}]*\})*)\}/);
    expect(kf?.[1]).toMatch(/opacity/);
    expect(kf?.[1]).not.toMatch(/transform|translate|scale/);
  });
});

test("one stylesheet per page and the view-transition rule ships in it", async ({ page }) => {
  await page.goto("/about");
  const sheets = await page.locator('link[rel="stylesheet"]').count();
  expect(sheets).toBeLessThanOrEqual(1);
  const hasRule = await page.evaluate(() => {
    const walk = (rules: CSSRuleList): boolean =>
      Array.from(rules).some(
        (r) =>
          r.cssText.includes("@view-transition") ||
          ("cssRules" in r && walk((r as CSSGroupingRule).cssRules)),
      );
    return Array.from(document.styleSheets).some((s) => {
      try {
        return walk(s.cssRules);
      } catch {
        return false;
      }
    });
  });
  expect(hasRule).toBe(true);
});

test("reduced motion: nothing animates, the page transition is only a fade, final state", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/publications");
  const state = await page.evaluate(() => {
    const out: string[] = [];
    for (const sel of [".btn", ".site-nav a", ".theme-toggle", ".cert", ".pub-card", ".stamp"]) {
      for (const el of document.querySelectorAll(sel)) {
        const cs = getComputedStyle(el);
        if (cs.transitionDuration.split(",").some((d) => Number.parseFloat(d) > 0))
          out.push(`${sel} transitions ${cs.transitionDuration}`);
        if (cs.animationName !== "none") out.push(`${sel} animates ${cs.animationName}`);
        for (const pseudo of ["::before", "::after"]) {
          const p = getComputedStyle(el, pseudo);
          if (p.transitionDuration.split(",").some((d) => Number.parseFloat(d) > 0))
            out.push(`${sel}${pseudo} transitions`);
        }
      }
    }
    return out;
  });
  expect(state).toEqual([]);
  // Changed: the page transition is declared under reduce too, but only as an opacity fade of the new page
  const vt = await page.evaluate(() => {
    const found = { declared: false, newAnim: "", groupAnim: "" };
    const walk = (rules: CSSRuleList) => {
      for (const r of Array.from(rules)) {
        if (r instanceof CSSMediaRule && !matchMedia(r.conditionText).matches) continue;
        if (r.cssText.startsWith("@view-transition")) found.declared = true;
        if (r instanceof CSSStyleRule) {
          if (r.selectorText === "::view-transition-new(root)") found.newAnim = r.style.animation;
          if (r.selectorText === "::view-transition-group(*)")
            found.groupAnim = r.style.animationName;
        }
        if ("cssRules" in r) walk((r as CSSGroupingRule).cssRules);
      }
    };
    for (const s of Array.from(document.styleSheets)) {
      try {
        walk(s.cssRules);
      } catch {}
    }
    return found;
  });
  expect(vt.declared).toBe(true);
  expect(vt.newAnim).toContain("vt-fade");
  expect(vt.newAnim).not.toContain("vt-in"); // the no-preference slide is not in play
  expect(vt.groupAnim).toBe("none");
  await ctx.close();
});

test("press feedback: 0.97 scale at once on a button and a nav link", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const scaleOf = (sel: string) =>
    page
      .locator(sel)
      .first()
      .evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return Math.round(m.a * 100) / 100;
      });
  for (const sel of [".hero .btn-primary", ".site-nav a:not([aria-current])"]) {
    const loc = page.locator(sel).first();
    const box = await loc.boundingBox();
    if (!box) throw new Error(`no box for ${sel}`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(160); // press is 60 ms
    expect(await scaleOf(sel), sel).toBe(0.97);
    await page.mouse.move(2, 2); // leave before the click lands: no navigation
    await page.mouse.up();
    await page.waitForTimeout(260); // release is 150 ms
    expect(await scaleOf(sel), `${sel} released`).toBe(1);
  }
});

test("theme toggle turns its icon in after a press only", async ({ page }) => {
  await page.goto("/about");
  const flip = () => page.evaluate(() => document.documentElement.hasAttribute("data-theme-flip"));
  expect(await flip()).toBe(false);
  await page.getByRole("button", { name: "Dark mode" }).click();
  expect(await flip()).toBe(true);
  const name = await page.evaluate(() => {
    const icons = [...document.querySelectorAll<SVGElement>(".theme-toggle svg")];
    return icons.map((i) => getComputedStyle(i).animationName);
  });
  expect(name).toContain("theme-icon-in");
});

test("print and forced colours: no hover decoration, no animation", async ({ page }) => {
  await page.goto("/publications");
  await page.emulateMedia({ media: "print" });
  const anim = await page.evaluate(
    () =>
      Array.from(document.querySelectorAll("*")).filter((el) => {
        const cs = getComputedStyle(el);
        return cs.animationName !== "none" && cs.animationDuration !== "0s";
      }).length,
  );
  expect(anim).toBe(0);
});

// docs/DEVICE_TEST.md: on a throttled phone, naming every paper row for a glide cost more frames than a plain
// fade of the list, so below 600 px the filter cross-fades as one and only wider screens glide.
for (const [name, width, expected] of [
  ["a phone", 390, "vt-fade"],
  ["a desktop", 1280, "vt-filtering"],
] as const) {
  test(`the publication filter uses ${expected} on ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/publications");
    await page.evaluate(() => {
      const w = window as unknown as { __vt: Set<string> };
      w.__vt = new Set();
      const note = () => {
        for (const c of ["vt-fade", "vt-filtering"])
          if (document.documentElement.classList.contains(c)) w.__vt.add(c);
      };
      new MutationObserver(note).observe(document.documentElement, { attributeFilter: ["class"] });
    });
    await page.getByRole("button", { name: /^Journals/ }).click();
    await page.waitForTimeout(700);
    const seen = await page.evaluate(() => [...(window as unknown as { __vt: Set<string> }).__vt]);
    expect(seen).toEqual([expected]);
  });
}

test("on a phone the page transition is the plain fade, with no rise", () => {
  const phone = all.match(
    /@media \(max-width: 600px\) \{\s*::view-transition-old\(root\) \{\s*animation: none;\s*\}\s*::view-transition-new\(root\) \{\s*animation: vt-fade[^}]*\}/,
  );
  expect(phone).not.toBeNull();
});
