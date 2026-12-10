// Derived home-page facts (src/lib/facts.ts) stay equal to the data, and the two errors found in the
// December 2026 review (a "Research Associate" post that never existed, and a paper count that included
// hidden and unpublished papers) cannot come back.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import publications from "../src/data/publications.json";
import {
  credentialLine,
  paperCounts,
  paperTotalTile,
  publicationsReconciliation,
} from "../src/lib/facts";
import fixture from "./fixtures/withheld-title-hashes.json";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("paper counts", () => {
  it("counts only listed, published papers as published", () => {
    const published = publications.filter((p) => p.status === "published").length;
    expect(paperCounts.journalsPublished + paperCounts.conferencesPublished).toBe(published);
  });
  it("matches the author's figures: 5 journals (3 SCI, 2 UGC CARE), 9 conference papers (3 published, 6 accepted), 1 under review, 2 patents", () => {
    expect(paperCounts).toMatchObject({
      journalsPublished: 5,
      journalsSci: 3,
      journalsUgcCare: 2,
      conferencesPublished: 3,
      conferencesAcceptedNotListed: 6,
      conferencesTotal: 9,
      underReview: 1,
      patents: 2,
      total: 15,
      listedOnPublicationsPage: 9,
    });
    expect(paperCounts.journalsSci + paperCounts.journalsUgcCare).toBe(
      paperCounts.journalsPublished,
    );
  });
  it("derives each total from its parts", () => {
    const c = paperCounts;
    expect(c.conferencesTotal).toBe(c.conferencesPublished + c.conferencesAcceptedNotListed);
    expect(c.total).toBe(c.journalsPublished + c.conferencesTotal + c.underReview);
    expect(c.listedOnPublicationsPage).toBe(
      c.journalsPublished + c.conferencesPublished + c.underReview,
    );
    expect(c.total - c.listedOnPublicationsPage).toBe(c.conferencesAcceptedNotListed);
  });
  it("holds only public papers: no entry is hidden or accepted-but-unnamed", () => {
    for (const p of publications as { listed?: boolean; status: string; title?: string }[]) {
      expect(p.listed, "no listed:false entry may sit in the public file").not.toBe(false);
      expect(p.title, "every public entry has a title").toBeTruthy();
    }
    expect(publications.filter((p) => p.status === "accepted")).toEqual([]);
  });
  it("the home tile and the publications page agree with the same source", () => {
    const tile = paperTotalTile();
    expect(tile.value).toBe(String(paperCounts.total));
    expect(publicationsReconciliation()).toContain(`total of ${paperCounts.total}`);
    expect(publicationsReconciliation()).toContain(`(${paperCounts.listedOnPublicationsPage})`);
  });
});

describe("consent-pending papers stay out of the public tree", () => {
  // Only SHA-256 hashes of normalised titles (lower case, letters and digits, single spaces) are stored.
  // Tradeoff: a hash of a long title cannot be reversed, but anyone who already guesses a title can
  // confirm it by hashing. That adds nothing for someone who has the git history, which still holds the
  // titles (docs/CONSENT_REMOVAL.md). Do not add a title to this list in clear text.
  const { withheld } = fixture;
  const tokenHashes = new Set<string>(fixture.withheldTokens);
  const skip = new Set([
    "node_modules",
    "dist",
    ".git",
    ".astro",
    ".claude",
    ".lighthouseci",
    "test-results",
    "playwright-report",
    "coverage",
  ]);
  const textExt =
    /\.(astro|ts|tsx|js|mjs|cjs|json|md|mdx|txt|yml|yaml|css|html|xml|bib|toml|svg)$/i;
  const walk = (dir: string, out: string[] = []) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(e.name)) continue;
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full, out);
      else if (textExt.test(e.name) && e.name !== "package-lock.json") out.push(full);
    }
    return out;
  };

  it("no tracked text file contains a withheld title (checked by hash of every word window)", () => {
    const hits: string[] = [];
    for (const file of walk(process.cwd())) {
      const words = readFileSync(file, "utf8")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
      for (const { words: n, sha256 } of withheld) {
        for (let i = 0; i + n <= words.length; i++) {
          const digest = createHash("sha256")
            .update(words.slice(i, i + n).join(" "))
            .digest("hex");
          if (digest === sha256) hits.push(file);
        }
      }
      // A reworded title is still caught by its distinctive single words.
      for (const w of new Set(words)) {
        if (w.length >= 7 && tokenHashes.has(createHash("sha256").update(w).digest("hex")))
          hits.push(`${file} (a withheld title word)`);
      }
    }
    expect(hits, "a withheld title is present in the working tree").toEqual([]);
  }, 60_000); // hashes every word window of every text file, so it is slow under load

  it("no page, data file or test states a count of student or group papers", () => {
    const files = [
      ...walk(join(process.cwd(), "src")),
      ...walk(join(process.cwd(), "tests")),
    ].filter((f) => !f.endsWith("facts.test.ts"));
    const pattern =
      /\b(?:zero|one|two|three|four|five|six|seven|\d+)\s+(?:conference\s+)?papers?\s+(?:by|from)\s+(?:students|the group)/i;
    for (const f of files) expect(readFileSync(f, "utf8"), f).not.toMatch(pattern);
    expect(files.length).toBeGreaterThan(20);
  });
});

describe("no two pages show contradictory totals", () => {
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  const num = (w: string) => (/^\d+$/.test(w) ? Number(w) : words.indexOf(w.toLowerCase()));
  const c = paperCounts;
  // Every number a page may put in front of "journal/conference/under review/in total" papers.
  const allowed: Record<string, number[]> = {
    journal: [c.journalsPublished],
    conference: [c.conferencesTotal, c.conferencesPublished, c.conferencesAcceptedNotListed],
    total: [c.total, c.listedOnPublicationsPage],
  };
  const sources = () => [
    ...walkSrc(join(process.cwd(), "src/pages")),
    ...walkSrc(join(process.cwd(), "src/data")).filter(
      (f) => !/(publications|paper-facts|results)\.json$/.test(f),
    ),
    join(process.cwd(), "src/components/ResearchMini.astro"),
  ];
  const walkSrc = (dir: string, out: string[] = []) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) walkSrc(full, out);
      else out.push(full);
    }
    return out;
  };

  it("any typed count of journal or conference papers equals a value from facts.ts", () => {
    const re =
      /\b(zero|one|two|three|four|five|six|seven|eight|nine|\d+)\s+(journal|conference)\s+papers?\b/gi;
    for (const f of sources()) {
      const text = readFileSync(f, "utf8");
      for (const m of text.matchAll(re)) {
        const kind = m[2].toLowerCase();
        expect(allowed[kind], `${f}: "${m[0]}"`).toContain(num(m[1]));
      }
    }
  });

  it("the submitted-in-2026 sentence matches the declared figure and is not an accepted count", () => {
    const text = read("src/data/experience.json");
    const m = text.match(/Submitted (\d+) [^.]*conference papers in 2026/);
    expect(m, "experience.json states the submitted count").not.toBeNull();
    expect(Number(m?.[1])).toBe(c.conferencePapersSubmitted2026);
    expect(text).not.toMatch(/\b(?:zero|one|two|three|four|five|six|\d+) accepted\b/i);
  });

  it("the hard-coded home figures in the sources are not re-typed outside facts.ts", () => {
    const home = read("src/pages/index.astro");
    expect(home).toContain("paperTotalTile()");
    expect(home).not.toMatch(/getCollection\("publications"\)/);
    expect(read("src/pages/publications.astro")).toContain("publicationsReconciliation()");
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
});
