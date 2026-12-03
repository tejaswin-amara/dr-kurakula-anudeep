import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import results from "../src/data/results.json";
import { chargingChart, efficiencyChart, modeChart, regressionChart } from "../src/lib/charts";
import { nav } from "../src/lib/site";

const root = process.cwd();

describe("navigation", () => {
  it("links only to pages that exist", () => {
    for (const item of nav) {
      const rel = item.href === "/" ? "index" : item.href.slice(1);
      const candidates = [`src/pages/${rel}.astro`, `src/pages/${rel}/index.astro`];
      expect(
        candidates.some((c) => existsSync(join(root, c))),
        item.href,
      ).toBe(true);
    }
  });
});

describe("thesis-verified results data", () => {
  it("matches figures stated in the revised thesis", () => {
    const e = results.efficiencyProgression;
    expect(e.map((d) => d.value)).toEqual([77.69, 88.586, 100, 97.34]);
    expect(results.batteryCurrentShare).toEqual({ passive: 41.23, fuzzyRl: 31.09 });
    expect(results.modeEfficiency.map((d) => [d.baseline, d.proposed])).toEqual([
      [68, 84],
      [62, 94],
      [80, 95],
      [66, 97],
    ]);
    expect(results.charging).toEqual([
      { component: "Battery", before: 200, after: 70 },
      { component: "Supercapacitor", before: 10, after: 0.15 },
    ]);
    const rf = results.regression.find((r) => r.model.startsWith("Random forest"));
    expect(rf).toMatchObject({ mse: 0.0049, mae: 0.0258 });
    expect(results.regression).toHaveLength(8);
  });

  it("selects the model with the lowest error", () => {
    const best = [...results.regression].sort((a, b) => a.mae - b.mae)[0];
    expect(best.model).toContain("selected");
  });
});

describe("build-time charts", () => {
  it("render static SVG with no script or inline style (strict CSP)", () => {
    for (const narrow of [false, true]) {
      for (const svg of [
        efficiencyChart(narrow),
        modeChart(narrow),
        chargingChart(narrow),
        regressionChart(narrow),
      ]) {
        expect(svg).toContain("<svg");
        expect(svg).not.toContain("<script");
        expect(svg).not.toMatch(/<style|\sstyle=/);
      }
    }
  });
});

describe("figures have text alternatives", () => {
  it("every research page figure sets alt text and a data table", () => {
    for (const page of ["hess-protection", "component-digital-twin"]) {
      const src = readFileSync(join(root, "src/pages/research", `${page}.astro`), "utf8");
      const figures = src.match(/<Figure/g)?.length ?? 0;
      expect(src.match(/\balt=/g)?.length ?? 0).toBeGreaterThanOrEqual(figures);
      expect(src.match(/table=\{/g)?.length ?? 0).toBeGreaterThanOrEqual(figures);
    }
  });
});
