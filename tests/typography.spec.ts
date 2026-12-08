import { expect, test } from "@playwright/test";

/*
 * Reading measure. The detector in docs/ANTI_SLOP_FINDINGS.md found prose 87 to 111 characters wide because
 * `--measure` was set in `ch`, the width of "0", which is wide in Geist: 64ch drew about 90 characters.
 * This counts real characters per line (box width divided by the average width of that paragraph's own text),
 * so it cannot be fooled by the unit again.
 */
const PAGES = [
  "/",
  "/about",
  "/cv",
  "/research",
  "/research/hess-protection",
  "/research/embedded-iot",
  "/research/component-digital-twin",
  "/teaching",
  "/accessibility",
];
const LIMIT = 82; // aim under 80; a little slack for font rounding

for (const width of [1280, 1920]) {
  test.describe(`reading measure at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const path of PAGES) {
      test(`${path} keeps running text under ${LIMIT} characters a line`, async ({ page }) => {
        await page.goto(path);
        await page.evaluate(() =>
          Promise.all([document.fonts.load('17px "Geist Variable"'), document.fonts.ready]),
        );
        const wide = await page.evaluate((limit) => {
          const canvas = document.createElement("canvas").getContext("2d");
          const out: string[] = [];
          let measured = 0;
          for (const el of document.querySelectorAll<HTMLElement>(
            "main p, main li, main figcaption",
          )) {
            const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
            if (text.length < 160 || !canvas) continue;
            // tiles, legends and list items that wrap a heading and a paragraph are not running text
            if (el.querySelector("p, h1, h2, h3, h4, ul, ol, div, figure, svg, table")) continue;
            const cs = getComputedStyle(el);
            if (cs.display.includes("flex") || cs.display.includes("grid")) continue;
            canvas.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            const avg = canvas.measureText(text).width / text.length;
            const inner =
              el.getBoundingClientRect().width -
              Number.parseFloat(cs.paddingLeft) -
              Number.parseFloat(cs.paddingRight);
            const perLine = inner / avg;
            measured++;
            if (perLine > limit)
              out.push(
                `${Math.round(perLine)} chars <${el.tagName.toLowerCase()} class="${el.className}" parent="${el.parentElement?.className}"> ${text.slice(0, 40)}`,
              );
          }
          return { out, measured };
        }, LIMIT);
        // guards against passing because every paragraph was filtered out
        expect(wide.measured, `${path}: paragraphs measured`).toBeGreaterThan(0);
        expect(wide.out).toEqual([]);
      });
    }
  });
}
