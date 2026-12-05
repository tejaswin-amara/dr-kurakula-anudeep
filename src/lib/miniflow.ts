// The flow on the "At a glance" figures. Each figure's timeline lights its stages in order along the
// pipeline, sends a signal dash down each arrow, then settles the bars, markers and gauge needle. It
// plays once when the figure comes into view (about 3 s, inside WCAG 2.2.2's 5 s) and again when the
// figure is hovered or focused. It never loops, so it needs no pause control. Reduced motion, no
// JavaScript and automated captures never start it, and every figure rests on its finished picture.
import type { Timeline } from "animejs";

type Anime = typeof import("./anime-lite");

const STEP = 450; // ms per stage or arrow, at most
const BUDGET = 3600; // ms: the whole flow, so lead-in plus flow stays under WCAG 2.2.2's 5 s
const ENTRANCE = 1000; // ms to leave the one-shot CSS entrance alone

interface Flow {
  tl: Timeline;
  rest: number;
}

function build(a: Anime, svg: SVGSVGElement): { tl: Timeline; rest: number } {
  const { createTimeline, cubicBezier, stagger } = a;
  const ease = cubicBezier(0.2, 0.7, 0.2, 1); // same curve as --ease-out
  const tl = createTimeline({ autoplay: false, defaults: { ease } });
  const seq = svg.querySelectorAll<SVGElement>(".md-block, .mini-pulse");
  // a longer pipeline gets a shorter step; the last stage glows for two steps
  const step = Math.min(STEP, Math.floor(BUDGET / (seq.length + 1)));
  seq.forEach((el, k) => {
    if (el.classList.contains("mini-pulse")) {
      tl.add(
        el,
        {
          strokeDashoffset: { from: 0.18, to: -1, ease: "linear" },
          opacity: [0, 1, 0],
          duration: step,
        },
        k * step,
      );
    } else {
      tl.add(el, { "--lit": [0, 1, 0], duration: step * 2 }, k * step);
    }
  });
  const settle = Math.round(seq.length * step * 0.5);
  const marks = (sel: string, props: Record<string, number[]>, each: number) => {
    const els = svg.querySelectorAll(sel);
    if (els.length) tl.add(els, { ...props, duration: 900, delay: stagger(each) }, settle);
  };
  marks(".mini-bar", { scaleX: [0, 1] }, 120);
  marks(".mini-dot, .mini-node", { scale: [0, 1] }, 60);
  marks(".md-needle", { rotate: [-120, 0] }, 0);
  return { tl, rest: tl.iterationDuration };
}

let started = false;

export function initMiniFlow(): void {
  if (started) return; // one set of listeners, however often the script is evaluated
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches || navigator.webdriver || !("IntersectionObserver" in window)) return;
  if (!document.querySelector(".circuit-item .mini")) return;
  started = true;
  // Anime.js (about 48 KB) is fetched only here, for a visitor who will see the flow.
  void import("./anime-lite").then(run);
}

function run(anime: Anime): void {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const byFigure = new Map<HTMLElement, Flow[]>();
  const all: Flow[] = [];
  const rest = (f: Flow) => f.tl.pause().seek(f.rest);
  const play = (flows: Flow[]) => {
    for (const f of flows) f.tl.restart();
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const flows = byFigure.get(e.target as HTMLElement) ?? [];
        window.setTimeout(() => play(flows), ENTRANCE);
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );

  for (const fig of document.querySelectorAll<HTMLElement>(".circuit-item .mini")) {
    const mine: Flow[] = Array.from(fig.querySelectorAll<SVGSVGElement>(".mini-svg"), (svg) =>
      build(anime, svg),
    );
    byFigure.set(fig, mine);
    all.push(...mine);
    fig.classList.add("ml-on");
    for (const f of mine) rest(f); // rest on the finished picture until the first play
    io.observe(fig);
    // Pointing at a figure, or tabbing into it, plays the flow again.
    const item = fig.closest<HTMLElement>(".circuit-item") ?? fig;
    const replay = () => play(mine);
    if (matchMedia("(hover: hover) and (pointer: fine)").matches)
      item.addEventListener("pointerenter", replay);
    item.addEventListener("focusin", replay);
  }
  if (!all.length) {
    started = false;
    return;
  }

  const stopAll = () => {
    for (const f of all) rest(f);
  };
  addEventListener("beforeprint", stopAll);
  motion.addEventListener("change", () => {
    if (motion.matches) stopAll();
  });
}
