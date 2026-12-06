// Derived home-page facts (src/lib/facts.ts) stay equal to the data, and the two errors found in the
// December 2026 review (a "Research Associate" post that never existed, and a paper count that included
// hidden and unpublished papers) cannot come back.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import publications from "../src/data/publications.json";
import { credentialLine, paperCounts } from "../src/lib/facts";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("paper counts", () => {
  it("counts only listed, published papers as published", () => {
    const expected = publications.filter(
      (p) => p.status === "published" && p.listed !== false,
    ).length;
    expect(paperCounts.published).toBe(expected);
    expect(paperCounts.published).toBeLessThan(publications.length);
  });
  it("keeps accepted and under-review papers separate", () => {
    expect(paperCounts.accepted).toBe(publications.filter((p) => p.status === "accepted").length);
    expect(paperCounts.underReview).toBe(
      publications.filter((p) => p.status === "under-review").length,
    );
  });
  it("matches the verified figures: 8 published, 4 accepted, 1 under review", () => {
    expect(paperCounts).toMatchObject({ published: 8, accepted: 4, underReview: 1 });
  });
  it("splits published papers into journals and conferences", () => {
    expect(paperCounts.journals).toBeGreaterThan(0);
    expect(paperCounts.journals).toBeLessThanOrEqual(paperCounts.published);
  });
});

describe("credential line", () => {
  it("is derived from the data and never claims a Research Associate post", () => {
    expect(credentialLine).toContain("BITS Pilani");
    expect(credentialLine).toContain("Junior Research Fellow");
    expect(credentialLine).toContain("DRDO‑CARS");
    expect(credentialLine).not.toMatch(/Research Associate|DRDO CAS/);
    expect(read("src/pages/index.astro")).not.toMatch(/Research Associate|DRDO CAS/);
  });
});

describe("home page source", () => {
  const home = read("src/pages/index.astro");
  it("takes the published-papers stat from paperCounts, not from the collection length", () => {
    expect(home).toContain("paperCounts.published");
    expect(home).not.toMatch(/getCollection\("publications"\)/);
  });
});

describe("figures typed into page prose stay equal to the data", () => {
  const numbers = new Set<string>();
  const collect = (v: unknown) => {
    if (typeof v === "number") numbers.add(String(v));
    else if (Array.isArray(v)) for (const x of v) collect(x);
    else if (v && typeof v === "object") for (const x of Object.values(v)) collect(x);
  };
  collect(JSON.parse(read("src/data/results.json")));
  numbers.add("100"); // ideal simulation, stated in the note under the efficiency bars
  // Quoted in the supercapacitor state-of-charge note but not held in results.json. Not changed here: the
  // owner has to confirm it against the thesis (docs/OPEN_ITEMS.md), then add it to results.json.
  numbers.add("50");

  it("hess-protection.astro quotes only percentages that results.json holds", () => {
    const page = read("src/pages/research/hess-protection.astro");
    const quoted = [...page.matchAll(/(\d+(?:\.\d+)?)\s?%/g)].map((m) => m[1]);
    expect(quoted.length).toBeGreaterThan(0);
    const unknown = quoted.filter((n) => !numbers.has(n));
    expect(unknown, `percentages not in results.json: ${unknown.join(", ")}`).toEqual([]);
  });

  it("the written count of accepted papers matches the data", () => {
    const words = ["zero", "one", "two", "three", "four", "five", "six"];
    const word = words[paperCounts.accepted];
    for (const f of ["src/pages/teaching.astro", "src/pages/research/embedded-iot.astro"]) {
      const text = read(f);
      expect(/\bfour\b/i.test(text), f).toBe(word === "four");
    }
    expect(JSON.parse(read("src/data/experience.json")).toString()).toBeTruthy();
    expect(read("src/data/experience.json").includes("four accepted")).toBe(word === "four");
  });
});
