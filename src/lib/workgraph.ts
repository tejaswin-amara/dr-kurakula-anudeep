// The work map on the home page: everything Dr. Anudeep has done, as one connected graph.
// Papers and patents come from the data files (hidden papers stay hidden); the rest and the
// connections are curated from the thesis and CV. The layout is computed at build time with
// d3-force and a seeded random source, so the page ships a static SVG and no layout code.
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import patentsJson from "../data/patents.json";
import publicationsJson from "../data/publications.json";

type NodeKind = "thread" | "method" | "paper" | "patent";

export interface WorkNode {
  id: string;
  kind: NodeKind;
  /** Short label drawn on the map (26 characters at most). */
  label: string;
  /** Full accessible name: what this item is. */
  name: string;
  href: string;
  /** Shown on the phone map too. */
  core?: boolean;
}
export interface WorkEdge {
  source: string;
  target: string;
}
interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface PlacedNode extends WorkNode {
  x: number;
  y: number;
  r: number;
  /** Label anchor point and alignment, chosen at build time so labels do not collide. */
  lx: number;
  ly: number;
  anchor: "start" | "middle" | "end";
  /** The label split into lines (one line on the wide map; phone labels may wrap). */
  lines: string[];
  labelBox: Box;
  /** Graph distance from the nearest research thread (threads are ring 0): the order nodes switch on. */
  ring: number;
  /** A short line from the dot to a label that sits away from it. */
  leader?: { x1: number; y1: number; x2: number; y2: number };
}
export interface PlacedEdge extends WorkEdge {
  /** Drawn from `source` (the end nearer a thread) to `target`, so a wire grows outward. */
  d: string;
  /** Ring of the source end: when the wire starts to draw. */
  from: number;
  /** Ring of the target end: when the node it reaches switches on. */
  to: number;
}

/** What the graph needs from the content collections (the page passes getCollection data). */
export interface PublicationInput {
  id: string;
  title: string;
  venue: string;
  year: number;
  status: string;
  listed?: boolean;
}
export interface PatentInput {
  id: string;
  title: string;
  status: string;
  year: number;
  grantYear?: number;
}

const RADIUS: Record<NodeKind, number> = {
  thread: 22,
  method: 10,
  patent: 10,
  paper: 7,
};
/** The phone map has fewer, larger nodes. */
const RADIUS_NARROW: Partial<Record<NodeKind, number>> = { thread: 24, method: 15 };

/** Short map labels for publications, by id. A listed publication without one fails the tests. */
const PAPER_LABEL: Record<string, string> = {
  "ajse-2026-frl": "AJSE 2026",
  "wiley-est-2026-ddpg": "Energy Storage 2026",
  "wiley-ente-2026-review": "Energy Technology 2026",
  "surrogate-rl-g2v-v2g-2026": "Under review",
  "springer-icdsa-2026-rocasin": "ICDSA 2026, best paper",
  "ieee-ic3-2025-soc": "IEEE IC3 2025",
  "ieee-icefeet-2024-pcc": "ICEFEET 2024, best paper",
  "ijr-2020-irrigation": "IJR 2020",
  "jes-2019-theft": "JES 2019",
};

const HESS = "/research/hess-protection";
const TWIN = "/research/component-digital-twin";
const IOT = "/research/embedded-iot";

const CURATED: WorkNode[] = [
  {
    id: "thread:hess",
    kind: "thread",
    label: "HESS protection",
    name: "Research thread: intelligent protection of battery–supercapacitor storage (Ph.D. thesis)",
    href: HESS,
  },
  {
    id: "thread:twin",
    kind: "thread",
    label: "Component Digital Twin",
    name: "Research thread: a component Digital Twin for a protective casing",
    href: TWIN,
  },
  {
    id: "thread:iot",
    kind: "thread",
    label: "Embedded systems and IoT",
    name: "Research thread: embedded platforms, edge intelligence and energy harvesting",
    href: IOT,
  },
  {
    id: "method:ch3",
    kind: "method",
    label: "Power coordination",
    name: "Thesis Chapter 3: static power coordination",
    href: `${HESS}#ch3`,
  },
  {
    id: "method:ch4",
    kind: "method",
    label: "Fuzzy-RL control",
    name: "Thesis Chapter 4: Fuzzy Reinforcement Learning control",
    href: `${HESS}#ch4`,
  },
  {
    id: "method:ch5",
    kind: "method",
    label: "CC-CV charging",
    name: "Thesis Chapter 5: sequential CC-CV charging",
    href: `${HESS}#ch5`,
  },
  {
    id: "method:ch6",
    kind: "method",
    label: "G2V, V2G and PV",
    name: "Thesis Chapter 6: unified grid, traction and PV control",
    href: `${HESS}#ch6`,
  },
  {
    id: "method:hil",
    kind: "method",
    label: "dSPACE HIL rig",
    name: "Hardware-in-the-loop validation on a dSPACE RTI 1202 MicroLabBox",
    href: `${HESS}#validation`,
    core: true,
  },
  {
    id: "method:dma",
    kind: "method",
    label: "Mechanical analysis (DMA)",
    name: "Dynamic mechanical analysis of ROCASIN rubber from −140 °C to 100 °C",
    href: `${TWIN}#benchmark`,
  },
  {
    id: "method:rl",
    kind: "method",
    label: "Reinforcement learning",
    name: "Reinforcement learning controllers: Fuzzy-RL, DDPG and surrogate RL",
    href: `${HESS}#ch4`,
    core: true,
  },
  {
    id: "method:esp32",
    kind: "method",
    label: "ESP32 and ThingSpeak",
    name: "ESP32 hardware validation with the ThingSpeak cloud platform",
    href: `${HESS}#ch6`,
  },
  {
    id: "method:health",
    kind: "method",
    label: "Health index",
    name: "Safe, Caution and Danger health index with twin synchronisation",
    href: `${TWIN}#health`,
  },
  {
    id: "method:ml",
    kind: "method",
    label: "Regression benchmark",
    name: "Eight regression models compared, from linear regression to Random Forest",
    href: `${TWIN}#benchmark`,
    core: true,
  },
  {
    id: "method:sensing",
    kind: "method",
    label: "Multi-sensor acquisition",
    name: "Multi-sensor acquisition on Raspberry Pi, STM32, Arduino and ESP32 in Embedded C",
    href: `${IOT}#drdo`,
    core: true,
  },
  {
    id: "method:rpi",
    kind: "method",
    label: "Raspberry Pi and GSM",
    name: "Intelligent irrigation monitoring with Raspberry Pi, GSM and Python",
    href: `${IOT}#prototypes`,
  },
];

const CURATED_EDGES: [string, string][] = [
  ["thread:hess", "method:ch3"],
  ["thread:hess", "method:ch4"],
  ["thread:hess", "method:ch5"],
  ["thread:hess", "method:ch6"],
  ["thread:hess", "thread:twin"],
  ["thread:hess", "pub:wiley-ente-2026-review"],
  ["method:ch3", "pub:ieee-icefeet-2024-pcc"],
  ["method:ch3", "method:hil"],
  ["method:ch4", "method:rl"],
  ["method:ch4", "pub:ajse-2026-frl"],
  ["method:ch4", "method:hil"],
  ["method:ch5", "pub:ieee-ic3-2025-soc"],
  ["method:ch5", "method:hil"],
  ["method:ch6", "method:rl"],
  ["method:ch6", "method:esp32"],
  ["method:ch6", "pub:surrogate-rl-g2v-v2g-2026"],
  ["method:ch6", "patent:patent-pv-hess-2026"],
  ["method:rl", "pub:wiley-est-2026-ddpg"],
  ["thread:twin", "method:dma"],
  ["thread:twin", "method:ml"],
  ["thread:twin", "method:health"],
  ["thread:twin", "patent:patent-digital-twin-2022"],
  ["method:dma", "method:ml"],
  ["method:ml", "pub:springer-icdsa-2026-rocasin"],
  ["method:health", "pub:springer-icdsa-2026-rocasin"],
  ["thread:iot", "method:sensing"],
  ["thread:iot", "method:esp32"],
  ["thread:iot", "method:rpi"],
  ["thread:iot", "method:ml"],
  ["method:sensing", "patent:patent-digital-twin-2022"],
  ["method:rpi", "pub:ijr-2020-irrigation"],
  ["thread:iot", "pub:jes-2019-theft"],
];

export function buildWorkGraph(data?: {
  publications: PublicationInput[];
  patents: PatentInput[];
}): {
  nodes: WorkNode[];
  edges: WorkEdge[];
} {
  const publications: PublicationInput[] = data?.publications ?? publicationsJson;
  const patents: PatentInput[] = data?.patents ?? patentsJson;
  const papers: WorkNode[] = publications
    .filter((p) => p.listed !== false)
    .map((p) => {
      const label = PAPER_LABEL[p.id];
      if (!label) throw new Error(`workgraph: add a map label for publication ${p.id}`);
      return {
        id: `pub:${p.id}`,
        kind: "paper" as const,
        label,
        name: `Paper: ${p.title}. ${p.venue}, ${p.year}${p.status === "published" ? "" : `, ${p.status.replace("-", " ")}`}`,
        href: `/publications#pub-${p.id}`,
      };
    });
  const patentNodes: WorkNode[] = patents.map((p) => {
    const granted = p.status === "granted";
    const when = granted && p.grantYear ? `granted ${p.grantYear}` : `filed ${p.year}`;
    return {
      id: `patent:${p.id}`,
      kind: "patent" as const,
      label: `Patent ${when}`,
      name: `Patent, ${when}${granted && p.grantYear ? `, filed ${p.year}` : ""}: ${p.title}`,
      href: "/publications#patents-heading",
    };
  });
  // Sorted by id so the layout does not depend on the order the content collections return entries in
  // (the page and the tests must lay out the same graph).
  const byId = (a: WorkNode, b: WorkNode) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const nodes = [...CURATED, ...papers.sort(byId), ...patentNodes.sort(byId)];
  const ids = new Set(nodes.map((n) => n.id));
  // An edge to a hidden paper simply drops out.
  const edges = CURATED_EDGES.filter(([a, b]) => ids.has(a) && ids.has(b)).map(
    ([source, target]) => ({ source, target }),
  );
  return { nodes, edges };
}

/** The graph reduced to threads and four core methods, for the phone map. */
export function narrowGraph(graph: { nodes: WorkNode[]; edges: WorkEdge[] }): {
  nodes: WorkNode[];
  edges: WorkEdge[];
} {
  const keep = new Set(graph.nodes.filter((n) => n.kind === "thread" || n.core).map((n) => n.id));
  const edges = graph.edges.filter((e) => keep.has(e.source) && keep.has(e.target));
  // A core method reached only through a hidden method is wired straight to that method's thread.
  const near = (id: string) =>
    graph.edges.flatMap((e) => (e.source === id ? [e.target] : e.target === id ? [e.source] : []));
  for (const n of graph.nodes) {
    if (!n.core || edges.some((e) => e.source === n.id || e.target === n.id)) continue;
    const thread = near(n.id)
      .flatMap((m) => [m, ...near(m)])
      .find((id) => id.startsWith("thread:"));
    if (thread) edges.push({ source: thread, target: n.id });
  }
  return { nodes: graph.nodes.filter((n) => keep.has(n.id)), edges };
}

/**
 * Signal rings: graph distance (breadth-first) from the three thread nodes, which are ring 0.
 * The work map switches nodes on ring by ring and draws each wire outward from its nearer end.
 * A node the threads cannot reach (the tests forbid it) goes in the ring after the last.
 */
export function signalRings(graph: { nodes: WorkNode[]; edges: WorkEdge[] }): Map<string, number> {
  const next = new Map<string, string[]>(graph.nodes.map((n) => [n.id, []]));
  for (const e of graph.edges) {
    next.get(e.source)?.push(e.target);
    next.get(e.target)?.push(e.source);
  }
  const ring = new Map<string, number>();
  let front = graph.nodes.filter((n) => n.kind === "thread").map((n) => n.id);
  for (const id of front) ring.set(id, 0);
  for (let r = 1; front.length; r++) {
    const out: string[] = [];
    for (const id of front)
      for (const m of next.get(id) ?? []) {
        if (ring.has(m)) continue;
        ring.set(m, r);
        out.push(m);
      }
    front = out;
  }
  const last = Math.max(0, ...ring.values());
  for (const n of graph.nodes) if (!ring.has(n.id)) ring.set(n.id, last + 1);
  return ring;
}

/** For each node, the short labels of what it connects to (a text version of the wires). */
export function connectionsOf(graph: {
  nodes: WorkNode[];
  edges: WorkEdge[];
}): Map<string, string[]> {
  const label = new Map(graph.nodes.map((n) => [n.id, n.label]));
  const out = new Map<string, string[]>(graph.nodes.map((n) => [n.id, []]));
  for (const e of graph.edges) {
    out.get(e.source)?.push(label.get(e.target) as string);
    out.get(e.target)?.push(label.get(e.source) as string);
  }
  return out;
}

/** Where each thread sits, as a share of the frame; the forces arrange everything else.
 *  Chosen by searching positions for the fewest labels over wires and crossing wires (tests check). */
const ANCHOR: Record<string, [number, number]> = {
  "thread:hess": [0.38, 0.5],
  "thread:twin": [0.75, 0.26],
  "thread:iot": [0.54, 0.84],
};
const ANCHOR_NARROW: Record<string, [number, number]> = {
  "thread:hess": [0.36, 0.48],
  "thread:twin": [0.68, 0.13],
  "thread:iot": [0.64, 0.82],
};

/** The map frames in SVG units. The wide frame is drawn at about 640 px (scale 0.96 or more), so labels stay at 13 px or more. */
export const FRAME_WIDE = { w: 660, h: 528 } as const;
export const FRAME_NARROW = { w: 280, h: 450 } as const;

export interface Look {
  /** Font sizes in SVG units. */
  textSize: number;
  threadSize: number;
  /** Wrap labels wider than this (SVG units); 0 never wraps. */
  maxWidth: number;
}
export const LOOK_WIDE: Look = { textSize: 14.5, threadSize: 17.5, maxWidth: 0 };
export const LOOK_NARROW: Look = { textSize: 14, threadSize: 17, maxWidth: 118 };

/** Character widths in em for Geist (weight 500) and Fraunces (weight 600). Anything else uses the default. */
const GEIST: Record<string, number> = {
  i: 0.25,
  l: 0.25,
  j: 0.27,
  t: 0.37,
  f: 0.35,
  r: 0.4,
  I: 0.3,
  " ": 0.27,
  ".": 0.27,
  ",": 0.27,
  "-": 0.42,
  "–": 0.58,
  m: 0.9,
  w: 0.8,
  W: 0.96,
  M: 0.88,
  "0": 0.62,
  "1": 0.62,
  "2": 0.62,
  "3": 0.62,
  "4": 0.62,
  "5": 0.62,
  "6": 0.62,
  "7": 0.62,
  "8": 0.62,
  "9": 0.62,
};
const FRAUNCES: Record<string, number> = {
  i: 0.31,
  l: 0.31,
  j: 0.31,
  t: 0.4,
  f: 0.4,
  r: 0.46,
  I: 0.4,
  " ": 0.25,
  ".": 0.28,
  ",": 0.28,
  m: 0.98,
  w: 0.88,
  W: 1.08,
  M: 0.98,
  "0": 0.6,
  "1": 0.6,
  "2": 0.6,
  "3": 0.6,
  "4": 0.6,
  "5": 0.6,
  "6": 0.6,
  "7": 0.6,
  "8": 0.6,
  "9": 0.6,
};
/** A conservative width for a label: table width plus 6 % for kerning and rendering differences. */
export function textWidth(text: string, size: number, display: boolean): number {
  const table = display ? FRAUNCES : GEIST;
  const fallbackUpper = display ? 0.74 : 0.68;
  const fallbackLower = display ? 0.58 : 0.57;
  let em = 0;
  for (const ch of text) {
    em += table[ch] ?? (ch !== ch.toLowerCase() ? fallbackUpper : fallbackLower);
  }
  return em * size * 1.06;
}

function wrap(text: string, size: number, display: boolean, maxWidth: number): string[] {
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

const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

type Seg = { ax: number; ay: number; bx: number; by: number; ends: [string, string] };
type Pt = { id: string; x: number; y: number };

/** A gentle curve: the control point sits beside the middle of the segment, like a routed wire. */
function bendOf(a: Pt, b: Pt): [number, number] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(26, len * 0.12);
  return [(a.x + b.x) / 2 - (dy / len) * bend, (a.y + b.y) / 2 + (dx / len) * bend];
}

/** Each wire as a short polyline, so labels can be kept off it. */
function wireSegments(nodes: Pt[], edges: WorkEdge[]): Seg[] {
  const at = new Map(nodes.map((n) => [n.id, n]));
  const out: Seg[] = [];
  for (const e of edges) {
    const a = at.get(e.source) as Pt;
    const b = at.get(e.target) as Pt;
    const [cx, cy] = bendOf(a, b);
    let px = a.x;
    let py = a.y;
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const u = 1 - t;
      const x = u * u * a.x + 2 * u * t * cx + t * t * b.x;
      const y = u * u * a.y + 2 * u * t * cy + t * t * b.y;
      out.push({ ax: px, ay: py, bx: x, by: y, ends: [e.source, e.target] });
      px = x;
      py = y;
    }
  }
  return out;
}

/** Whether a segment passes through a box (Liang–Barsky clipping). */
export function segmentHitsBox(s: { ax: number; ay: number; bx: number; by: number }, b: Box) {
  let t0 = 0;
  let t1 = 1;
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  for (const [p, q] of [
    [-dx, s.ax - b.x0],
    [dx, b.x1 - s.ax],
    [-dy, s.ay - b.y0],
    [dy, b.y1 - s.ay],
  ]) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return false;
    }
  }
  return true;
}

type Bare = Omit<PlacedNode, "lx" | "ly" | "anchor" | "labelBox" | "lines" | "leader">;

/**
 * Greedy label placement. Every label counts, including the ones that only show on hover, because
 * pointing at a thread shows its papers' labels together. Candidates run right, left, below, above,
 * then the diagonals, first beside the dot and then further out with a short leader line.
 */
function placeLabels(
  nodes: Bare[],
  width: number,
  height: number,
  look: Look,
  wires: Seg[],
): PlacedNode[] {
  const order: NodeKind[] = ["thread", "method", "patent", "paper"];
  const sorted = [...nodes].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  const nodeBoxes = nodes.map((n) => ({
    id: n.id,
    x0: n.x - n.r - (n.kind === "thread" ? 9 : 3),
    y0: n.y - n.r - (n.kind === "thread" ? 9 : 3),
    x1: n.x + n.r + (n.kind === "thread" ? 9 : 3),
    y1: n.y + n.r + (n.kind === "thread" ? 9 : 3),
  }));
  const taken: Box[] = [];
  const out = new Map<string, PlacedNode>();
  const inFrame = (b: Box) => b.x0 >= 0 && b.x1 <= width && b.y0 >= 0 && b.y1 <= height;
  // Two labels keep clear air between them, more above and below than sideways, so neighbours
  // never read as one two-line caption.
  const GAP_X = 6;
  const GAP_Y = 9;
  const near = (a: Box, b: Box) =>
    a.x0 < b.x1 + GAP_X && b.x0 < a.x1 + GAP_X && a.y0 < b.y1 + GAP_Y && b.y0 < a.y1 + GAP_Y;
  const gapTo = (b: Box, x: number, y: number) =>
    Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
  const score = (n: Bare, b: Box, far: number) => {
    const shown = n.kind !== "paper";
    // A wire through a label hurts most on labels that show at rest (hover labels only matter lit).
    const wireHits = wires.reduce(
      (sum, w) =>
        segmentHitsBox(w, b) ? sum + (w.ends.includes(n.id) ? 1 : 4) * (shown ? 1 : 0.25) : sum,
      0,
    );
    // The label should be nearest to its own node.
    const own = gapTo(b, n.x, n.y);
    const mixedUp = nodes.some((o) => o.id !== n.id && gapTo(b, o.x, o.y) < own + 4) ? 60 : 0;
    return (
      (inFrame(b) ? 0 : 1000) +
      taken.filter((t) => near(t, b)).length * 200 +
      nodeBoxes.filter((nb) => nb.id !== n.id && overlaps(nb, b)).length * 200 +
      wireHits +
      mixedUp +
      far * 0.2
    );
  };

  for (const n of sorted) {
    const display = n.kind === "thread";
    const size = display ? look.threadSize : look.textSize;
    const lines = wrap(n.label, size, display, look.maxWidth);
    const lineH = size * 1.15;
    const w = Math.max(...lines.map((l) => textWidth(l, size, display))) + 4;
    const h = lines.length * lineH;
    type Cand = { lx: number; ly: number; anchor: PlacedNode["anchor"]; box: Box; far: number };
    const cands: Cand[] = [];
    for (const far of [0, 14, 30, 48]) {
      const g = 7 + far + (look.maxWidth ? 5 : 0);
      const rr = n.r + g;
      const d = rr * 0.72;
      const at = (x0: number, y0: number, anchor: PlacedNode["anchor"]): Cand => ({
        box: { x0, y0, x1: x0 + w, y1: y0 + h },
        lx: anchor === "start" ? x0 : anchor === "end" ? x0 + w : x0 + w / 2,
        ly: y0 + size * 0.8,
        anchor,
        far,
      });
      cands.push(
        at(n.x + rr, n.y - h / 2, "start"),
        at(n.x - rr - w, n.y - h / 2, "end"),
        at(n.x - w / 2, n.y + rr, "middle"),
        at(n.x - w / 2, n.y - rr - h, "middle"),
        at(n.x + d, n.y + d, "start"),
        at(n.x - d - w, n.y + d, "end"),
        at(n.x + d, n.y - d - h, "start"),
        at(n.x - d - w, n.y - d - h, "end"),
      );
    }
    let pick = cands[0];
    let best = Number.POSITIVE_INFINITY;
    for (const c of cands) {
      const sc = score(n, c.box, c.far);
      if (sc < best) {
        best = sc;
        pick = c;
      }
    }
    taken.push(pick.box);
    let leader: PlacedNode["leader"];
    if (pick.far > 0) {
      const tx = Math.min(pick.box.x1, Math.max(pick.box.x0, n.x));
      const ty = Math.min(pick.box.y1, Math.max(pick.box.y0, n.y));
      const len = Math.hypot(tx - n.x, ty - n.y) || 1;
      const ux = (tx - n.x) / len;
      const uy = (ty - n.y) / len;
      const gapEnd = 2;
      leader = {
        x1: Math.round((n.x + ux * (n.r + 2)) * 10) / 10,
        y1: Math.round((n.y + uy * (n.r + 2)) * 10) / 10,
        x2: Math.round((tx - ux * gapEnd) * 10) / 10,
        y2: Math.round((ty - uy * gapEnd) * 10) / 10,
      };
    }
    out.set(n.id, {
      ...n,
      lx: Math.round(pick.lx * 10) / 10,
      ly: Math.round(pick.ly * 10) / 10,
      anchor: pick.anchor,
      lines,
      labelBox: pick.box,
      ...(leader ? { leader } : {}),
    });
  }
  return nodes.map((n) => out.get(n.id) as PlacedNode);
}

/** Turn of the starting circle for unanchored nodes, chosen so that no labels collide (tests check). */
const START_TURN = 0.35;
const START_TURN_NARROW = 0.35;

export function layoutWorkGraph(
  graph: { nodes: WorkNode[]; edges: WorkEdge[] },
  width: number,
  height: number,
  opts: { narrow?: boolean; turn?: number; anchors?: Record<string, [number, number]> } = {},
): { nodes: PlacedNode[]; edges: PlacedEdge[] } {
  type SimNode = WorkNode & { r: number } & SimulationNodeDatum;
  const narrow = opts.narrow === true;
  const look = narrow ? LOOK_NARROW : LOOK_WIDE;
  const anchors = opts.anchors ?? (narrow ? ANCHOR_NARROW : ANCHOR);
  const pad = 12;
  const nodes: SimNode[] = graph.nodes.map((n, i) => {
    const anchor = anchors[n.id];
    const angle =
      (i / graph.nodes.length + (opts.turn ?? (narrow ? START_TURN_NARROW : START_TURN))) *
      Math.PI *
      2;
    return {
      ...n,
      r: (narrow && RADIUS_NARROW[n.kind]) || RADIUS[n.kind],
      x: anchor ? anchor[0] * width : width / 2 + Math.cos(angle) * width * 0.3,
      y: anchor ? anchor[1] * height : height / 2 + Math.sin(angle) * height * 0.3,
      ...(anchor ? { fx: anchor[0] * width, fy: anchor[1] * height } : {}),
    };
  });
  const links: SimulationLinkDatum<SimNode>[] = graph.edges.map((e) => ({
    source: e.source,
    target: e.target,
  }));

  let seed = 7;
  const lcg = () => {
    seed = (1664525 * seed + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const keepInside = () => {
    for (const n of nodes) {
      n.x = Math.min(width - n.r - pad, Math.max(n.r + pad, n.x ?? 0));
      n.y = Math.min(height - n.r - pad, Math.max(n.r + pad, n.y ?? 0));
    }
  };

  const sim = forceSimulation<SimNode>(nodes)
    .randomSource(lcg)
    .force(
      "link",
      forceLink<SimNode, SimulationLinkDatum<SimNode>>(links)
        .id((d) => d.id)
        .distance((l) => {
          const s = l.source as SimNode;
          const t = l.target as SimNode;
          if (narrow) return 96 + s.r + t.r;
          return s.kind === "thread" && t.kind === "thread" ? 230 : 100 + s.r + t.r;
        })
        .strength(0.55),
    )
    .force(
      "charge",
      forceManyBody<SimNode>().strength((d) => (d.kind === "thread" ? -520 : narrow ? -300 : -300)),
    )
    .force(
      "collide",
      forceCollide<SimNode>((d) => d.r + (d.kind === "paper" ? 14 : narrow ? 30 : 30)).iterations(
        3,
      ),
    )
    .force("x", forceX<SimNode>(width / 2).strength(0.03))
    .force("y", forceY<SimNode>(height / 2).strength(0.05))
    .stop();
  for (let i = 0; i < 400; i++) {
    sim.tick();
    keepInside();
  }

  const round = (v: number) => Math.round(v * 10) / 10;
  const rings = signalRings(graph);
  const bare: Bare[] = nodes.map((n) => ({
    ring: rings.get(n.id) as number,
    id: n.id,
    kind: n.kind,
    label: n.label,
    name: n.name,
    href: n.href,
    r: n.r,
    x: round(n.x ?? 0),
    y: round(n.y ?? 0),
  }));
  const placed = placeLabels(bare, width, height, look, wireSegments(bare, graph.edges));
  const at = new Map(placed.map((n) => [n.id, n]));
  const edges: PlacedEdge[] = graph.edges.map((e) => {
    const a = at.get(e.source) as PlacedNode;
    const b = at.get(e.target) as PlacedNode;
    const [bx, by] = bendOf(a, b);
    const cx = round(bx);
    const cy = round(by);
    // The wire is drawn from the end nearer a thread; the curve is the same either way round.
    const flip = b.ring < a.ring;
    const [p, q] = flip ? [b, a] : [a, b];
    return {
      source: p.id,
      target: q.id,
      d: `M${p.x} ${p.y}Q${cx} ${cy} ${q.x} ${q.y}`,
      from: p.ring,
      to: q.ring,
    };
  });
  return { nodes: placed, edges };
}
