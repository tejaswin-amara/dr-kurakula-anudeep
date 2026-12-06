// The scan: the one signature motion (ADR 0011). A 1 px cyan line crosses the home work map once, left
// to right, and every node and wire lights as it passes; the same line crosses each interior page head
// once. On a fine pointer a faint crosshair follows the pointer over the map and lights the nearest node's
// neighbours. CSS and the Web Animations API only; called from motion.ts behind `canMove()`.
//
// Static first. Every animation ends in the element's own styles (fill backwards only, the line is
// removed when it ends), so the finished state is the static SVG. Delays are read from each node's own
// position in the rendered geometry (its translate, over the viewBox width): nothing here knows a layout.

const SWEEP = 1200; // ms for the line across the map
const HEAD = 1100; // ms across a page head
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

type Point = readonly [number, number];

const visibleSvg = (fig: Element) =>
  Array.from(fig.querySelectorAll<SVGSVGElement>("svg.wm-svg")).find(
    (s) => s.getClientRects().length > 0,
  );

function nodePoints(svg: SVGSVGElement): Map<string, Point> {
  const out = new Map<string, Point>();
  for (const n of svg.querySelectorAll<SVGAElement>(".wm-node")) {
    const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(
      n.firstElementChild?.getAttribute("transform") ?? "",
    );
    if (m) out.set(n.dataset.id ?? "", [Number(m[1]), Number(m[2])]);
  }
  return out;
}

/** Lifts the hold on the map (see workmap.css). Always called, whatever else happens. */
export function releaseMap(): void {
  document.querySelector(".workmap")?.setAttribute("data-wm-run", "");
}

/** Plays whatever this page has, once. Called only when `canMove()`. */
export function initScan(): void {
  const fig = document.querySelector<HTMLElement>(".workmap");
  const forced = matchMedia("(forced-colors: active)").matches;
  try {
    if (fig && !forced && typeof fig.animate === "function") {
      sweepMap(fig);
      scopeCursor(fig);
    }
    const head = document.querySelector<HTMLElement>(".page-head");
    if (head && !forced && typeof head.animate === "function") sweepHead(head);
  } catch {
    // a failed sweep leaves the static page, which is complete
  }
  releaseMap();
}

/** Registers the "finish now" cases: printing, and switching to reduced motion mid-run. */
function settleOn(anims: Animation[], extra?: () => void): void {
  const done = () => {
    for (const a of anims) a.finish();
    extra?.();
  };
  addEventListener("beforeprint", done, { once: true });
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  calm.addEventListener("change", () => calm.matches && done(), { once: true });
}

function sweepMap(fig: HTMLElement): void {
  const svg = visibleSvg(fig);
  if (!svg) return;
  const W = svg.viewBox.baseVal.width;
  if (!W) return;
  const pos = nodePoints(svg);
  const at = (x: number) => (Math.min(W, Math.max(0, x)) / W) * SWEEP;
  const anims: Animation[] = [];
  const add = (el: Element, keys: Keyframe[], delay: number, duration: number, easing = EASE) => {
    const a = el.animate(keys, { delay, duration, easing, fill: "backwards" });
    a.pause();
    anims.push(a);
    return a;
  };

  for (const n of svg.querySelectorAll<SVGAElement>(".wm-node")) {
    const t = at(pos.get(n.dataset.id ?? "")?.[0] ?? 0);
    for (const d of n.querySelectorAll(".wm-dot, .wm-halo, .wm-core"))
      add(
        d,
        [{ opacity: 0, transform: "scale(0.6)" }, { transform: "scale(1.3)", offset: 0.35 }, {}],
        t,
        420,
      );
    for (const l of n.querySelectorAll(".wm-label")) add(l, [{ opacity: 0 }, {}], t + 120, 320);
  }
  // A wire is drawn as the line crosses it, from its left end to its right end, in step with the line.
  for (const e of svg.querySelectorAll<SVGElement>(".wm-edge")) {
    const a = pos.get(e.dataset.a ?? "")?.[0] ?? 0;
    const b = pos.get(e.dataset.b ?? "")?.[0] ?? 0;
    const t = at(Math.min(a, b));
    const from = a <= b ? 1 : -1; // the path runs from a to b; a negative offset reveals from its far end
    add(
      e,
      [
        { strokeDasharray: "1", strokeDashoffset: from },
        { strokeDasharray: "1", strokeDashoffset: 0 },
      ],
      t,
      Math.max(120, at(Math.max(a, b)) - t),
      "linear",
    );
  }
  // The readout appears when the line has crossed.
  for (const r of fig.querySelectorAll(".wm-readout")) add(r, [{ opacity: 0 }, {}], SWEEP, 300);

  const frame = fig.getBoundingClientRect();
  const box = svg.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = "wm-scan";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = `left:${box.left - frame.left}px;top:${box.top - frame.top}px;width:${box.width}px;height:${box.height}px`;
  const line = document.createElement("i");
  line.className = "scan-line";
  layer.append(line);
  fig.append(layer);
  const run = line.animate(
    [{ transform: "translateX(0)" }, { transform: `translateX(${box.width}px)` }],
    { duration: SWEEP, easing: "linear" },
  );
  run.pause();
  anims.push(run);
  const drop = () => layer.remove();
  run.finished.then(drop, drop);

  const finish = () => {
    for (const a of anims) a.finish();
  };
  fig.addEventListener("pointerenter", finish, { once: true });
  fig.addEventListener("focusin", finish, { once: true });
  settleOn(anims);
  const play = () => {
    for (const a of anims) a.play();
  };
  const r = fig.getBoundingClientRect();
  if (r.top < innerHeight * 0.85 && r.bottom > 0) play();
  else {
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        play();
      },
      { threshold: 0.25 },
    );
    io.observe(fig);
  }
}

function sweepHead(head: HTMLElement): void {
  const w = head.clientWidth;
  if (!w) return;
  const line = document.createElement("i");
  line.className = "scan-line";
  line.setAttribute("aria-hidden", "true");
  head.append(line);
  const run = line.animate(
    [{ transform: "translateX(0)" }, { transform: `translateX(${w - 1}px)` }],
    { duration: HEAD, easing: "linear" },
  );
  const drop = () => line.remove();
  run.finished.then(drop, drop);
  settleOn([run]);
}

// ---------------------------------------------------------------------------------------------------
// Scope cursor: two faint lines follow the pointer over the map, and the nearest node's neighbours light
// through the map's own neighbour highlight (WorkGraph.astro listens for `wmscope`). The move handler
// only stores the pointer; one animation frame per burst does the rest from numbers measured when the
// pointer entered (or the page scrolled or resized), so it never reads layout. Fine pointer only.

function scopeCursor(fig: HTMLElement): void {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const layer = document.createElement("div");
  layer.className = "wm-scope";
  layer.setAttribute("aria-hidden", "true");
  const v = document.createElement("i");
  const h = document.createElement("i");
  v.className = "v";
  h.className = "h";
  layer.append(v, h);
  fig.append(layer);

  let svg: SVGSVGElement | undefined;
  let nodes: { id: string; x: number; y: number }[] = [];
  let box = { l: 0, t: 0, w: 1, h: 1 };
  let vb = { w: 1, h: 1 };
  let stale = true;
  let active = false;
  let raf = 0;
  let px = 0;
  let py = 0;

  const measure = () => {
    svg = visibleSvg(fig);
    stale = false;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const f = fig.getBoundingClientRect();
    box = { l: r.left, t: r.top, w: r.width || 1, h: r.height || 1 };
    vb = { w: svg.viewBox.baseVal.width || 1, h: svg.viewBox.baseVal.height || 1 };
    layer.style.cssText = `left:${r.left - f.left}px;top:${r.top - f.top}px;width:${r.width}px;height:${r.height}px`;
    nodes = Array.from(nodePoints(svg), ([id, [x, y]]) => ({ id, x, y }));
  };
  const send = (id: string) => svg?.dispatchEvent(new CustomEvent("wmscope", { detail: id }));
  const tick = () => {
    raf = 0;
    if (!active) return;
    if (stale) measure();
    if (!svg) return;
    const x = px - box.l;
    const y = py - box.t;
    const inside = x >= 0 && y >= 0 && x <= box.w && y <= box.h;
    if (!inside) {
      layer.removeAttribute("data-on");
      if (svg.hasAttribute("data-quiet")) send("");
      return;
    }
    layer.setAttribute("data-on", "");
    v.style.transform = `translateX(${x}px)`;
    h.style.transform = `translateY(${y}px)`;
    const vx = (x / box.w) * vb.w;
    const vy = (y / box.h) * vb.h;
    const reach = vb.w * 0.15;
    let best = reach * reach;
    let near = "";
    for (const n of nodes) {
      const d = (n.x - vx) ** 2 + (n.y - vy) ** 2;
      if (d < best) {
        best = d;
        near = n.id;
      }
    }
    const now = svg.getAttribute("data-focus") ?? "";
    if (near && near !== now) send(near);
    else if (!near && svg.hasAttribute("data-quiet")) send("");
  };
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const dirty = () => {
    stale = true;
  };

  fig.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "touch" || calm.matches) return;
    active = true;
    addEventListener("scroll", dirty, { passive: true });
    addEventListener("resize", dirty, { passive: true });
    measure();
    px = e.clientX;
    py = e.clientY;
    queue();
  });
  fig.addEventListener(
    "pointermove",
    (e) => {
      if (!active) return;
      px = e.clientX;
      py = e.clientY;
      queue();
    },
    { passive: true },
  );
  fig.addEventListener("pointerleave", () => {
    active = false;
    removeEventListener("scroll", dirty);
    removeEventListener("resize", dirty);
    cancelAnimationFrame(raf);
    raf = 0;
    layer.removeAttribute("data-on");
    if (svg?.hasAttribute("data-quiet")) send("");
  });
}
