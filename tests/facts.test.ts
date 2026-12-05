// Derived home-page facts (src/lib/facts.ts) stay equal to the data files, and the two errors found in
// the December 2026 review (docs/REBUILD_PLAN.md section 4.1, findings 1 and 2) cannot come back.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import news from "../src/data/news.json";
import publications from "../src/data/publications.json";
import results from "../src/data/results.json";
import {
  credentialLine,
  formatNewsDate,
  keyResults,
  newsItems,
  paperCounts,
} from "../src/lib/facts";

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
    expect(paperCounts.underReview).toBe(1);
  });
});

describe("key results", () => {
  it("uses the HIL efficiency from results.json", () => {
    const hil = results.efficiencyProgression.find((d) => d.platform.startsWith("HIL"));
    expect(keyResults[0].value).toBe(`${hil?.value}%`);
  });
  it("names the granted patent number", () => {
    expect(keyResults[1].value).toBe("No.\u00a0582152");
  });
});

describe("credential line", () => {
  it("is derived from the data and never claims a Research Associate post", () => {
    expect(credentialLine).toContain("BITS Pilani");
    expect(credentialLine).toContain("Junior Research Fellow");
    expect(credentialLine).not.toMatch(/Research Associate/);
    expect(readFileSync(join(process.cwd(), "src/pages/index.astro"), "utf8")).not.toMatch(
      /Research Associate/,
    );
  });
});

describe("news", () => {
  it("is sorted newest first with unique ids", () => {
    expect(new Set(news.map((n) => n.id)).size).toBe(news.length);
    expect(newsItems[0].date).toBe("2026-11");
    expect(newsItems.at(-1)?.date).toBe("2024");
  });
  it("formats month and year-only dates", () => {
    expect(formatNewsDate("2026-07")).toBe("Jul 2026");
    expect(formatNewsDate("2024")).toBe("2024");
  });
});
