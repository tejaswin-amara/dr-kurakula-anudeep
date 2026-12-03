import { describe, expect, it } from "vitest";
import patents from "../src/data/patents.json";
import publications from "../src/data/publications.json";
import {
  buildWorkGraph,
  connectionsOf,
  FRAME_NARROW,
  FRAME_WIDE,
  LOOK_NARROW,
  LOOK_WIDE,
  layoutWorkGraph,
  narrowGraph,
  segmentHitsBox,
  signalRings,
  textWidth,
} from "../src/lib/workgraph";

const graph = buildWorkGraph();
const ids = new Set(graph.nodes.map((n) => n.id));

describe("work map: content is truthful", () => {
  it("includes every listed publication and every patent", () => {
    for (const p of publications.filter((p) => (p as { listed?: boolean }).listed !== false)) {
      expect(ids.has(`pub:${p.id}`), p.id).toBe(true);
    }
    for (const p of patents) expect(ids.has(`patent:${p.id}`), p.id).toBe(true);
  });
  it("never shows student papers awaiting consent", () => {
    for (const p of publications.filter((p) => (p as { listed?: boolean }).listed === false)) {
      expect(ids.has(`pub:${p.id}`), p.id).toBe(false);
    }
  });
  it("has only edges between existing nodes, no duplicates, and no orphans", () => {
    const seen = new Set<string>();
    const degree = new Map<string, number>();
    for (const e of graph.edges) {
      expect(ids.has(e.source), e.source).toBe(true);
      expect(ids.has(e.target), e.target).toBe(true);
      const key = [e.source, e.target].sort().join("|");
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
      for (const k of [e.source, e.target]) degree.set(k, (degree.get(k) ?? 0) + 1);
    }
    for (const n of graph.nodes) expect(degree.get(n.id) ?? 0, n.id).toBeGreaterThan(0);
  });
  it("gives every node a link and a readable name", () => {
    for (const n of graph.nodes) {
      expect(n.href, n.id).toMatch(/^\/(research|publications|about|teaching)/);
      expect(n.name.length, n.id).toBeGreaterThan(8);
      expect(n.label.length, n.id).toBeLessThanOrEqual(26);
    }
  });
});

describe("work map: legibility", () => {
  it("draws labels at 13 px or more when the wide map is about 630 px wide (desktop hero)", () => {
    expect(LOOK_WIDE.textSize * (630 / FRAME_WIDE.w)).toBeGreaterThanOrEqual(13);
  });
  it("draws phone labels at 12 px or more when the narrow map is 280 px wide", () => {
    expect(LOOK_NARROW.textSize * (280 / FRAME_NARROW.w)).toBeGreaterThanOrEqual(12);
  });
});

describe("work map: layout", () => {
  it("is deterministic and stays inside its frame", () => {
    const a = layoutWorkGraph(graph, FRAME_WIDE.w, FRAME_WIDE.h);
    const b = layoutWorkGraph(graph, FRAME_WIDE.w, FRAME_WIDE.h);
    expect(a.nodes.map((n) => [n.x, n.y])).toEqual(b.nodes.map((n) => [n.x, n.y]));
    for (const n of a.nodes) {
      expect(n.x, n.id).toBeGreaterThanOrEqual(n.r);
      expect(n.x, n.id).toBeLessThanOrEqual(FRAME_WIDE.w - n.r);
      expect(n.y, n.id).toBeGreaterThanOrEqual(n.r);
      expect(n.y, n.id).toBeLessThanOrEqual(FRAME_WIDE.h - n.r);
    }
  });
  it("keeps nodes apart", () => {
    const { nodes } = layoutWorkGraph(graph, FRAME_WIDE.w, FRAME_WIDE.h);
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        expect(d, `${nodes[i].id} ${nodes[j].id}`).toBeGreaterThan(nodes[i].r + nodes[j].r);
      }
  });
});

describe("work map: labels", () => {
  it("places every label (hover labels too) inside the frame without overlapping each other or nodes", () => {
    const { nodes } = layoutWorkGraph(graph, FRAME_WIDE.w, FRAME_WIDE.h);
    const boxes = nodes.map((n) => ({ id: n.id, ...n.labelBox }));
    for (const b of boxes) {
      expect(b.x0, b.id).toBeGreaterThanOrEqual(0);
      expect(b.x1, b.id).toBeLessThanOrEqual(FRAME_WIDE.w);
      expect(b.y0, b.id).toBeGreaterThanOrEqual(0);
      expect(b.y1, b.id).toBeLessThanOrEqual(FRAME_WIDE.h);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
        expect(overlap, `${a.id} / ${b.id}`).toBe(false);
      }
      for (const n of nodes) {
        if (n.id === boxes[i].id) continue;
        const a = boxes[i];
        const hit = n.x + n.r > a.x0 && n.x - n.r < a.x1 && n.y + n.r > a.y0 && n.y - n.r < a.y1;
        expect(hit, `${a.id} label over ${n.id}`).toBe(false);
      }
    }
  });
});

describe("work map: clarity", () => {
  const { nodes, edges } = layoutWorkGraph(graph, FRAME_WIDE.w, FRAME_WIDE.h);
  const at = new Map(nodes.map((n) => [n.id, n]));
  const shown = nodes.filter((n) => n.kind !== "paper");
  it("keeps air between any two labels, so neighbours never read as one caption", () => {
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i].labelBox;
        const b = nodes[j].labelBox;
        const gap = Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1);
        expect(gap, `${nodes[i].id} / ${nodes[j].id}`).toBeGreaterThanOrEqual(4);
      }
  });
  it("keeps most wires off the labels that show at rest", () => {
    let hits = 0;
    for (const n of shown)
      for (const e of edges) {
        const a = at.get(e.source);
        const b = at.get(e.target);
        if (!a || !b || a.id === n.id || b.id === n.id) continue;
        if (segmentHitsBox({ ax: a.x, ay: a.y, bx: b.x, by: b.y }, n.labelBox)) hits++;
      }
    expect(hits).toBeLessThanOrEqual(12); // was 20 before wires counted in label placement
  });
  it("crosses few wires over each other", () => {
    const ccw = (a: { x: number; y: number }, b: typeof a, c: typeof a) =>
      (c.y - a.y) * (b.x - a.x) > (b.y - a.y) * (c.x - a.x);
    let crossings = 0;
    for (let i = 0; i < edges.length; i++)
      for (let j = i + 1; j < edges.length; j++) {
        const [a, b] = [at.get(edges[i].source), at.get(edges[i].target)];
        const [c, d] = [at.get(edges[j].source), at.get(edges[j].target)];
        if (!a || !b || !c || !d || a === c || a === d || b === c || b === d) continue;
        if (ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d)) crossings++;
      }
    expect(crossings).toBeLessThanOrEqual(4); // was 14
  });
  it("puts each visible label closer to its own dot than to any other", () => {
    const gap = (b: (typeof nodes)[0]["labelBox"], x: number, y: number) =>
      Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
    for (const n of shown)
      for (const o of nodes) {
        if (o.id === n.id) continue;
        expect(gap(n.labelBox, n.x, n.y), `${n.id} vs ${o.id}`).toBeLessThan(
          gap(n.labelBox, o.x, o.y),
        );
      }
  });
  it("keeps every leader line off the other labels, and paper labels clear of their threads", () => {
    for (const n of nodes) {
      if (!n.leader) continue;
      for (const o of nodes) {
        if (o.id === n.id) continue;
        expect(
          segmentHitsBox(
            { ax: n.leader.x1, ay: n.leader.y1, bx: n.leader.x2, by: n.leader.y2 },
            o.labelBox,
          ),
          `${n.id} leader over ${o.id} label`,
        ).toBe(false);
      }
    }
    for (const e of edges) {
      const [a, b] = [at.get(e.source), at.get(e.target)];
      const [paper, thread] = a?.kind === "paper" ? [a, b] : [b, a];
      if (paper?.kind !== "paper" || thread?.kind !== "thread") continue;
      const [p, t] = [paper.labelBox, thread.labelBox];
      expect(p.x0 < t.x1 && t.x0 < p.x1 && p.y0 < t.y1 && t.y0 < p.y1, paper.id).toBe(false);
      expect(p.x0 >= 0 && p.x1 <= FRAME_WIDE.w && p.y0 >= 0 && p.y1 <= FRAME_WIDE.h, paper.id).toBe(
        true,
      );
    }
  });
  it("spreads the three threads across the frame", () => {
    const t = nodes.filter((n) => n.kind === "thread");
    for (let i = 0; i < t.length; i++)
      for (let j = i + 1; j < t.length; j++)
        expect(Math.hypot(t[i].x - t[j].x, t[i].y - t[j].y)).toBeGreaterThan(180);
    expect(Math.max(...t.map((n) => n.x)) - Math.min(...t.map((n) => n.x))).toBeGreaterThan(
      FRAME_WIDE.w * 0.35,
    );
  });
});

describe("work map: label measurement", () => {
  it("makes each label box at least as wide as the measured text", () => {
    for (const [look, narrow] of [
      [LOOK_WIDE, false],
      [LOOK_NARROW, true],
    ] as const) {
      const g = narrow ? narrowGraph(graph) : graph;
      const { nodes } = layoutWorkGraph(
        g,
        narrow ? FRAME_NARROW.w : FRAME_WIDE.w,
        narrow ? FRAME_NARROW.h : FRAME_WIDE.h,
        { narrow },
      );
      for (const n of nodes) {
        const display = n.kind === "thread";
        const size = display ? look.threadSize : look.textSize;
        for (const line of n.lines) {
          expect(n.labelBox.x1 - n.labelBox.x0, n.id).toBeGreaterThanOrEqual(
            textWidth(line, size, display),
          );
        }
      }
    }
  });
  it("measures Fraunces thread labels wider than the old 8.6 px per character guess", () => {
    expect(textWidth("HESS protection", 16, true)).toBeGreaterThan(15 * 8.6);
  });
  it("draws a leader line for any label that sits away from its dot", () => {
    const { nodes } = layoutWorkGraph(graph, FRAME_WIDE.w, FRAME_WIDE.h);
    for (const n of nodes) {
      const gap = Math.min(
        Math.abs(n.labelBox.x0 - n.x),
        Math.abs(n.labelBox.x1 - n.x),
        Math.abs(n.labelBox.y0 - n.y),
        Math.abs(n.labelBox.y1 - n.y),
      );
      if (gap > n.r + 30) expect(n.leader, n.id).toBeDefined();
    }
  });
});

describe("work map: phone layout and text version", () => {
  const small = narrowGraph(graph);
  it("keeps threads and methods only", () => {
    for (const n of small.nodes) expect(["thread", "method"]).toContain(n.kind);
    expect(small.nodes.length).toBe(7);
  });
  it("places the phone labels inside the frame without overlaps", () => {
    const { nodes } = layoutWorkGraph(small, FRAME_NARROW.w, FRAME_NARROW.h, { narrow: true });
    for (const a of nodes) {
      const b = a.labelBox;
      expect(b.x0, a.id).toBeGreaterThanOrEqual(0);
      expect(b.x1, a.id).toBeLessThanOrEqual(FRAME_NARROW.w);
      expect(b.y0, a.id).toBeGreaterThanOrEqual(0);
      expect(b.y1, a.id).toBeLessThanOrEqual(FRAME_NARROW.h);
      for (const o of nodes) {
        if (o.id === a.id) continue;
        const c = o.labelBox;
        expect(b.x0 < c.x1 && c.x0 < b.x1 && b.y0 < c.y1 && c.y0 < b.y1, `${a.id}/${o.id}`).toBe(
          false,
        );
        const hit = o.x + o.r > b.x0 && o.x - o.r < b.x1 && o.y + o.r > b.y0 && o.y - o.r < b.y1;
        expect(hit, `${a.id} label over ${o.id}`).toBe(false);
      }
    }
  });
  it("lists what every node connects to, as text", () => {
    const c = connectionsOf(graph);
    for (const n of graph.nodes) expect(c.get(n.id)?.length, n.id).toBeGreaterThan(0);
    expect(c.get("thread:hess")).toContain("Fuzzy-RL control");
  });
});

describe("work map: data from the collections", () => {
  it("accepts collection data, excludes hidden papers and says when a patent was granted", () => {
    const g = buildWorkGraph({
      publications: [
        ...publications,
        { id: "x", title: "Hidden", venue: "V", year: 2026, status: "published", listed: false },
      ],
      patents,
    });
    expect(g.nodes.some((n) => n.id === "pub:x")).toBe(false);
    const granted = g.nodes.find((n) => n.id === "patent:patent-digital-twin-2022");
    expect(granted?.label).toBe("Patent granted 2026");
    expect(granted?.name).toContain("filed 2022");
  });
});

describe("work map: signal rings", () => {
  it("puts the threads in ring 0 and every other node one step past a neighbour", () => {
    const rings = signalRings(graph);
    for (const n of graph.nodes) {
      const r = rings.get(n.id) as number;
      if (n.kind === "thread") expect(r, n.id).toBe(0);
      else {
        expect(r, n.id).toBeGreaterThan(0);
        const near = graph.edges.flatMap((e) =>
          e.source === n.id ? [e.target] : e.target === n.id ? [e.source] : [],
        );
        expect(Math.min(...near.map((m) => rings.get(m) as number)), n.id).toBe(r - 1);
      }
    }
  });
  it("keeps the sequence short enough to finish in about two seconds", () => {
    expect(Math.max(...signalRings(graph).values())).toBeLessThanOrEqual(3);
  });
  it("orients every wire outward and keeps the layout identical", () => {
    for (const narrow of [false, true]) {
      const g = narrow ? narrowGraph(graph) : graph;
      const w = narrow ? FRAME_NARROW.w : FRAME_WIDE.w;
      const h = narrow ? FRAME_NARROW.h : FRAME_WIDE.h;
      const a = layoutWorkGraph(g, w, h, { narrow });
      const b = layoutWorkGraph(g, w, h, { narrow });
      expect(a.edges).toEqual(b.edges);
      const at = new Map(a.nodes.map((n) => [n.id, n]));
      for (const e of a.edges) {
        expect(e.from).toBeLessThanOrEqual(e.to);
        expect(at.get(e.source)?.ring).toBe(e.from);
        expect(at.get(e.target)?.ring).toBe(e.to);
        const [sx, sy] = e.d.slice(1).split("Q")[0].split(" ").map(Number);
        expect([sx, sy]).toEqual([at.get(e.source)?.x, at.get(e.source)?.y]);
      }
    }
  });
});
