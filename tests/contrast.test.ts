// WCAG 2.2 contrast for the v2 colour tokens (src/styles/tokens.css), light and dark.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8");

type Oklch = [number, number, number];
function block(selector: RegExp): Record<string, Oklch> {
  const m = selector.exec(css);
  if (!m) throw new Error(`tokens.css: block ${selector} not found`);
  const vars: Record<string, Oklch> = {};
  for (const v of m[1].matchAll(/--([\w-]+):\s*oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/g))
    vars[v[1]] = [Number(v[2]), Number(v[3]), Number(v[4])];
  return vars;
}

// OKLCH to relative luminance (Björn Ottosson's OKLab matrices, sRGB gamut-clipped).
function luminance([L, C, h]: Oklch): number {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
const ratio = (fg: Oklch, bg: Oklch) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

const themes = {
  light: block(/:root\s*\{([^}]*)\}/),
  dark: block(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/),
};

describe("v2 colour tokens", () => {
  it("keeps the system dark block identical to the chosen dark block", () => {
    expect(block(/:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/)).toEqual(themes.dark);
  });

  for (const [name, t] of Object.entries(themes)) {
    it(`${name}: text meets 4.5:1 on paper and surface`, () => {
      for (const fg of ["ink", "muted", "signal", "battery", "danger"])
        for (const bg of ["paper", "surface"])
          expect(ratio(t[fg], t[bg]), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    });
    it(`${name}: button text, highlights and chart fills are readable`, () => {
      expect(ratio(t.paper, t.signal), "paper on signal (primary button)").toBeGreaterThanOrEqual(
        4.5,
      );
      expect(ratio(t.ink, t["signal-soft"]), "ink on signal-soft").toBeGreaterThanOrEqual(4.5);
      expect(ratio(t["battery-fill"], t.paper), "battery fill on paper").toBeGreaterThanOrEqual(3);
      expect(ratio(t.signal, t.paper), "focus ring on paper").toBeGreaterThanOrEqual(3);
    });
  }
});
