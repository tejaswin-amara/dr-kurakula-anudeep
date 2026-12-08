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
  it("matches the author's figures: 5 journals (3 SCI, 2 UGC CARE), 9 conference papers (3 published, 6 accepted), 1 under review", () => {
    expect(paperCounts).toMatchObject({
      journals: 5,
      journalsSci: 3,
      journalsUgcCare: 2,
      conferencesPublished: 3,
      acceptedConferences: 6,
      conferences: 9,
      underReview: 1,
    });
    expect(paperCounts.journalsSci + paperCounts.journalsUgcCare).toBe(paperCounts.journals);
    expect(paperCounts.journalsSci).toBe(paperCounts.declaredSci);
    expect(paperCounts.journalsUgcCare).toBe(paperCounts.declaredUgcCare);
  });
  it("never has more accepted entries than the author's accepted count", () => {
    expect(paperCounts.accepted).toBeLessThanOrEqual(paperCounts.acceptedConferences);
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
  it("takes the paper stats from paperCounts, not from the collection length", () => {
    expect(home).toContain("paperTotalTile()");
    expect(read("src/lib/facts.ts")).toContain("c.journals + c.conferences + c.underReview");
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
    // The experience text may say how many papers were submitted (the author's own count), but it must not
    // state an accepted count that disagrees with the data.
    const experience = read("src/data/experience.json");
    const stated = [
      ...experience.matchAll(/\b(zero|one|two|three|four|five|six|\d+) accepted\b/gi),
    ].map((m) => m[1].toLowerCase());
    for (const n of stated)
      expect([word, String(paperCounts.accepted)], `experience says "${n} accepted"`).toContain(n);
  });
});
