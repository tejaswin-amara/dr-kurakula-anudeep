import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildFilterQuery,
  filterPublications,
  formatDoiUrl,
  type PublicationItem,
  sortPublicationsDesc,
} from "../src/lib/bibtex";

const dataDir = join(process.cwd(), "src", "data");
const publications: PublicationItem[] = JSON.parse(
  readFileSync(join(dataDir, "publications.json"), "utf8"),
);
const profileRaw = readFileSync(join(dataDir, "profile.json"), "utf8");
const experienceRaw = readFileSync(join(dataDir, "experience.json"), "utf8");
const patentsRaw = readFileSync(join(dataDir, "patents.json"), "utf8");

describe("BibTeX and publication helpers", () => {
  it("filters by publication type, awards, and search query", () => {
    const journals = filterPublications(publications, "journal");
    expect(journals.every((p) => p.type === "journal")).toBe(true);
    expect(journals.length).toBeGreaterThanOrEqual(4);

    const awards = filterPublications(publications, "award");
    expect(awards.length).toBe(2);
    expect(awards.every((p) => Boolean(p.award))).toBe(true);

    const roc = filterPublications(publications, "all", "ROCASIN");
    expect(roc).toHaveLength(1);
    expect(roc[0].id).toBe("springer-icdsa-2026-rocasin");
  });

  it("sorts publications descending by year without mutating the input array", () => {
    const snapshot = publications.map((p) => p.id);
    const sorted = sortPublicationsDesc(publications);
    expect(publications.map((p) => p.id)).toEqual(snapshot);
    expect(sorted[0].year).toBeGreaterThanOrEqual(sorted[sorted.length - 1].year);
  });

  it("normalizes DOI URLs cleanly", () => {
    expect(formatDoiUrl("10.1002/est2.70436")).toBe("https://doi.org/10.1002/est2.70436");
    expect(formatDoiUrl("https://doi.org/10.1002/ente.70569")).toBe(
      "https://doi.org/10.1002/ente.70569",
    );
    expect(formatDoiUrl(undefined)).toBeNull();
  });
});

describe("Academic data integrity and PII-absence guardrails", () => {
  const combinedData = `${profileRaw}\n${experienceRaw}\n${patentsRaw}\n${JSON.stringify(publications)}`;

  it("states only thesis-verified Chapter 5 charging figures", () => {
    const page = readFileSync(
      join(process.cwd(), "src", "pages", "research", "hess-protection.astro"),
      "utf8",
    );
    // 200 s to 70 s is a 65% reduction; the thesis text's "35%" is an error (docs/THESIS_ERRATA.md).
    expect(page).not.toMatch(/-35%|by 35%|35% faster/);
    // Table 5.1: the proposed controller was simulated and validated on dSPACE hardware.
    const ch5 = page.slice(page.indexOf("Chapter 5."), page.indexOf("Chapter 6."));
    expect(ch5).toContain("dSPACE");
    expect(ch5).not.toContain("is a MATLAB/Simulink 2023b simulation");
  });

  it("includes all six verified publication DOIs and co-author attribution", () => {
    const dois = publications.map((p) => p.doi).filter(Boolean);
    expect(dois).toEqual(
      expect.arrayContaining([
        "10.1007/s13369-026-11127-y",
        "10.1002/est2.70436",
        "10.1002/ente.70569",
        "10.1007/978-3-032-10753-4_30",
        "10.1109/IC363308.2025.10956600",
        "10.1109/ICEFEET64463.2024.10866418",
      ]),
    );
    const ddpgPaper = publications.find((p) => p.id === "wiley-est-2026-ddpg");
    expect(ddpgPaper?.authors).toContain("Muzaffar Naveed");
    const review = publications.find((p) => p.status === "under-review");
    expect(review?.authors).toBeUndefined();
    expect(review?.bibtex).toBeUndefined();
  });

  it("contains verified official M.Tech. CGPA (8.24) and granted patent number (582152)", () => {
    expect(profileRaw).toContain("8.24 CGPA");
    expect(patentsRaw).toContain("582152");
    expect(patentsRaw).toContain("202211039703");
  });

  it("contains zero Indian PAN, IFSC, or 12-digit grouped national ID patterns", () => {
    expect(combinedData).not.toMatch(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/);
    expect(combinedData).not.toMatch(/\b[A-Z]{4}0[A-Z0-9]{6}\b/);
    expect(combinedData).not.toMatch(/\b[2-9][0-9]{3}[\s-][0-9]{4}[\s-][0-9]{4}\b/);
  });

  it("omits personal mobile numbers and residential house-number patterns", () => {
    expect(combinedData).not.toMatch(/\+91[\s-]?[6-9][0-9]{9}/);
    expect(combinedData).not.toMatch(/\b\d{1,3}-\d{1,4}\/\d{1,4}\b/);
  });
});

describe("status filter and URL state", () => {
  it("narrows the type filter by publication status", () => {
    const review = filterPublications(publications, "all", "", "under-review");
    expect(review.every((p) => p.status === "under-review")).toBe(true);
    expect(review).toHaveLength(1);
    expect(filterPublications(publications, "all", "", "all")).toHaveLength(publications.length);
  });
  it("keeps the status in the query string only when it is not the default", () => {
    expect(buildFilterQuery("all", "")).toBe("");
    expect(buildFilterQuery("journal", "twin", "published")).toBe(
      "type=journal&q=twin&status=published",
    );
    expect(buildFilterQuery("all", "", "all")).toBe("");
  });
});
