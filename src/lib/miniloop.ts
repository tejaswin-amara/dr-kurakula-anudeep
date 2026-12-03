// The looping flow on the "At a glance" figures. Each figure's timeline lights its stages in order
// along the pipeline, sends a signal dash down each arrow, then settles the bars, markers and gauge
// needle. It loops, so a Pause / Play button (WCAG 2.2.2) stops every figure at once; a paused figure
// shows its finished picture. Reduced motion, no JavaScript and automated captures never start it.
import { createTimeline, cubicBezier, stagger, type Timeline } from "animejs";

const STEP = 450; // ms per stage or arrow
const LOOP_GAP = 2600; // ms of rest between cycles
const ENTRANCE = 1000; // ms to leave the one-shot CSS entrance alone
const ease = cubicBezier(0.2, 0.7, 0.2, 1); // same curve as --ease-out

interface Loop {
  tl: Timeline;
  rest: number;
  on: boolean;
  played: boolean;
  start?: number;
}

function build(svg: SVGSVGElement): { tl: Timeline; rest: number } {
  const tl = createTimeline({
    loop: true,
    loopDelay: LOOP_GAP,
    autoplay: false,
    defaults: { ease },
  });
  const seq = svg.querySelectorAll<SVGElement>(".md-block, .mini-pulse");
  seq.forEach((el, k) => {
    if (el.classList.contains("mini-pulse")) {
      tl.add(
        el,
        {
          strokeDashoffset: { from: 0.18, to: -1, ease: "linear" },
          opacity: [0, 1, 0],
          duration: STEP,
        },
        k * STEP,
      );
    } else {
      tl.add(el, { "--lit": [0, 1, 0], duration: STEP * 2 }, k * STEP);
    }
  });
  const settle = Math.round(seq.length * STEP * 0.5);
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

export function initMiniLoop(): void {
  if (started) return; // one set of listeners, however often the script is evaluated
  const button = document.querySelector<HTMLButtonElement>("[data-loop-toggle]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!button || motion.matches || navigator.webdriver || !("IntersectionObserver" in window))
    return;

  started = true;
  const byFigure = new Map<HTMLElement, Loop[]>();
  const all: Loop[] = [];
  let paused = false;

  const show = (l: Loop) => l.tl.pause().seek(l.rest);
  const sync = (l: Loop) => {
    clearTimeout(l.start);
    if (paused || !l.on) return void l.tl.pause();
    l.start = window.setTimeout(
      () => {
        l.played = true;
        l.tl.play();
      },
      l.played ? 0 : ENTRANCE,
    );
  };

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      for (const l of byFigure.get(e.target as HTMLElement) ?? []) {
        l.on = e.isIntersecting;
        sync(l);
      }
    }
  });

  for (const fig of document.querySelectorAll<HTMLElement>(".circuit-item .mini")) {
    const mine = Array.from(fig.querySelectorAll<SVGSVGElement>(".mini-svg"), (svg) => ({
      ...build(svg),
      on: false,
      played: false,
    }));
    byFigure.set(fig, mine);
    all.push(...mine);
    fig.classList.add("ml-on");
    io.observe(fig);
  }
  if (!all.length) {
    started = false;
    return;
  }

  const setLabel = () => {
    button.textContent = paused ? "Play figure animation" : "Pause figure animation";
  };
  button.hidden = false;
  setLabel();
  button.addEventListener("click", () => {
    paused = !paused;
    setLabel();
    for (const l of all) {
      if (paused) {
        clearTimeout(l.start);
        show(l);
      } else sync(l);
    }
  });

  const stopAll = () => {
    paused = true;
    setLabel();
    for (const l of all) {
      clearTimeout(l.start);
      show(l);
    }
  };
  addEventListener("beforeprint", stopAll);
  motion.addEventListener("change", () => {
    if (!motion.matches) return;
    stopAll();
    button.hidden = true;
  });
}
