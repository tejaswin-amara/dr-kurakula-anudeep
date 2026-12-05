// The hero graph's structure is computed by Graphify (scripts/graphify/build.py). These tests keep the
// generated files in step with src/lib/workgraph.ts. Regenerate with `npm run graph:update`.
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildWorkGraph } from "../src/lib/workgraph";

const graph = buildWorkGraph();
const inputPath = "scripts/graphify/input.json";
const wanted = {
  nodes: graph.nodes.map((n) => ({ id: n.id, kind: n.kind, label: n.label })),
  edges: graph.edges.map((e) => ({ source: e.source, target: e.target })),
};

if (process.env.UPDATE_GRAPH_INPUT)
  writeFileSync(inputPath, `${JSON.stringify(wanted, null, 2)}\n`);

describe("work graph files generated with Graphify", () => {
  const input = JSON.parse(readFileSync(inputPath, "utf8"));
  const out = JSON.parse(readFileSync("src/data/work-graph.json", "utf8"));
  it("input.json matches the work graph in src/lib/workgraph.ts", () => {
    expect(input).toEqual(wanted);
  });
  it("work-graph.json has a community and a degree for every node, and says which tool made it", () => {
    expect(out.generator).toBe("graphify");
    expect(out.graphifyVersion).toMatch(/^\d+\.\d+/);
    expect(out.nodes.map((n: { id: string }) => n.id).sort()).toEqual(
      graph.nodes.map((n) => n.id).sort(),
    );
    for (const n of out.nodes) {
      expect(Number.isInteger(n.community), n.id).toBe(true);
      expect(n.degree, n.id).toBeGreaterThan(0);
    }
  });
  it("degree matches the number of edges at each node", () => {
    for (const n of out.nodes) {
      const d = graph.edges.filter((e) => e.source === n.id || e.target === n.id).length;
      expect(n.degree, n.id).toBe(d);
    }
  });
  it("puts each research thread in its own community", () => {
    const thread = (id: string) => out.nodes.find((n: { id: string }) => n.id === id).community;
    expect(new Set(["thread:hess", "thread:twin", "thread:iot"].map(thread)).size).toBe(3);
  });
});
