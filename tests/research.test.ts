// The numbers on the research pages come from src/data through src/lib/research.ts (REBUILD_PLAN 8.3, 11).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import facts from "../src/data/paper-facts.json";
import patents from "../src/data/patents.json";
import publications from "../src/data/publications.json";
import results from "../src/data/results.json";
import { caseStats, relatedPaperIds, threadResults } from "../src/lib/research";

const NB = " ";
const rf = results.regression.find((r) => r.model.startsWith("Random forest"));
const hil = results.efficiencyProgression.find((d) => d.platform.startsWith("HIL"));
const granted = patents.find((p) => p.status === "granted");
if (!rf || !hil || !granted) throw new Error("test data missing");

describe("case-study key results", () => {
  it("each case study leads with four results", () => {
    for (const k of ["hess", "twin", "iot"] as const) expect(caseStats[k]).toHaveLength(4);
  });
  it("HESS results read from results.json", () => {
    const [eff, share, charge, mae] = caseStats.hess;
    expect(eff.value).toBe(`${hil.value}%`);
    expect(share.value).toBe(`${results.batteryCurrentShare.fuzzyRl}%`);
    expect(share.detail).toContain(`${results.batteryCurrentShare.passive}%`);
    expect(charge.value).toBe(`${results.charging[0].after}${NB}s`);
    expect(mae.value).toBe(String(rf.mae));
  });
  it("Digital Twin results read from results.json and paper-facts.json", () => {
    const [mae, mse, sync, dma] = caseStats.twin;
    expect(mae.value).toBe(String(rf.mae));
    expect(mse.value).toBe(String(rf.mse));
    expect(sync.value).toBe(String(facts.twinSyncError.max));
    expect(sync.detail).toContain(`${facts.twinSyncError.min}`);
    expect(dma.value).toBe(`${facts.dma.maxC}${NB}°C`);
    expect(dma.detail).toContain(String(Math.abs(facts.dma.minC)));
  });
  it("embedded IoT results read from the data files", () => {
    const [boards, models, patent, students] = caseStats.iot;
    expect(boards.value).toBe(String(facts.boards.length));
    expect(models.value).toBe(String(results.regression.length));
    expect(patent.value).toBe(granted.grantNo);
    const held = publications.filter((p) => p.listed === false && p.status === "accepted");
    expect(students.value).toBe(String(held.length));
  });
  it("shows two headline results per thread on the index", () => {
    for (const k of ["hess", "twin", "iot"] as const) expect(threadResults[k]).toHaveLength(2);
  });
});

describe("related publications", () => {
  it("point at listed papers only", () => {
    const listed = new Set(publications.filter((p) => p.listed !== false).map((p) => p.id));
    for (const ids of Object.values(relatedPaperIds))
      for (const id of ids) expect(listed.has(id), id).toBe(true);
  });
});

describe("research pages", () => {
  const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
  it("use the v2 layout and none of the retired motion or chart code", () => {
    for (const f of [
      "src/pages/research/index.astro",
      "src/pages/research/hess-protection.astro",
      "src/pages/research/component-digital-twin.astro",
      "src/pages/research/embedded-iot.astro",
      "src/layouts/CaseStudy.astro",
    ]) {
      const src = read(f);
      expect(src, f).not.toContain("BaseLayout");
      expect(src, f).not.toMatch(
        /live-charts|EfficiencyBars|miniflow|gsap|lenis|WorkGraph\.astro/i,
      );
    }
    expect(read("src/layouts/CaseStudy.astro")).toContain("SiteLayout");
  });
  it("keeps numbers out of the case-study templates", () => {
    for (const f of ["component-digital-twin", "embedded-iot"]) {
      const src = read(`src/pages/research/${f}.astro`);
      expect(src, f).not.toMatch(/value: "0\.0088"|value: "4"|value: "8"/);
    }
  });
});
