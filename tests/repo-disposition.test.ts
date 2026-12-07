import { createHash } from "node:crypto";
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
const loadSource = (name: string) =>
  JSON.parse(readFileSync(`tests/fixtures/repo-sources/${name}`, "utf8"));
const canonical = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.entries(v)
            .sort(([x], [y]) => (x < y ? -1 : 1))
            .map(([k, x]) => [k, canonical(x)]),
        )
      : v;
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
      expect(r.reason.length, r.repo).toBeGreaterThan(20);
      expect(r.reason, r.repo).not.toMatch(/\bas above\b|\bsee above\b|\bsame as\b/i);
    }
  });

  it("keeps every original catalogue entry, with the same repository and URL", () => {
    const src = loadSource("pipeline-catalog.json") as {
      entries: { id: string; repo: string; url: string; category: string }[];
    };
    expect(src.entries).toHaveLength(689);
    const b = rows.filter((r) => r.category.startsWith("B/"));
    expect(b).toHaveLength(689);
    const byRepo = new Map(b.map((r) => [r.repo, r]));
    expect(byRepo.size).toBe(689);
    for (const e of src.entries) {
      const r = byRepo.get(e.repo);
      expect(r, `missing or renamed: ${e.repo}`).toBeDefined();
      expect(r?.url, e.repo).toBe(e.url);
      expect(r?.category, e.repo).toBe(`B/${e.category}`);
      expect(r?.origin, e.repo).toMatch(/^B: /);
    }
  });

  it("keeps every original Appendix A occurrence in its layer, with the same repository and URL", () => {
    const src = loadSource("frontend-index-appendix-a.json") as {
      entries: { layer: number; repo: string; url: string }[];
    };
    expect(src.entries).toHaveLength(206);
    expect(new Set(src.entries.map((e) => e.repo)).size).toBe(205);
    const a = rows.filter((r) => r.category.startsWith("A/"));
    const key = (layer: number | string, repo: string) => `${layer}|${repo}`;
    const have = new Map<string, Record<string, string>>();
    for (const r of a) have.set(key(r.category.split(" ")[0].slice(2), r.repo), r);
    expect(a).toHaveLength(206);
    for (const e of src.entries) {
      const r = have.get(key(e.layer, e.repo));
      expect(r, `missing or renamed: layer ${e.layer} ${e.repo}`).toBeDefined();
      expect(r?.url, e.repo).toBe(e.url);
      expect(r?.origin, e.repo).toMatch(new RegExp(`^A: layer ${e.layer}( |;|$)`));
    }
    // oxc-project/oxc sits in two layers and must stay two rows
    expect(a.filter((r) => r.repo === "oxc-project/oxc")).toHaveLength(2);
  });

  it("keeps the 49 repositories that appear in both sources, with both origins on both rows", () => {
    const cat = loadSource("pipeline-catalog.json") as { entries: { repo: string }[] };
    const idx = loadSource("frontend-index-appendix-a.json") as { entries: { repo: string }[] };
    const bset = new Map(cat.entries.map((e) => [e.repo.toLowerCase(), e.repo]));
    const overlap = [...new Set(idx.entries.map((e) => e.repo.toLowerCase()))].filter((k) =>
      bset.has(k),
    );
    expect(overlap).toHaveLength(49);
    for (const k of overlap) {
      const mine = rows.filter((r) => r.repo.toLowerCase() === k);
      const b = mine.filter((r) => r.category.startsWith("B/"));
      const a = mine.filter((r) => r.category.startsWith("A/"));
      expect(b, k).toHaveLength(1);
      expect(a.length, k).toBeGreaterThanOrEqual(1);
      expect(b[0].origin, k).toContain("; A: layer");
      for (const r of a) expect(r.origin, k).toContain("; B: ");
    }
    const crossRef = rows.filter(
      (r) => r.category.startsWith("B/") && r.origin.includes("; A: layer"),
    );
    expect(crossRef).toHaveLength(49);
  });

  it("marks every row that is in neither source as an explicit addition", () => {
    const cat = loadSource("pipeline-catalog.json") as { entries: { repo: string }[] };
    const idx = loadSource("frontend-index-appendix-a.json") as { entries: { repo: string }[] };
    const add = loadSource("named-additions.json") as { entries: { repo: string }[] };
    const known = new Set([...cat.entries, ...idx.entries].map((e) => e.repo));
    const extra = rows.filter((r) => !known.has(r.repo));
    expect(extra.map((r) => r.repo).sort()).toEqual(add.entries.map((e) => e.repo).sort());
    for (const r of extra) {
      expect(r.category, r.repo).toBe("named");
      expect(r.origin, r.repo).toMatch(/^mission prompt \(addition/);
    }
    expect(rows).toHaveLength(689 + 206 + 4);
  });

  it("keeps the frozen source files unchanged", () => {
    // Pinned hashes of the `entries` arrays. Editing a fixture to match an edited CSV changes the hash and fails here;
    // a deliberate change to the sources must update these constants in the same commit and say why.
    const pinned: Record<string, string> = {
      "pipeline-catalog.json": "f377b3fb64b306ae91217c25d679646be997a26e8b181729231d4bcdcfa42b69",
      "frontend-index-appendix-a.json":
        "77582cb52f99f2dc9b15842822f639726ccbbb27dc96bf0e662977dadc05cc0f",
      "named-additions.json": "09eb8ebb901cc63aff5e1e60365aba996f8ca099e575d0e3b3af6ff476b545a9",
    };
    for (const [name, hash] of Object.entries(pinned)) {
      const src = loadSource(name) as { entries: unknown[] };
      const digest = createHash("sha256")
        .update(JSON.stringify(canonical(src.entries)))
        .digest("hex");
      expect(digest, name).toBe(hash);
    }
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
