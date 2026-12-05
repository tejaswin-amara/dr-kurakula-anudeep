// Hero graph v2: the same truthful work graph as src/lib/workgraph.ts, laid out as three territories (one per
// research thread) with methods near each thread, papers and patents on an outer ring, and every label placed
// beside its own dot. The layout is computed at build time; the page ships a static SVG.
import { textWidth, type WorkEdge, type WorkNode } from "./workgraph";

export const HERO_WIDE = { w: 640, h: 600 } as const;
export const HERO_NARROW = { w: 320, h: 460 } as const;

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** What Graphify computed for each node (src/data/work-graph.json). */
export interface GraphStructure {
  nodes: { id: string; community: number; degree: number; hub: boolean }[];
}

export interface HeroNode extends WorkNode {
  /** Graphify's Leiden community: nodes in one community share a territory colour. */
  community: number;
  /** Number of wires at this node. */
  degree: number;
  x: number;
  y: number;
  r: number;
  /** The research thread whose territory the node sits in (a thread is its own home). */
  home: string;
  /** Graph distance from the nearest thread. */
  ring: number;
  fontSize: number;
  lines: string[];
  lx: number;
  ly: number;
  anchor: "start" | "middle" | "end";
  box: Box;
}
export interface HeroEdge extends WorkEdge {
  d: string;
  /** The wire joins two territories. */
  cross: boolean;
}

const RADIUS = { thread: 20, method: 9, paper: 6.5, patent: 9 } as const;
/** Dots grow a little with their number of wires, so the connectors read first. */
const radiusOf = (kind: WorkNode["kind"], degree: number) =>
  kind === "thread" ? RADIUS.thread : RADIUS[kind] + Math.min(Math.max(degree - 1, 0), 4) * 0.6;
const FONT = { thread: 16.5, other: 13.5 } as const;
const LINE = 1.18;
const THREADS = ["thread:hess", "thread:twin", "thread:iot"];

const ANCHOR: Record<string, [number, number]> = {
  "thread:hess": [0.26, 0.52],
  "thread:twin": [0.7, 0.26],
  "thread:iot": [0.62, 0.8],
};
const ANCHOR_NARROW: Record<string, [number, number]> = {
  "thread:hess": [0.3, 0.2],
  "thread:twin": [0.66, 0.5],
  "thread:iot": [0.34, 0.82],
};

/** Hand-set places as shares of the frame, tuned so every label has room (tests/herograph.test.ts checks). */
const HERO_PLACES_WIDE: Record<string, [number, number]> = {
  "thread:hess": [0.758, 0.6],
  "thread:twin": [0.592, 0.32],
  "thread:iot": [0.448, 0.177],
  "method:ch3": [0.663, 0.676],
  "method:ch4": [0.642, 0.935],
  "method:ch5": [0.63, 0.751],
  "method:ch6": [0.266, 0.59],
  "method:hil": [0.567, 0.797],
  "method:dma": [0.522, 0.378],
  "method:rl": [0.365, 0.875],
  "method:esp32": [0.141, 0.302],
  "method:health": [0.586, 0.422],
  "method:ml": [0.501, 0.301],
  "method:sensing": [0.541, 0.171],
  "method:rpi": [0.394, 0.06],
  "pub:ajse-2026-frl": [0.583, 0.893],
  "pub:ieee-ic3-2025-soc": [0.638, 0.826],
  "pub:ieee-icefeet-2024-pcc": [0.673, 0.605],
  "pub:ijr-2020-irrigation": [0.328, 0.075],
  "pub:jes-2019-theft": [0.476, 0.092],
  "pub:springer-icdsa-2026-rocasin": [0.491, 0.442],
  "pub:surrogate-rl-g2v-v2g-2026": [0.311, 0.526],
  "pub:wiley-ente-2026-review": [0.855, 0.666],
  "pub:wiley-est-2026-ddpg": [0.296, 0.865],
  "patent:patent-digital-twin-2022": [0.608, 0.224],
  "patent:patent-pv-hess-2026": [0.243, 0.509],
};
const HERO_PLACES_NARROW: Record<string, [number, number]> = {
  "thread:hess": [0.406, 0.233],
  "thread:twin": [0.377, 0.399],
  "thread:iot": [0.437, 0.653],
  "method:hil": [0.525, 0.13],
  "method:rl": [0.331, 0.113],
  "method:ml": [0.307, 0.533],
  "method:sensing": [0.679, 0.884],
};

/** Clear space the layout keeps around every label (frame units); tests/herograph.test.ts asserts it. */
export const LABEL_GAP = 6;

const hit = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const pad = (b: Box, p: number): Box => ({
  x0: b.x0 - p,
  y0: b.y0 - p,
  x1: b.x1 + p,
  y1: b.y1 + p,
});
const round = (v: number) => Math.round(v * 10) / 10;

function wrapLabel(text: string, size: number, display: boolean, maxWidth: number): string[] {
  if (!maxWidth || textWidth(text, size, display) <= maxWidth) return [text];
  const words = text.split(" ");
  let best = [text];
  let bestW = Number.POSITIVE_INFINITY;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const w = Math.max(...lines.map((l) => textWidth(l, size, display)));
    if (w < bestW) {
      best = lines;
      bestW = w;
    }
  }
  return best;
}

/** Territory and ring of every node: breadth-first from the threads; ties go to the earlier thread. */
function territories(graph: { nodes: WorkNode[]; edges: WorkEdge[] }, structure?: GraphStructure) {
  const next = new Map<string, string[]>(graph.nodes.map((n) => [n.id, []]));
  for (const e of graph.edges) {
    next.get(e.source)?.push(e.target);
    next.get(e.target)?.push(e.source);
  }
  const home = new Map<string, string>();
  const ring = new Map<string, number>();
  const threads = THREADS.filter((t) => next.has(t));
  let front = threads.map((t) => {
    home.set(t, t);
    ring.set(t, 0);
    return t;
  });
  for (let r = 1; front.length; r++) {
    const out: string[] = [];
    for (const id of front)
      for (const m of next.get(id) ?? []) {
        if (home.has(m)) continue;
        home.set(m, home.get(id) as string);
        ring.set(m, r);
        out.push(m);
      }
    front = out;
  }
  if (structure) {
    // Graphify's communities decide the territories. A community with a research thread belongs to it;
    // one without (for example the learning-based grid management cluster) is led by its best-connected node.
    const info = new Map(structure.nodes.map((n) => [n.id, n]));
    const byCommunity = new Map<number, string[]>();
    for (const n of graph.nodes) {
      const c = info.get(n.id)?.community;
      if (c !== undefined) byCommunity.set(c, [...(byCommunity.get(c) ?? []), n.id]);
    }
    for (const ids of byCommunity.values()) {
      const lead =
        THREADS.find((t) => ids.includes(t)) ??
        [...ids].sort(
          (a, b) => (info.get(b)?.degree ?? 0) - (info.get(a)?.degree ?? 0) || (a < b ? -1 : 1),
        )[0];
      for (const id of ids) home.set(id, lead);
    }
  }
  return { home, ring, next };
}

export function layoutHeroGraph(
  graph: { nodes: WorkNode[]; edges: WorkEdge[] },
  frame: { readonly w: number; readonly h: number },
  opts: {
    narrow: boolean;
    places?: Record<string, [number, number]>;
    structure?: GraphStructure;
  },
): { nodes: HeroNode[]; edges: HeroEdge[] } {
  const { narrow } = opts;
  const { home, ring, next } = territories(graph, opts.structure);
  const anchors = narrow ? ANCHOR_NARROW : ANCHOR;
  const pos = new Map<string, { x: number; y: number }>();
  for (const [id, [fx, fy]] of Object.entries(anchors))
    if (home.has(id)) pos.set(id, { x: fx * frame.w, y: fy * frame.h });

  const nodesById = new Map(graph.nodes.map((n) => [n.id, n]));
  const degreeOf = new Map((opts.structure?.nodes ?? []).map((n) => [n.id, n.degree]));
  const rOf = (n: WorkNode) => radiusOf(n.kind, degreeOf.get(n.id) ?? 1);

  // Curated dots sit at hand-set places so each territory reads at a glance and wires stay short. A paper
  // or patent that has no place here yet (new content) is put beside its first neighbour on a free spot.
  const fixed = opts.places ?? (narrow ? HERO_PLACES_NARROW : HERO_PLACES_WIDE);
  for (const n of graph.nodes) {
    const at = fixed[n.id];
    if (at) pos.set(n.id, { x: at[0] * frame.w, y: at[1] * frame.h });
  }
  for (const n of graph.nodes) {
    if (pos.has(n.id)) continue;
    const anchorId = (next.get(n.id) ?? []).find((m) => pos.has(m)) ?? (home.get(n.id) as string);
    const base = pos.get(anchorId) as { x: number; y: number };
    const r = rOf(n);
    let spot = { x: base.x + 60, y: base.y };
    for (let k = 0; k < 72; k++) {
      const ang = k * 2.4;
      const rad = 55 + Math.floor(k / 12) * 22;
      const cand = {
        x: Math.min(frame.w - r - 8, Math.max(r + 8, base.x + Math.cos(ang) * rad)),
        y: Math.min(frame.h - r - 8, Math.max(r + 8, base.y + Math.sin(ang) * rad)),
      };
      spot = cand;
      let clear = true;
      for (const [id, q] of pos)
        if (Math.hypot(q.x - cand.x, q.y - cand.y) < rOf(nodesById.get(id) as WorkNode) + r + 56)
          clear = false;
      if (clear) break;
    }
    pos.set(n.id, spot);
  }

  const edgeGeom = graph.edges.map((e, i) => {
    const a = pos.get(e.source) as { x: number; y: number };
    const b = pos.get(e.target) as { x: number; y: number };
    const ra = rOf(nodesById.get(e.source) as WorkNode);
    const rb = rOf(nodesById.get(e.target) as WorkNode);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const sx = a.x + ux * (ra + 2);
    const sy = a.y + uy * (ra + 2);
    const ex = b.x - ux * (rb + 2);
    const ey = b.y - uy * (rb + 2);
    const bend = len * 0.12 * (i % 2 ? 1 : -1);
    const qx = (sx + ex) / 2 - uy * bend;
    const qy = (sy + ey) / 2 + ux * bend;
    return { sx, sy, qx, qy, ex, ey };
  });
  /** Points along each wire, used to keep labels off the wires. */
  const wirePoints = edgeGeom.map((g) =>
    Array.from({ length: 17 }, (_, k) => {
      const t = k / 16;
      const u = 1 - t;
      return {
        x: u * u * g.sx + 2 * u * t * g.qx + t * t * g.ex,
        y: u * u * g.sy + 2 * u * t * g.qy + t * t * g.ey,
      };
    }),
  );

  // Labels: threads first, then by ring. Each tries the sides of its own dot, preferring the outward one.
  const order = [...graph.nodes].sort(
    (a, b) =>
      (ring.get(a.id) ?? 9) - (ring.get(b.id) ?? 9) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  const labelAll = () => {
    const discBoxes = new Map<string, Box>();
    for (const n of graph.nodes) {
      const p = pos.get(n.id) as { x: number; y: number };
      const r = rOf(n) + (n.kind === "thread" ? 8 : 0);
      discBoxes.set(n.id, { x0: p.x - r, y0: p.y - r, x1: p.x + r, y1: p.y + r });
    }
    let penalty = 0;
    const placedBoxes = new Map<string, Box>();
    const labels = new Map<
      string,
      {
        lines: string[];
        fontSize: number;
        lx: number;
        ly: number;
        anchor: HeroNode["anchor"];
        box: Box;
      }
    >();
    const maxWidth = narrow ? 104 : 0;
    for (const n of order) {
      const p = pos.get(n.id) as { x: number; y: number };
      const display = n.kind === "thread";
      const fontSize = display ? FONT.thread : FONT.other;
      const lines = wrapLabel(n.label, fontSize, display, display && !narrow ? 0 : maxWidth);
      const w = Math.max(...lines.map((l) => textWidth(l, fontSize, display)));
      const h = lines.length * fontSize * LINE;
      const r = rOf(n) + (display ? 8 : 0);
      const h0 = pos.get(home.get(n.id) as string) as { x: number; y: number };
      const out = Math.atan2(p.y - h0.y, p.x - h0.x);
      const side = (dir: "r" | "l" | "b" | "a", gap: number) => {
        const g = r + gap;
        switch (dir) {
          case "r":
            return {
              dist: gap,
              anchor: "start" as const,
              lx: p.x + g,
              box: { x0: p.x + g, y0: p.y - h / 2, x1: p.x + g + w, y1: p.y + h / 2 },
            };
          case "l":
            return {
              dist: gap,
              anchor: "end" as const,
              lx: p.x - g,
              box: { x0: p.x - g - w, y0: p.y - h / 2, x1: p.x - g, y1: p.y + h / 2 },
            };
          case "b":
            return {
              dist: gap,
              anchor: "middle" as const,
              lx: p.x,
              box: { x0: p.x - w / 2, y0: p.y + g, x1: p.x + w / 2, y1: p.y + g + h },
            };
          default:
            return {
              dist: gap,
              anchor: "middle" as const,
              lx: p.x,
              box: { x0: p.x - w / 2, y0: p.y - g - h, x1: p.x + w / 2, y1: p.y - g },
            };
        }
      };
      const dirs: ("r" | "l" | "b" | "a")[] = display
        ? ["a", "b", "r", "l"]
        : [
            Math.cos(out) >= 0 ? "r" : "l",
            Math.sin(out) >= 0 ? "b" : "a",
            Math.cos(out) >= 0 ? "l" : "r",
            Math.sin(out) >= 0 ? "a" : "b",
          ];
      const candidates = [4, 8, 14, 22].flatMap((gap) => dirs.map((d) => side(d, gap)));
      const score = (c: ReturnType<typeof side>) => {
        let bad = 0;
        const b = pad(c.box, 2);
        if (b.x0 < 2 || b.y0 < 2 || b.x1 > frame.w - 2 || b.y1 > frame.h - 2) bad += 1000;
        for (const [id, d] of discBoxes)
          if (id !== n.id && hit(pad(c.box, LABEL_GAP), d)) bad += 100;
        for (const o of placedBoxes.values())
          if (hit(pad(c.box, LABEL_GAP / 2), pad(o, LABEL_GAP / 2))) bad += 100;
        for (const w of wirePoints)
          if (w.some((q) => q.x > b.x0 && q.x < b.x1 && q.y > b.y0 && q.y < b.y1)) bad += 12;
        return bad + c.dist * 0.05;
      };
      let best = candidates[0];
      let bestScore = Number.POSITIVE_INFINITY;
      for (const c of candidates) {
        const s = score(c);
        if (s < bestScore) {
          best = c;
          bestScore = s;
        }
        if (s === 0) break;
      }
      const ly = best.box.y0 + fontSize * 0.95;
      placedBoxes.set(n.id, best.box);
      penalty += bestScore;
      labels.set(n.id, {
        lines,
        fontSize,
        lx: round(best.lx),
        ly: round(ly),
        anchor: best.anchor,
        box: best.box,
      });
    }
    return { labels, penalty };
  };

  const { labels } = labelAll();

  const nodes: HeroNode[] = graph.nodes.map((n) => {
    const p = pos.get(n.id) as { x: number; y: number };
    const l = labels.get(n.id) as NonNullable<ReturnType<typeof labels.get>>;
    return {
      ...n,
      x: round(p.x),
      y: round(p.y),
      r: rOf(n),
      community: opts.structure?.nodes.find((m) => m.id === n.id)?.community ?? 0,
      degree: degreeOf.get(n.id) ?? 0,
      home: home.get(n.id) as string,
      ring: ring.get(n.id) ?? 9,
      ...l,
    };
  });

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges: HeroEdge[] = graph.edges.map((e, i) => {
    const g = edgeGeom[i];
    return {
      ...e,
      d: `M${round(g.sx)} ${round(g.sy)}Q${round(g.qx)} ${round(g.qy)} ${round(g.ex)} ${round(g.ey)}`,
      cross: (byId.get(e.source) as HeroNode).home !== (byId.get(e.target) as HeroNode).home,
    };
  });
  return { nodes, edges };
}

/** Convex hull (monotone chain) of a cluster's dot centres; the page strokes it wide to draw a territory. */
export function hullPath(points: { x: number; y: number }[]): string {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (pts.length === 0) return "";
  if (pts.length < 3) {
    const [a, b = a] = pts;
    return `M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}Z`;
  }
  const cross = (
    o: { x: number; y: number },
    a: { x: number; y: number },
    b: { x: number; y: number },
  ) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: typeof pts = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0)
      lower.pop();
    lower.push(p);
  }
  const upper: typeof pts = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0)
      upper.pop();
    upper.push(p);
  }
  const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  return `${hull.map((p, i) => `${i ? "L" : "M"}${round(p.x)} ${round(p.y)}`).join("")}Z`;
}
