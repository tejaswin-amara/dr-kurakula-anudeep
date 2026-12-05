// The assistant's grounding corpus (scripts/build-facts.mjs): built from src/data only, every number
// traceable to a data file, no hidden paper, no PII, unique ids, and every id other code relies on.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildFacts, CARD_KINDS, extractNumbers, readData } from "../scripts/build-facts.mjs";
import { corpus } from "../server/assistant/corpus";
import publications from "../src/data/publications.json";
import { keyResults, paperCounts } from "../src/lib/facts";

const data = readData();
const facts = buildFacts(data);
const byId = new Map(facts.map((f) => [f.id, f]));
const dataText = Object.values(data)
  .map((d) => JSON.stringify(d))
  .join("\n")
  // Thousands separators and typographic spaces never decide whether a number is "in the data".
  .replace(/(\d),(?=\d{3}\b)/g, "$1");

describe("corpus", () => {
  it("is the same list the server uses", () => {
    expect(corpus.map((f) => f.id)).toEqual(facts.map((f) => f.id));
  });
  it("has unique ids and non-empty text and url", () => {
    expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length);
    for (const f of facts) {
      expect(f.text.length, f.id).toBeGreaterThan(10);
      expect(f.url.startsWith("/"), f.id).toBe(true);
    }
  });
  it("lists every number of a fact in numbers[], and each appears in a data file", () => {
    const COMPUTED = new Set(["summary.counts"]);
    for (const f of facts) {
      expect(f.numbers, f.id).toEqual(extractNumbers(f.text));
      if (COMPUTED.has(f.id)) continue;
      for (const n of f.numbers) expect(dataText.includes(n), `${f.id}: ${n}`).toBe(true);
    }
  });
  it("computes the counts fact from the data, equal to the home and publications counts", () => {
    const counts = byId.get("summary.counts");
    expect(counts?.numbers).toContain(String(paperCounts.published));
    expect(counts?.numbers).toContain(String(paperCounts.journals));
  });
  it("keeps hidden papers out and under-review papers to title and status", () => {
    for (const p of publications.filter((x) => x.listed === false))
      expect(byId.has(`publication.${p.id}`), p.id).toBe(false);
    const all = facts.map((f) => f.text).join("\n");
    for (const p of publications.filter((x) => x.listed === false))
      expect(all).not.toContain(p.title);
    const review = byId.get("publication.surrogate-rl-g2v-v2g-2026");
    expect(review?.text).toContain("Under review");
    expect(review?.text).not.toMatch(/Kurakula|Parimi|Manuscript under review/);
  });
  it("carries no PII pattern", () => {
    const all = facts.map((f) => f.text).join("\n");
    expect(all).not.toMatch(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/); // PAN
    expect(all).not.toMatch(/\b[A-Z]{4}0[A-Z0-9]{6}\b/); // IFSC
    expect(all).not.toMatch(/\b[2-9][0-9]{3}[\s-][0-9]{4}[\s-][0-9]{4}\b/); // 12-digit ID
    expect(all).not.toMatch(/\+91|(?<!\d)[6-9]\d{9}(?!\d)/); // phone numbers
    expect(all).not.toMatch(/date of birth|aadhaar|passport|home address/i);
    // The only email is the public one.
    expect(all.match(/[\w.+-]+@[\w-]+\.[\w.]+/g)).toEqual([data.profile.email]);
  });
  it("resolves the ids the home page and the assistant cards rely on", () => {
    for (const k of keyResults) expect(byId.has(k.id), k.id).toBe(true);
    for (const id of ["contact.email", "page.research", "page.publications", "page.contact"])
      expect(byId.has(id), id).toBe(true);
  });
  it("gives every card type at least one fact kind to point at", () => {
    for (const type of CARD_KINDS)
      expect(
        facts.some((f) => f.kind === type),
        type,
      ).toBe(true);
  });
  it("states the HIL efficiency exactly as results.json does", () => {
    const hil = data.results.efficiencyProgression.find((d: { platform: string }) =>
      d.platform.startsWith("HIL"),
    );
    expect(byId.get("result.hil-efficiency")?.numbers).toContain(String(hil.value));
  });
});

describe("npm run build step", () => {
  it("writes dist/facts.json with the same facts", () => {
    const out = mkdtempSync(join(tmpdir(), "facts-"));
    execFileSync("node", ["scripts/build-facts.mjs", out], { stdio: "pipe" });
    const written = JSON.parse(readFileSync(join(out, "facts.json"), "utf8"));
    expect(written.facts).toEqual(facts);
  });
});
