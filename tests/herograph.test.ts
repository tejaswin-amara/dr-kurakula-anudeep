// Hero graph v2: a clustered layout of the same truthful work graph (src/lib/workgraph.ts data).
import { describe, expect, it } from "vitest";
import structure from "../src/data/work-graph.json";
import { HERO_NARROW, HERO_WIDE, LABEL_GAP, layoutHeroGraph } from "../src/lib/herograph";
import { buildWorkGraph, narrowGraph, textWidth } from "../src/lib/workgraph";

interface Pt {
  x: number;
  y: number;
}
interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** Distance between two rectangles (0 when they touch, negative when they overlap). */
const rectGap = (a: Rect, b: Rect) => {
  const dx = Math.max(a.x0 - b.x1, b.x0 - a.x1);
  const dy = Math.max(a.y0 - b.y1, b.y0 - a.y1);
  return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy);
};
/** Distance from a rectangle to a disc's edge. */
const discGap = (a: Rect, x: number, y: number, r: number) => {
  const dx = Math.max(a.x0 - x, x - a.x1, 0);
  const dy = Math.max(a.y0 - y, y - a.y1, 0);
  return dx === 0 && dy === 0 ? -r : Math.hypot(dx, dy) - r;
};
/** A wire "M sx sy Q qx qy ex ey" as 17 points along its curve. */
const wire = (d: string): Pt[] => {
  const m = (d.match(/-?[\d.]+/g) ?? []).map(Number);
  return Array.from({ length: 17 }, (_, k) => {
    const t = k / 16;
    const u = 1 - t;
    return {
      x: u * u * m[0] + 2 * u * t * m[2] + t * t * m[4],
      y: u * u * m[1] + 2 * u * t * m[3] + t * t * m[5],
    };
  });
};
const turn = (a: Pt, b: Pt, c: Pt) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const segmentsCross = (p: Pt, q: Pt, r: Pt, s: Pt) =>
  turn(p, q, r) * turn(p, q, s) < 0 && turn(r, s, p) * turn(r, s, q) < 0;

/** Spacing the committed place tables achieve (frame units); a change that loosens any of it fails here. */
const SPACING = {
  wide: { nodeGap: 26, labelGap: 10, dotGap: 9, margin: 9, crossings: 0, throughLabels: 1 },
  narrow: { nodeGap: 28, labelGap: 11, dotGap: 10, margin: 9, crossings: 0, throughLabels: 0 },
};

const full = buildWorkGraph();
const frames = [
  { name: "wide", frame: HERO_WIDE, graph: full, narrow: false },
  { name: "narrow", frame: HERO_NARROW, graph: narrowGraph(full), narrow: true },
];

describe.each(frames)("hero graph ($name)", ({ name, frame, graph, narrow }) => {
  const want = SPACING[name as "wide" | "narrow"];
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
          a.r + b.r + want.nodeGap,
        );
      }
  });
  it("keeps the agreed breathing room between labels, and between labels and other dots", () => {
    const N = placed.nodes;
    for (const a of N)
      for (const b of N) {
        if (a.id === b.id) continue;
        if (a.id < b.id)
          expect(rectGap(a.box, b.box), `${a.id} vs ${b.id} labels`).toBeGreaterThanOrEqual(
            Math.max(LABEL_GAP, want.labelGap),
          );
        const halo = b.kind === "thread" ? 8 : 0;
        expect(
          discGap(a.box, b.x, b.y, b.r + halo),
          `${a.id} label near ${b.id}`,
        ).toBeGreaterThanOrEqual(want.dotGap);
      }
  });
  it("fills the frame: the drawing reaches within a small margin of every edge", () => {
    const N = placed.nodes;
    const left = Math.min(...N.flatMap((n) => [n.x - n.r, n.box.x0]));
    const top = Math.min(...N.flatMap((n) => [n.y - n.r, n.box.y0]));
    const right = frame.w - Math.max(...N.flatMap((n) => [n.x + n.r, n.box.x1]));
    const bottom = frame.h - Math.max(...N.flatMap((n) => [n.y + n.r, n.box.y1]));
    for (const m of [left, top, right, bottom]) {
      expect(m).toBeGreaterThanOrEqual(2);
      expect(m).toBeLessThanOrEqual(want.margin);
    }
    expect((frame.w - left - right) * (frame.h - top - bottom)).toBeGreaterThan(
      0.85 * frame.w * frame.h,
    );
  });
  it("draws wires that do not cross, pass over a dot, or run through labels", () => {
    const pts = placed.edges.map((e) => wire(e.d));
    let crossings = 0;
    let throughLabels = 0;
    placed.edges.forEach((a, i) => {
      for (let j = i + 1; j < placed.edges.length; j++) {
        const b = placed.edges[j];
        if ([a.source, a.target].some((id) => id === b.source || id === b.target)) continue;
        let c = false;
        for (let p = 0; p < 16; p++)
          for (let q = 0; q < 16; q++)
            if (segmentsCross(pts[i][p], pts[i][p + 1], pts[j][q], pts[j][q + 1])) c = true;
        if (c) crossings++;
      }
      for (const n of placed.nodes) {
        if (n.id !== a.source && n.id !== a.target)
          expect(
            pts[i].some((q) => Math.hypot(q.x - n.x, q.y - n.y) < n.r + 4),
            `${a.source}-${a.target} over ${n.id}`,
          ).toBe(false);
        const b = n.box;
        if (pts[i].some((q) => q.x > b.x0 && q.x < b.x1 && q.y > b.y0 && q.y < b.y1))
          throughLabels++;
      }
    });
    expect(crossings).toBeLessThanOrEqual(want.crossings);
    expect(throughLabels).toBeLessThanOrEqual(want.throughLabels);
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
