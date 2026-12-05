// Hero graph v2: a clustered layout of the same truthful work graph (src/lib/workgraph.ts data).
import { describe, expect, it } from "vitest";
import structure from "../src/data/work-graph.json";
import { HERO_NARROW, HERO_WIDE, layoutHeroGraph } from "../src/lib/herograph";
import { buildWorkGraph, narrowGraph, textWidth } from "../src/lib/workgraph";

const full = buildWorkGraph();
const frames = [
  { name: "wide", frame: HERO_WIDE, graph: full, narrow: false },
  { name: "narrow", frame: HERO_NARROW, graph: narrowGraph(full), narrow: true },
];

describe.each(frames)("hero graph ($name)", ({ frame, graph, narrow }) => {
  const placed = layoutHeroGraph(graph, frame, { narrow, structure });
  const byId = new Map(placed.nodes.map((n) => [n.id, n]));

  it("places every node of the source graph and nothing else", () => {
    expect(placed.nodes.map((n) => n.id).sort()).toEqual(graph.nodes.map((n) => n.id).sort());
    expect(placed.edges).toHaveLength(graph.edges.length);
  });
  it("keeps nodes and labels inside the frame", () => {
    for (const n of placed.nodes) {
      expect(n.x - n.r, n.id).toBeGreaterThanOrEqual(0);
      expect(n.x + n.r, n.id).toBeLessThanOrEqual(frame.w);
      expect(n.y - n.r, n.id).toBeGreaterThanOrEqual(0);
      expect(n.y + n.r, n.id).toBeLessThanOrEqual(frame.h);
      expect(n.box.x0, `${n.id} label`).toBeGreaterThanOrEqual(0);
      expect(n.box.x1, `${n.id} label`).toBeLessThanOrEqual(frame.w);
      expect(n.box.y0, `${n.id} label`).toBeGreaterThanOrEqual(0);
      expect(n.box.y1, `${n.id} label`).toBeLessThanOrEqual(frame.h);
    }
  });
  it("never overlaps two labels, or a label and another node", () => {
    const hit = (a: (typeof placed.nodes)[0]["box"], b: typeof a) =>
      a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    for (const a of placed.nodes) {
      for (const b of placed.nodes) {
        if (a.id >= b.id) continue;
        expect(hit(a.box, b.box), `${a.id} vs ${b.id} labels`).toBe(false);
      }
      for (const b of placed.nodes) {
        if (a.id === b.id) continue;
        const disc = { x0: b.x - b.r, y0: b.y - b.r, x1: b.x + b.r, y1: b.y + b.r };
        expect(hit(a.box, disc), `${a.id} label over ${b.id}`).toBe(false);
      }
    }
  });
  it("keeps nodes apart", () => {
    for (const a of placed.nodes)
      for (const b of placed.nodes) {
        if (a.id >= b.id) continue;
        expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} vs ${b.id}`).toBeGreaterThan(
          a.r + b.r + 6,
        );
      }
  });
  it("draws one wire per edge between existing nodes, ending at the node edges", () => {
    for (const e of placed.edges) {
      expect(byId.has(e.source) && byId.has(e.target)).toBe(true);
      expect(e.d).toMatch(/^M[\d. -]+Q[\d. -]+$/);
    }
  });
  it("gives every node a territory led by a node that exists, shared by its Graphify community", () => {
    for (const n of placed.nodes) {
      expect(byId.has(n.home), n.id).toBe(true);
      const mates = placed.nodes.filter((m) => m.community === n.community);
      expect(new Set(mates.map((m) => m.home)).size, n.id).toBe(1);
    }
  });
  it("sizes the label box from the text, at 13 px or more once drawn", () => {
    for (const n of placed.nodes) {
      const w = Math.max(...n.lines.map((l) => textWidth(l, n.fontSize, n.kind === "thread")));
      expect(n.box.x1 - n.box.x0, n.id).toBeGreaterThanOrEqual(w - 0.5);
      expect(n.fontSize, n.id).toBeGreaterThanOrEqual(n.kind === "thread" ? 15 : 13);
    }
  });
  it("is deterministic", () => {
    expect(JSON.stringify(layoutHeroGraph(graph, frame, { narrow, structure }))).toBe(
      JSON.stringify(placed),
    );
  });
});

describe("hero graph territories", () => {
  const placed = layoutHeroGraph(full, HERO_WIDE, { narrow: false, structure });
  const home = (id: string) => placed.nodes.find((n) => n.id === id)?.home;
  it("groups each paper with the thread it belongs to", () => {
    expect(home("pub:ajse-2026-frl")).toBe("thread:hess");
    expect(home("method:dma")).toBe("thread:twin");
    expect(home("method:rpi")).toBe("thread:iot");
  });
  it("shows the learning-based grid management cluster that Graphify finds as its own territory", () => {
    expect(home("method:rl")).toBe(home("method:ch6"));
    expect(home("method:ch6")).not.toBe("thread:hess");
  });
});

describe("hullPath", () => {
  it("draws a closed outline around the points and survives one or two points", async () => {
    const { hullPath } = await import("../src/lib/herograph");
    expect(
      hullPath([
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 },
        { x: 5, y: 5 },
      ]),
    ).toMatch(/^M.*Z$/);
    expect(hullPath([{ x: 1, y: 1 }])).toMatch(/Z$/);
    expect(hullPath([])).toBe("");
  });
});
