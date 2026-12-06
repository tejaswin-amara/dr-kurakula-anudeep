// Spring physics, in one lazy chunk (ADR 0012). Requested by motion.ts after the page has loaded and gone
// idle, only on a page that has an element that wants it, and only when canMove() allows motion. Nothing
// here is needed to read or use a page: with no JavaScript, under reduced motion, in forced colours, in
// print or in an automated browser the chunk is never requested and every element is in its finished state.
//
// What it does (all of it transform and opacity, on the compositor or one frame loop per interaction):
//  1. The Granted stamp lands on a velocity spring and throws a burst of particles (WAAPI keyframes
//     sampled from a physics step: launch, gravity, drag).
//  2. Fine pointers: patent cards and publication rows tilt and drift toward the pointer on a spring that
//     keeps its velocity, and settle with overshoot when the pointer leaves. Keyboard focus gets a settle.
//  3. Primary buttons press and release on a spring; the release starts from the speed the press had.
//
// Only `spring` (the generator) from motion-dom is imported: it gives the exact damped-spring curve as a
// CSS linear() easing, which the Web Animations API runs. `motion/mini`'s animate would add 3 KB gzip and
// do nothing this file does not already do with element.animate. No inline style attribute is ever written
// as a string: styles are set through CSSOM (element.style) and WAAPI only.
import { spring } from "motion-dom";

interface Spring {
  stiffness: number;
  damping: number;
  mass?: number;
}

const $$ = <T extends Element>(selector: string): T[] =>
  Array.from(document.querySelectorAll<T>(selector));

// ---------------------------------------------------------------------------------------------------
// One-shot springs on the compositor

/** Normalised spring 0 -> 1 with an initial speed (in progress units per second) as a duration plus a CSS linear() easing. */
function curve(cfg: Spring, velocity = 0) {
  const gen = spring({ keyframes: [0, 1], velocity, ...cfg });
  const text = gen.toString(); // "<ms>ms linear(...)"
  const cut = text.indexOf(" ");
  return { gen, duration: Number.parseFloat(text), easing: text.slice(cut + 1) };
}

/** Where a running one-shot spring is (value) and how fast it moves (units per second) at `ms` after its start. */
function sample(gen: ReturnType<typeof spring>, from: number, to: number, ms: number) {
  const at = (t: number) => from + (to - from) * gen.next(Math.max(0, t)).value;
  return { value: at(ms), speed: ((at(ms + 2) - at(ms - 2)) / 4) * 1000 };
}

// ---------------------------------------------------------------------------------------------------
// 1. The Granted stamp

const STAMP_LAND: Spring = { stiffness: 380, damping: 20 }; // damping ratio 0.5: lands, dips to about 0.92, settles in 0.55 s
const PARTICLES = 18;
const BURST_MS = 1000;
const GRAVITY = 760; // px/s2
const DRAG = 2.4; // 1/s
const PALETTE = ["is-cyan", "is-amber"];

/** Small seeded generator (mulberry32): the same stamp always throws the same burst. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Keyframes for one particle: explicit Euler steps of launch speed, gravity and linear drag, sampled every other frame. */
function trajectory(rand: () => number, index: number): Keyframe[] {
  const angle = ((index + (rand() - 0.5) * 0.7) / PARTICLES) * Math.PI * 2;
  const speed = 150 + rand() * 230;
  const size = 0.7 + rand() * 0.9;
  let vx = Math.cos(angle) * speed;
  let vy = Math.sin(angle) * speed - 70; // a little lift: the burst pops up before it falls
  let x = 0;
  let y = 0;
  const dt = 1 / 60;
  const steps = Math.round((BURST_MS / 1000) * 60);
  const frames: Keyframe[] = [];
  for (let n = 0; n <= steps; n++) {
    if (n % 2 === 0 || n === steps) {
      const p = n / steps;
      frames.push({
        offset: p,
        transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${((1 - 0.75 * p) * size).toFixed(3)})`,
        opacity: p < 0.35 ? 1 : Math.max(0, 1 - (p - 0.35) / 0.65),
      });
    }
    const drag = Math.exp(-DRAG * dt);
    vx *= drag;
    vy = vy * drag + GRAVITY * dt;
    x += vx * dt;
    y += vy * dt;
  }
  return frames;
}

const live = new Set<() => void>(); // cleanups of bursts in flight, run on print

/** Throws the burst from the centre of a stamp. The particles live in one aria-hidden box that is removed when the last one lands. */
function burst(stamp: HTMLElement, delay: number): void {
  if (stamp.querySelector(".ph-burst")) return;
  const box = document.createElement("span");
  box.className = "ph-burst";
  box.setAttribute("aria-hidden", "true");
  const rand = seeded(
    Array.from(stamp.closest("article")?.textContent ?? "stamp").reduce(
      (h, c) => (h * 31 + c.charCodeAt(0)) | 0,
      7,
    ),
  );
  const done: Promise<unknown>[] = [];
  const runs: Animation[] = [];
  for (let i = 0; i < PARTICLES; i++) {
    const dot = document.createElement("span");
    dot.className = `ph-p ${PALETTE[i % 2]}`;
    box.append(dot);
    const run = dot.animate(trajectory(rand, i), {
      duration: BURST_MS,
      delay: delay + rand() * 40,
      easing: "linear",
      fill: "backwards",
    });
    runs.push(run);
    done.push(run.finished.catch(() => undefined));
  }
  stamp.append(box);
  const clean = () => {
    live.delete(clean);
    for (const r of runs) r.cancel();
    box.remove();
  };
  live.add(clean);
  void Promise.all(done).then(clean);
}

/** A short recoil as the stamp strikes: scale from 1.14 back to 1 on a spring, so the burst and the stamp read as one hit. */
function recoil(stamp: HTMLElement, delay: number): void {
  const { duration, easing } = curve({ stiffness: 520, damping: 16 }, 0);
  stamp.animate({ scale: [1.14, 1] }, { duration, delay, easing, fill: "backwards" });
}

/** The stamp comes down from 1.5x on a spring that already has speed, touches down at about 120 ms, dips under 1 and settles. */
function land(stamp: HTMLElement): void {
  const from = 1.5;
  const { duration, easing } = curve(STAMP_LAND, -1.5 / (1 - from)); // 1.5 scale units per second toward rest
  const delay = 100;
  stamp.animate({ scale: [from, 1] }, { duration, delay, easing, fill: "backwards" });
  // opacity must not follow the spring (it would dip below 1 as the scale does): its own short ease
  stamp.animate(
    { opacity: [0, 1] },
    { duration: 120, delay, easing: "ease-out", fill: "backwards" },
  );
  burst(stamp, delay + 120); // first touch down
}

function stamps(): void {
  for (const stamp of $$<HTMLElement>(".stamp-granted")) {
    const card = stamp.closest(".cert");
    if (card?.classList.contains("rv-wait")) {
      // Not shown yet: this chunk takes over the landing from the CSS one (ph-own turns that off) once the reveal fires.
      stamp.classList.add("ph-own");
      const mo = new MutationObserver(() => {
        if (!card.classList.contains("rv-in")) return;
        mo.disconnect();
        land(stamp);
      });
      mo.observe(card, { attributes: true, attributeFilter: ["class"] });
    } else {
      // Already on screen when this chunk arrived (the CSS landing has played): strike once, when it is in view.
      const io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io.disconnect();
          recoil(stamp, 0);
          burst(stamp, 0);
        },
        { threshold: 0.6 },
      );
      io.observe(stamp);
    }
  }
  addEventListener("beforeprint", () => {
    for (const clean of Array.from(live)) clean();
  });
}

// ---------------------------------------------------------------------------------------------------
// 2. Tilt and drift with a velocity-keeping spring

const FOLLOW = { k: 300, c: 17 }; // spring constant and damping per unit mass: about 50% damping ratio, about 16% overshoot
const PERSPECTIVE = 900;

interface Body {
  el: HTMLElement;
  /** position: translateX px, translateY px, rotateX deg, rotateY deg */
  p: [number, number, number, number];
  v: [number, number, number, number];
  t: [number, number, number, number];
  box?: DOMRect;
  max: number; // deg
  frame: number;
  last: number;
}

const bodies = new WeakMap<HTMLElement, Body>();
const TILT = ".cert, .pub-card";
const DRIFT = 3; // px at the edge; plus a 2 px lift, so at most 5 px

function bodyOf(el: HTMLElement): Body {
  let b = bodies.get(el);
  if (!b) {
    b = {
      el,
      p: [0, 0, 0, 0],
      v: [0, 0, 0, 0],
      t: [0, 0, 0, 0],
      max: el.matches(".cert") ? 4 : 1.6, // a wide, short row tilts less than a card
      frame: 0,
      last: 0,
    };
    bodies.set(el, b);
  }
  return b;
}

function write(b: Body): void {
  const [x, y, rx, ry] = b.p;
  b.el.style.transform = `perspective(${PERSPECTIVE}px) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
}

function tick(b: Body, now: number): void {
  b.frame = 0;
  let dt = Math.min(0.034, (now - b.last) / 1000);
  b.last = now;
  let rest = true;
  while (dt > 0) {
    const h = Math.min(dt, 1 / 120);
    dt -= h;
    for (let i = 0; i < 4; i++) {
      b.v[i] += (FOLLOW.k * (b.t[i] - b.p[i]) - FOLLOW.c * b.v[i]) * h;
      b.p[i] += b.v[i] * h;
    }
  }
  for (let i = 0; i < 4; i++) {
    if (Math.abs(b.v[i]) > 0.04 || Math.abs(b.t[i] - b.p[i]) > 0.005) rest = false;
  }
  if (rest && b.t.every((n) => n === 0)) {
    // back at rest: hand the element back to CSS
    b.el.style.removeProperty("transform");
    b.el.style.removeProperty("will-change");
    return;
  }
  write(b);
  if (!rest) b.frame = requestAnimationFrame((n) => tick(b, n));
}

function wake(b: Body): void {
  if (b.frame) return;
  b.el.style.willChange = "transform";
  b.last = performance.now();
  b.frame = requestAnimationFrame((n) => tick(b, n));
}

function aim(b: Body, e: PointerEvent): void {
  b.box ??= b.el.getBoundingClientRect();
  const box = b.box;
  const nx = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1));
  const ny = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1));
  b.t = [nx * DRIFT, ny * DRIFT - 2, -ny * b.max, nx * b.max];
  wake(b);
}

function letGo(b: Body | undefined): void {
  if (!b) return;
  b.t = [0, 0, 0, 0];
  b.box = undefined;
  wake(b);
}

/** Keyboard focus: a small drop and tip that springs back, the same spring as the pointer. */
function settle(el: HTMLElement): void {
  const b = bodyOf(el);
  if (b.frame) {
    // Already in motion (the pointer has just left it, say): keep its live position and nudge the speed, so
    // the card never jumps to the start pose.
    b.v[1] += 40;
    b.v[2] += 14;
    return;
  }
  b.p = [0, 3.5, 1.4, 0];
  b.v = [0, 0, 0, 0];
  b.t = [0, 0, 0, 0];
  wake(b);
}

function tilt(): void {
  let active: Body | undefined;
  for (const el of $$<HTMLElement>(TILT)) {
    el.classList.add("ph-tilt");
    if (el.matches(".cert:hover")) {
      // The chunk arrived while the pointer rests on a card: the CSS lift (2 px) stands down now, so the
      // spring takes over from exactly that pose instead of dropping the card back to 0.
      active = bodyOf(el);
      active.p = [0, -2, 0, 0];
      active.t = [0, -2, 0, 0];
      write(active);
    }
  }
  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
      const el = e.target.closest<HTMLElement>(TILT);
      const b = el ? bodyOf(el) : undefined;
      if (b !== active) {
        letGo(active);
        active = b;
      }
      if (b) aim(b, e);
    },
    { passive: true },
  );
  // a scroll moves the card under a still pointer: measure again at the next move
  addEventListener(
    "scroll",
    () => {
      if (active) active.box = undefined;
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", () => {
    letGo(active);
    active = undefined;
  });
  addEventListener("blur", () => {
    letGo(active);
    active = undefined;
  });
  addEventListener("focusin", (e) => {
    if (!(e.target instanceof Element) || !e.target.matches(":focus-visible")) return;
    const el = e.target.closest<HTMLElement>(TILT);
    if (el && el !== active?.el) settle(el);
  });
}

// ---------------------------------------------------------------------------------------------------
// 3. Press and release

const PRESS: Spring = { stiffness: 1500, damping: 46 };
const RELEASE: Spring = { stiffness: 520, damping: 15 };
const PRESSED = 0.96;

interface Press {
  gen: ReturnType<typeof spring>;
  from: number;
  to: number;
  t0: number;
  run: Animation;
}
const presses = new WeakMap<HTMLElement, Press>();

function scaleNow(el: HTMLElement): { value: number; speed: number } {
  const s = presses.get(el);
  if (!s) return { value: 1, speed: 0 };
  return sample(s.gen, s.from, s.to, performance.now() - s.t0);
}

function drive(el: HTMLElement, to: number, cfg: Spring, rest: boolean): void {
  const now = scaleNow(el);
  presses.get(el)?.run.cancel();
  const delta = to - now.value;
  if (Math.abs(delta) < 0.0005 && Math.abs(now.speed) < 0.01) {
    presses.delete(el);
    return;
  }
  const { gen, duration, easing } = curve(cfg, delta ? now.speed / delta : 0);
  const run = el.animate({ scale: [now.value, to] }, { duration, easing, fill: "forwards" });
  presses.set(el, { gen, from: now.value, to, t0: performance.now(), run });
  if (rest) {
    // released: the natural state is scale 1, so drop the animation when it has settled
    void run.finished.then(
      () => {
        if (presses.get(el)?.run === run) {
          run.cancel();
          presses.delete(el);
        }
      },
      () => undefined,
    );
  }
}

function press(): void {
  const BUTTON = ".btn-primary";
  for (const el of $$<HTMLElement>(BUTTON)) el.classList.add("ph-press");
  let held: HTMLElement | undefined;
  const down = (el: HTMLElement) => {
    held = el;
    drive(el, PRESSED, PRESS, false);
  };
  const up = () => {
    if (!held) return;
    const el = held;
    held = undefined;
    drive(el, 1, RELEASE, true);
  };
  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !(e.target instanceof Element)) return;
    const el = e.target.closest<HTMLElement>(BUTTON);
    if (el) down(el);
  });
  for (const type of ["pointerup", "pointercancel", "blur"] as const) addEventListener(type, up);
  document.documentElement.addEventListener("pointerleave", up);
  addEventListener("pointerout", (e) => {
    if (held && e.target === held && !held.contains(e.relatedTarget as Node | null)) up();
  });
  addEventListener("keydown", (e) => {
    if (e.repeat || (e.key !== "Enter" && e.key !== " ") || !(e.target instanceof Element)) return;
    const el = e.target.closest<HTMLElement>(BUTTON);
    if (el) down(el);
  });
  addEventListener("keyup", up);
}

// ---------------------------------------------------------------------------------------------------

export interface PhysicsParts {
  /** The page has a Granted stamp and this visitor may see decoration (not forced colours). */
  stamps: boolean;
  /** Fine pointer: tilt and press. */
  pointer: boolean;
}

/** Starts the parts the page and the visitor's devices call for. Runs once. */
export function initPhysics({ stamps: wantStamps, pointer }: PhysicsParts): void {
  if (wantStamps) stamps();
  if (pointer) {
    if (document.querySelector(TILT)) tilt();
    if (document.querySelector(".btn-primary")) press();
  }
}
