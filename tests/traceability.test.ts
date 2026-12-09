// Research traceability: every number a visitor can read in the research pages, figures and validation
// blocks is either held in src/data (results.json, paper-facts.json, patents.json) or sits in the
// reviewed allow-list below, with its source and its verification status. A number that is in neither
// fails the test, so unsupported figures cannot enter silently. The full table, with the section or table
// of the source for each claim, is docs/RESEARCH_TRACEABILITY.md.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

/** Files whose readable text is scanned. Diagram geometry (coordinates) is not text and is ignored. */
const FILES = [
  "src/pages/research/index.astro",
  "src/pages/research/hess-protection.astro",
  "src/pages/research/component-digital-twin.astro",
  "src/pages/research/embedded-iot.astro",
  "src/components/ValidationPicture.astro",
  "src/components/BenchmarkPicture.astro",
  "src/components/ResearchMini.astro",
  "src/components/ResearchCircuit.astro",
  "src/components/diagrams/HessLayers.astro",
  "src/components/diagrams/TwinPipeline.astro",
  "src/components/diagrams/SensorsToHealth.astro",
  "src/components/diagrams/HealthGauge.astro",
];

type Status = "verified" | "unverified";
interface Reviewed {
  value: string;
  /** Where it appears. */
  where: string;
  status: Status;
  /** Why it is allowed, and the document that supports it (or what is missing). */
  reason: string;
}

// Numbers typed into the pages that are not in the data files. "verified" entries are supported by a
// source document in the repository; "unverified" ones are in the pages as the thesis text was
// transcribed and have no source document in the repository: author decision (docs/OPEN_ITEMS.md).
const THESIS = "thesis text transcribed into the page; the thesis file is not in the repository";
const REVIEWED: Reviewed[] = [
  {
    value: "4",
    where: "embedded-iot stats, prose",
    status: "verified",
    reason:
      "Four embedded platforms (paper-facts.json boards: Raspberry Pi, STM32, Arduino, ESP32, also Profile_6.pdf p.2) and four 2026 student papers (author statement, docs/OPEN_ITEMS.md)",
  },
  {
    value: "8",
    where: "embedded-iot, component-digital-twin, ResearchMini",
    status: "verified",
    reason: "Eight models in results.json regression (count, checked below)",
  },
  {
    value: "10",
    where: "hess-protection Chapter 4 prose",
    status: "unverified",
    reason: `10 discrete load-current states of the Q-learning agent: ${THESIS}`,
  },
  {
    value: "21",
    where: "hess-protection Chapter 4 prose",
    status: "unverified",
    reason: `21 discrete current corrections of the Q-learning agent: ${THESIS}`,
  },
  {
    value: "0.1",
    where: "hess-protection Chapter 4 prose",
    status: "unverified",
    reason: `Learning rate alpha = 0.1: ${THESIS}`,
  },
  {
    value: "0.95",
    where: "hess-protection Chapter 4 prose",
    status: "unverified",
    reason: `Discount factor gamma = 0.95: ${THESIS}`,
  },
  {
    value: "1.85",
    where: "hess-protection validation row, Chapter 3",
    status: "unverified",
    reason: `Unregulated transient current of the battery, in A: ${THESIS}`,
  },
  {
    value: "2.462",
    where: "hess-protection validation row, Chapter 3",
    status: "unverified",
    reason: `Unregulated transient current of the supercapacitor, in A: ${THESIS}`,
  },
  {
    value: "2023",
    where: "hess-protection Chapter 5 and validation row",
    status: "unverified",
    reason: `MATLAB/Simulink release 2023b (the errata names MATLAB/Simulink without a release): ${THESIS}`,
  },
  {
    value: "1202",
    where: "hess-protection, HessLayers",
    status: "verified",
    reason: "dSPACE RTI 1202: docs/THESIS_ERRATA.md item 4 and paper-facts.json platforms.hil",
  },
  {
    value: "100000",
    where: "component-digital-twin Material section",
    status: "unverified",
    reason: `Interpolated dataset of 100,000 points: ${THESIS}`,
  },
  {
    value: "80000",
    where: "component-digital-twin Material section",
    status: "unverified",
    reason: `Training share 80,000 of 100,000 (the 80/20 split in results.json is held): ${THESIS}`,
  },
  {
    value: "20000",
    where: "component-digital-twin Material section",
    status: "unverified",
    reason: `Test share 20,000 of 100,000: ${THESIS}`,
  },
  {
    value: "70000",
    where: "component-digital-twin Material section",
    status: "unverified",
    reason: `XGBoost training share 70,000 (the 70/30 split in results.json is held): ${THESIS}`,
  },
  {
    value: "30000",
    where: "component-digital-twin Material section",
    status: "unverified",
    reason: `XGBoost test share 30,000: ${THESIS}`,
  },
  {
    value: "50",
    where: "component-digital-twin Material section",
    status: "unverified",
    reason: `Test strip length, 50 mm (strip 50 mm x 10 mm x 2 mm): ${THESIS}`,
  },
  {
    value: "2",
    where: "component-digital-twin Material section; Figure and chapter ordinals",
    status: "unverified",
    reason: `Test strip thickness, 2 mm; also the ordinal in Figure 2: ${THESIS}`,
  },
  {
    value: "7",
    where: "Equation labels 7.3, 7.4 and chapter names",
    status: "unverified",
    reason: `Equation numbers 7.3 and 7.4 and Chapter 7 are thesis numbering: ${THESIS}`,
  },
  {
    value: "7.3",
    where: "component-digital-twin Equation label",
    status: "unverified",
    reason: `Equation 7.3 (health index) is the thesis numbering: ${THESIS}`,
  },
  {
    value: "7.4",
    where: "component-digital-twin Equation label",
    status: "unverified",
    reason: `Equation 7.4 (synchronisation error) is the thesis numbering: ${THESIS}`,
  },
  {
    value: "4.11",
    where: "hess-protection Equation label",
    status: "unverified",
    reason: `Equation 4.11 is the thesis numbering: ${THESIS}`,
  },
  {
    value: "2026",
    where: "kicker and prose",
    status: "verified",
    reason: "Ph.D. year 2026 and KL University start July 2026: profile.json, experience.json",
  },
  {
    value: "2022",
    where: "embedded-iot DRDO-CARS heading",
    status: "verified",
    reason: "JRF January 2022 to July 2023: experience.json, Profile_6.pdf p.2",
  },
  {
    value: "2023",
    where: "embedded-iot DRDO-CARS heading",
    status: "verified",
    reason: "JRF January 2022 to July 2023: experience.json, Profile_6.pdf p.2",
  },
  {
    value: "2020",
    where: "embedded-iot prototypes",
    status: "verified",
    reason: "Irrigation monitoring, Global College January 2020 to March 2021: Profile_6.pdf p.3",
  },
  {
    value: "2021",
    where: "embedded-iot prototypes",
    status: "verified",
    reason:
      "ARIMA solar panels and medication reminder, KSRM March to July 2021: Profile_6.pdf p.2",
  },
  {
    value: "3",
    where: "chapter ranges (Chapters 3 to 7) and ordinals",
    status: "verified",
    reason: "Chapter numbers of the thesis table of contents, as cited in docs/THESIS_ERRATA.md",
  },
  {
    value: "5",
    where: "chapter ranges and ordinals",
    status: "verified",
    reason: "Chapter and Table 5.1 numbers: docs/THESIS_ERRATA.md",
  },
  {
    value: "6",
    where: "chapter ranges; supervisory limit",
    status: "verified",
    reason: "Chapter 6 number; the 6 A limit is paper-facts.json supervisoryLimitAmps",
  },
  {
    value: "1",
    where: "Figure 1 ordinals",
    status: "verified",
    reason: "Figure numbering on the pages, not a measurement",
  },
  {
    value: "100",
    where: "efficiency note, DMA upper bound",
    status: "verified",
    reason:
      "Ideal simulation 100% in results.json; DMA upper bound 100 C in paper-facts.json dma.maxC",
  },
];

function flatNumbers(v: unknown, out: Set<number>): void {
  if (typeof v === "number") {
    out.add(Math.abs(v));
  } else if (Array.isArray(v)) {
    for (const x of v) flatNumbers(x, out);
  } else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (!k.startsWith("_")) flatNumbers(x, out);
  }
}

function dataNumbers(): Set<number> {
  const out = new Set<number>();
  for (const f of ["results.json", "paper-facts.json", "validation-facts.json", "patents.json"])
    flatNumbers(JSON.parse(read(`src/data/${f}`)), out);
  return out;
}

/** Readable text of an .astro file: markup text, prose attributes and prose string literals. */
function readableText(src: string): string {
  const parts: string[] = [];
  const fm = src.match(/^---\n([\s\S]*?)\n---/);
  const code = (fm ? fm[1] : "").replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const markup = fm ? src.slice(fm[0].length) : src;
  // Prose literals in the frontmatter: quoted strings with a word of three letters or more.
  for (const m of code.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
    const text = m[2].replace(/\$\{[^}]*\}/g, " ");
    if (/^[./@]/.test(text) || /\.(json|astro|css|ts)$/.test(text)) continue;
    if (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(text)) continue; // identifiers such as publication ids
    // Prose has a word of three letters or more; a bare pair such as "1.85 / 2.462" is also a claim.
    if (/[A-Za-z]{3,}/.test(text) || /^\s*\d[\d.]*\s*\/\s*\d[\d.]*\s*$/.test(text))
      parts.push(text);
  }
  const noStyle = markup
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<script[\s\S]*?<\/script>/g, " ");
  // Prose attributes of components and SVG text (alt, source, label, title, lead, howto, description).
  for (const m of noStyle.matchAll(
    /\b(?:alt|source|label|title|lead|howto|description|detail|pageTitle|kicker)=(?:"([^"]*)"|\{`([^`]*)`\})/g,
  ))
    parts.push((m[1] ?? m[2] ?? "").replace(/\$\{[^}]*\}/g, " "));
  // Text nodes: strip tags and { } expressions.
  let text = noStyle.replace(/<[^>]*>/g, "\n");
  for (let i = 0; i < 8; i++) text = text.replace(/\{[^{}]*\}/g, " ");
  parts.push(text);
  return parts.join("\n");
}

/** Numbers that name a chapter, figure, table, section or equation are references, not claims. */
function claimedNumbers(text: string): string[] {
  const cleaned = text
    .replace(/&nbsp;| /g, " ")
    .replace(
      /\b(?:Chapters?|Figures?|Tables?|Sections?|Equations?)\s+\d+(?:\.\d+)?(?:\s*(?:to|and|–|-)\s*\d+(?:\.\d+)?)?/gi,
      " ",
    )
    .replace(/&[a-z]+;/g, " ");
  const found: string[] = [];
  for (const m of cleaned.matchAll(/(?<![\w.#])\d[\d,]*(?:\.\d+)?/g))
    found.push(m[0].replace(/,/g, ""));
  return found;
}

describe("research numbers are traceable", () => {
  const data = dataNumbers();
  const reviewed = new Set(REVIEWED.map((r) => r.value));

  it("every reviewed entry has a reason and a status", () => {
    for (const r of REVIEWED) {
      expect(r.reason.length, `reason for ${r.value}`).toBeGreaterThan(15);
      expect(["verified", "unverified"]).toContain(r.status);
    }
  });

  it("holds the numbers in the data files and the reviewed list, nothing else", () => {
    const unsupported: string[] = [];
    for (const f of FILES) {
      for (const n of new Set(claimedNumbers(readableText(read(f))))) {
        if (data.has(Math.abs(Number(n))) || reviewed.has(n)) continue;
        unsupported.push(`${f}: ${n}`);
      }
    }
    expect(
      unsupported,
      "numbers not in results.json, paper-facts.json, validation-facts.json, patents.json or REVIEWED in tests/traceability.test.ts",
    ).toEqual([]);
  });

  it("the unverified entries do not shrink silently: each is still used on a page", () => {
    const used = new Set<string>();
    for (const f of FILES) for (const n of claimedNumbers(readableText(read(f)))) used.add(n);
    const stale = REVIEWED.filter(
      (r) =>
        r.status === "unverified" &&
        !used.has(r.value) &&
        !["7", "7.3", "7.4", "4.11"].includes(r.value),
    ).map((r) => r.value);
    expect(stale, "reviewed numbers no longer on any page: delete the entry").toEqual([]);
  });

  it("charging and DMA facts live in the data files", () => {
    const facts = JSON.parse(read("src/data/validation-facts.json"));
    expect(facts.charging.supercapUndercharged).toBe(50);
    expect(facts.charging.supercapFinalSoc).toEqual({ min: 99, max: 100 });
    expect(JSON.parse(read("src/data/paper-facts.json")).dma).toEqual({ minC: -140, maxC: 100 });
  });

  it("the benchmark holds eight models and the hess page reads the SOC note from data", () => {
    const results = JSON.parse(read("src/data/results.json"));
    expect(results.regression).toHaveLength(8);
    const page = read("src/pages/research/hess-protection.astro");
    expect(page).not.toMatch(/50% undercharge|99 to 100% state/);
  });
});
