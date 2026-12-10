import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Follow-up layout audit (page heads, header breathing room, phone and wide-screen wraps).
test.use({ reducedMotion: "reduce" });

// DESIGN.md section 1 names the pages whose head carries no schematic. The list must match the markup:
// a head has a `.head-fig` exactly when its page is not listed.
const textOnly = (() => {
  const design = readFileSync("DESIGN.md", "utf8");
  const line = design.match(/Text-only heads:\s*([^\n.]+)\./)?.[1] ?? "";
  return line
    .split(/,\s*|\s+and\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
})();

const heads: [string, string][] = [
  ["/research/hess-protection", "Research case studies"],
  ["/404", "404"],
  ["/publications", "Publications"],
  ["/teaching", "Teaching"],
  ["/accessibility", "Accessibility"],
  ["/about", "About"],
  ["/cv", "CV"],
  ["/contact", "Contact"],
];

test("DESIGN.md lists every interior page head without a schematic, and only those", async ({
  page,
}) => {
  expect(textOnly.length, "DESIGN.md needs a 'Text-only heads:' sentence").toBeGreaterThan(0);
  for (const [route, name] of heads) {
    await page.goto(route);
    const hasFig =
      (await page.locator(".page-head .head-fig, .contact-band .head-fig").count()) > 0;
    expect(
      textOnly.includes(name),
      `${name}: head-fig=${hasFig}, listed=${textOnly.includes(name)}`,
    ).toBe(!hasFig);
  }
});

for (const width of [768, 800, 960, 1024]) {
  test(`header keeps 24px between the wordmark and the nav at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const m = await page.evaluate(() => {
      const brand = document.querySelector(".brand") as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(brand);
      const links = [...document.querySelectorAll<HTMLElement>(".site-nav a")];
      const boxes = links.map((a) => a.getBoundingClientRect());
      const right = (s: string) =>
        (document.querySelector(s) as HTMLElement).getBoundingClientRect();
      return {
        gap: boxes[0].left - range.getBoundingClientRect().right,
        rows: new Set(boxes.map((b) => Math.round(b.top))).size,
        minH: Math.min(...boxes.map((b) => b.height)),
        minW: Math.min(...boxes.map((b) => b.width)),
        toggleRight: right(".theme-toggle").right,
        scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        innerH: (document.querySelector(".header-inner") as HTMLElement).getBoundingClientRect()
          .height,
      };
    });
    expect(m.gap, JSON.stringify(m)).toBeGreaterThanOrEqual(22);
    expect(m.rows).toBe(1);
    expect(m.minH).toBeGreaterThanOrEqual(44);
    expect(m.toggleRight).toBeLessThanOrEqual(width);
    expect(m.scroll).toBeLessThanOrEqual(0);
    expect(m.innerH).toBeLessThanOrEqual(64);
  });
}

test("contact buttons form one even column at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/contact");
  const boxes = await page
    .locator(".button-row .btn")
    .evaluateAll((els) =>
      els
        .map((e) => e.getBoundingClientRect())
        .map((r) => ({ l: r.left, w: r.width, h: r.height })),
    );
  expect(boxes).toHaveLength(3);
  expect(new Set(boxes.map((b) => Math.round(b.w))).size, JSON.stringify(boxes)).toBe(1);
  expect(new Set(boxes.map((b) => Math.round(b.l))).size).toBe(1);
  for (const b of boxes) expect(b.h).toBeGreaterThanOrEqual(44);
});

for (const width of [320, 375, 390, 1280]) {
  test(`case-study h1 keeps battery–supercapacitor on one line at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/research/hess-protection");
    const m = await page.locator("h1").evaluate((h1) => {
      const text = h1.textContent ?? "";
      const at = text.indexOf("battery–supercapacitor");
      const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
      const point = (offset: number) => {
        let o = offset;
        for (const n of nodes) {
          if (o <= n.length) return { n, o };
          o -= n.length;
        }
        return { n: nodes[nodes.length - 1], o: 0 };
      };
      const a = point(at);
      const b = point(at + "battery–supercapacitor".length);
      const r = document.createRange();
      r.setStart(a.n, a.o);
      r.setEnd(b.n, b.o);
      const tops = new Set([...r.getClientRects()].map((x) => Math.round(x.top)));
      const box = h1.getBoundingClientRect();
      return {
        tops: tops.size,
        right: Math.max(...[...r.getClientRects()].map((x) => x.right)),
        boxRight: box.right,
        vw: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        fs: Number.parseFloat(getComputedStyle(h1).fontSize),
      };
    });
    expect(m.tops, JSON.stringify(m)).toBe(1);
    expect(m.right, JSON.stringify(m)).toBeLessThanOrEqual(m.vw - 16);
    expect(m.scroll).toBeLessThanOrEqual(0);
    expect(m.fs).toBeGreaterThanOrEqual(22);
  });
}

for (const width of [1440, 1600, 1920, 2560]) {
  test(`home h1 is two lines and "Dr." never stands alone at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    const m = await page.locator(".hero h1").evaluate((h1) => {
      const text = h1.firstChild as Text;
      const top = (word: string) => {
        const i = (text.textContent ?? "").indexOf(word);
        const r = document.createRange();
        r.setStart(text, i);
        r.setEnd(text, i + word.length);
        return Math.round(r.getBoundingClientRect().top);
      };
      return { dr: top("Dr."), ku: top("Kurakula"), an: top("Anudeep") };
    });
    expect(m.dr, JSON.stringify(m)).toBe(m.ku);
    expect(m.an).toBeGreaterThan(m.ku);
  });
}
