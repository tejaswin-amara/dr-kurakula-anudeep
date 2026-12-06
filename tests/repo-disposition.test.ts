import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// docs/repo-disposition.csv keeps every repository the owner supplied (the 689-entry engineering-pipeline
// catalogue, the 19-layer frontend index and the other named repositories). It is a reference record, not an
// install list, so the checks guard retention and honesty, not adoption.

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (c !== "\r") cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const [header, ...body] = parseCsv(readFileSync("docs/repo-disposition.csv", "utf8"));
const rows = body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]]))) as Record<
  string,
  string
>[];
const DISPOSITIONS = [
  "directly applicable",
  "reference only",
  "incompatible",
  "not needed",
  "requires owner decision",
];

describe("repository disposition matrix", () => {
  it("has every field on every row and only the five allowed dispositions", () => {
    expect(header).toEqual([
      "repo",
      "url",
      "origin",
      "category",
      "kind",
      "disposition",
      "status",
      "reason",
    ]);
    for (const r of rows) {
      expect(r.repo, JSON.stringify(r)).toMatch(/^[\w.-]+\/[\w.-]+$/);
      expect(r.url).toBe(`https://github.com/${r.repo}`);
      expect(DISPOSITIONS, r.repo).toContain(r.disposition);
      expect(["in use", "candidate", "-"], r.repo).toContain(r.status);
      expect(r.reason.length, r.repo).toBeGreaterThan(10);
    }
  });

  it("keeps all 689 catalogue entries, unique, in 25 categories", () => {
    const b = rows.filter((r) => r.category.startsWith("B/"));
    expect(b).toHaveLength(689);
    expect(new Set(b.map((r) => r.repo.toLowerCase())).size).toBe(689);
    expect(new Set(b.map((r) => r.category)).size).toBe(25);
  });

  it("keeps the original 19-layer index, every layer present", () => {
    const a = rows.filter((r) => r.category.startsWith("A/"));
    expect(new Set(a.map((r) => r.repo.toLowerCase())).size).toBeGreaterThanOrEqual(205);
    const layers = new Set(a.map((r) => r.category.split(" ")[0]));
    for (let n = 1; n <= 19; n++) expect(layers.has(`A/${n}`), `layer ${n}`).toBe(true);
  });

  it("keeps the repositories the mission names", () => {
    const have = new Set(rows.map((r) => r.repo.toLowerCase()));
    for (const name of [
      "affaan-m/ECC",
      "DietrichGebert/ponytail",
      "multica-ai/andrej-karpathy-skills",
      "pbakaus/impeccable",
      "Leonxlnx/taste-skill",
      "anthropics/skills",
      "nextlevelbuilder/ui-ux-pro-max-skill",
      "google-labs-code/stitch-skills",
      "addyosmani/agent-skills",
      "vercel-labs/agent-skills",
      "jakubkrehel/skills",
      "upstash/context7",
      "emilkowalski/skills",
      "motiondivision/motion",
      "greensock/gsap",
      "juliangarnier/anime",
      "microsoft/playwright",
      "microsoft/playwright-mcp",
      "vercel-labs/agent-browser",
      "dequelabs/axe-core",
      "withastro/astro",
      "cloudflare/skills",
    ]) {
      expect(have.has(name.toLowerCase()), name).toBe(true);
    }
  });

  it("marks a repository as in use only when the project really runs it", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(deps["html-validate"]).toBe("11.26.0");
    const inUse = new Set(
      rows.filter((r) => r.status === "in use").map((r) => r.repo.toLowerCase()),
    );
    expect(inUse.has("html-validate/html-validate")).toBe(true);
    // Runtime dependencies that the matrix says are in use must be only the ones ADR 0008 and 0012 allow.
    expect(Object.keys(pkg.dependencies).sort()).toEqual([
      "@fontsource-variable/fraunces",
      "@fontsource-variable/geist",
      "@upstash/ratelimit",
      "@upstash/redis",
      "astro",
      "lenis",
      "motion-dom",
    ]);
  });

  it("does not claim to be an install list", () => {
    const md = readFileSync("docs/REPO_DISPOSITION.md", "utf8");
    expect(md).toContain("Nothing here is an instruction to install anything");
    expect(md).toContain("**689** entries");
  });
});
