// Work graph entrance (Web Animations API, no library): threads, then methods, then the wires drawing, then
// papers and patents, then labels, in about 2.7 s, once, when the figure is first in view. Every animation
// ends in the element's own styles (no fill after the end), so the final state is the static graph.
// Pointer or keyboard interaction and printing finish it at once; a second call does nothing.
import { canMove } from "./motion";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

type Kind = "thread" | "method" | "paper" | "patent";

function q<T extends Element>(root: ParentNode, sel: string): T[] {
  return Array.from(root.querySelectorAll<T>(sel));
}

const spread = (i: number, n: number, window: number) => (n > 1 ? (i / (n - 1)) * window : 0);

/** Builds the animations for one svg, paused at time zero (their backwards fill holds the start state). */
function build(svg: SVGSVGElement): Animation[] {
  const out: Animation[] = [];
  const add = (el: Element, keyframes: Keyframe[], delay: number, duration: number) => {
    const a = el.animate(keyframes, { delay, duration, easing: EASE, fill: "backwards" });
    a.pause();
    out.push(a);
  };
  const fade: Keyframe[] = [{ opacity: 0 }, {}];
  const pop: Keyframe[] = [{ opacity: 0, transform: "scale(0.6)" }, {}];
  const byKind = (k: Kind) => q<SVGAElement>(svg, `.hg-node.k-${k}`);
  const dots = (n: Element) => q(n, ".hg-dot, .hg-halo");

  for (const el of q(svg, ".hg-land")) add(el, fade, 0, 700);

  const threads = byKind("thread");
  threads.forEach((n, i) => {
    for (const d of dots(n)) add(d, pop, 100 + i * 140, 500);
    for (const l of q(n, ".hg-label")) add(l, fade, 500 + i * 140, 400);
  });

  const methods = byKind("method");
  methods.forEach((n, i) => {
    for (const d of dots(n)) add(d, pop, 600 + spread(i, methods.length, 450), 380);
    for (const l of q(n, ".hg-label")) add(l, fade, 1250 + spread(i, methods.length, 300), 400);
  });

  const edges = q<SVGPathElement>(svg, ".hg-edge");
  edges.forEach((e, i) => {
    const t = 1000 + spread(i, edges.length, 900);
    if (e.classList.contains("hg-cross")) {
      add(e, fade, t, 500); // dashed wires fade: a dash offset would break their pattern
    } else {
      // pathLength 1 makes one dash exactly as long as the wire; it only affects dash maths.
      e.setAttribute("pathLength", "1");
      add(
        e,
        [
          { strokeDasharray: "1", strokeDashoffset: 1 },
          { strokeDasharray: "1", strokeDashoffset: 0 },
        ],
        t,
        600,
      );
    }
  });

  const rest = [...byKind("paper"), ...byKind("patent")];
  rest.forEach((n, i) => {
    for (const d of dots(n)) add(d, pop, 1700 + spread(i, rest.length, 500), 380);
    for (const l of q(n, ".hg-label")) add(l, fade, 2150 + spread(i, rest.length, 250), 400);
  });
  return out;
}

/** Plays the entrance for one figure the first time it is in view. */
export function playGraphEntrance(figure: HTMLElement): void {
  const svgs = q<SVGSVGElement>(figure, "[data-hg]");
  // data-hg-run releases the CSS hold (motion.css) that keeps the graph hidden until this script has run.
  const release = () => {
    for (const s of svgs) s.setAttribute("data-hg-run", "");
  };
  if (figure.dataset.hgDone !== undefined || !canMove() || typeof figure.animate !== "function") {
    release();
    return;
  }
  figure.dataset.hgDone = "";
  const svg = svgs.find((s) => s.getClientRects().length > 0) ?? svgs[0];
  if (!svg) return;
  const anims = build(svg);
  release();
  const finishAll = () => {
    for (const a of anims) {
      try {
        a.finish();
      } catch {
        a.cancel();
      }
    }
  };
  figure.addEventListener("pointerenter", finishAll, { once: true });
  figure.addEventListener("focusin", finishAll, { once: true });
  addEventListener("beforeprint", finishAll, { once: true });

  const play = () => {
    for (const a of anims) a.play();
  };
  const rect = figure.getBoundingClientRect();
  if (rect.top < innerHeight * 0.85 && rect.bottom > 0) {
    play();
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting || e.boundingClientRect.bottom < 0)) return;
      io.disconnect();
      play();
    },
    { threshold: 0.25 },
  );
  io.observe(figure);
}
