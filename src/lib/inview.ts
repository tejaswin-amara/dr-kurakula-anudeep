// Triggered one-shot reveals. One IntersectionObserver per call; matching elements get `rv-in` the
// first time they cross the trigger line, and CSS plays a short time-based entrance that always ends
// in the element's natural (final) styles.
//
// Elements that start below the fold get `rv-wait` first, which CSS uses as the pre-animation state.
// The default is therefore the finished state: no JavaScript, reduced motion, print, no
// IntersectionObserver, or an automated capture (navigator.webdriver) never hide anything.
// `stagger` numbers matching descendants with a --i custom property (set from JS, so CSP-safe).

interface RevealOptions {
  /** Descendant selector whose matches get --i = 0, 1, 2 ... for CSS staggers. */
  stagger?: string;
  /** Share of the element that must be visible. Capped so an element taller than the viewport still triggers. */
  threshold?: number;
  /** Trigger line as a fraction of the viewport height from the top (default 0.92: just inside the bottom edge). */
  line?: number;
}

const observers = new Map<string, IntersectionObserver>();
let printHooked = false;
let sweepHooked = false;

/** A jump (anchor, restored position, fast scroll) can carry an element from below the line to above the
 * viewport between two observer callbacks; the observer then sees no change. This sweep reveals those. */
function sweepPassed(): void {
  for (const el of document.querySelectorAll<HTMLElement>(".rv-wait")) {
    if (el.getBoundingClientRect().bottom < 0) {
      el.classList.remove("rv-wait");
      el.classList.add("rv-in");
    }
  }
}

function revealAllNow(): void {
  for (const el of document.querySelectorAll<HTMLElement>(".rv-wait")) {
    el.classList.remove("rv-wait");
    el.classList.add("rv-in");
  }
}

export function reveal(
  selector: string,
  { stagger, threshold = 0.2, line = 0.92 }: RevealOptions = {},
): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (navigator.webdriver) return; // static captures and audits see the finished page
  if (!("IntersectionObserver" in window)) return;
  const targets = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.classList.contains("rv-in") && !el.classList.contains("rv-wait"),
  );
  if (!targets.length) return;

  if (!sweepHooked) {
    sweepHooked = true;
    let frame = 0;
    addEventListener(
      "scroll",
      () => {
        if (!frame)
          frame = requestAnimationFrame(() => {
            frame = 0;
            sweepPassed();
          });
      },
      { passive: true },
    );
  }
  if (!printHooked) {
    printHooked = true;
    addEventListener("beforeprint", revealAllNow);
  }

  const rootMargin = `0px 0px -${Math.round((1 - line) * 100)}% 0px`;
  const observerFor = (t: number): IntersectionObserver => {
    const key = `${rootMargin}|${t}`;
    let io = observers.get(key);
    if (!io) {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            // Entered the trigger zone, or already scrolled past it (a jump, an anchor, a restored scroll position).
            if (!entry.isIntersecting && entry.boundingClientRect.top >= 0) continue;
            const el = entry.target as HTMLElement;
            el.classList.add("rv-in");
            el.classList.remove("rv-wait");
            io?.unobserve(el);
          }
        },
        { threshold: t, rootMargin },
      );
      observers.set(key, io);
    }
    return io;
  };

  for (const el of targets) {
    if (stagger) {
      el.querySelectorAll<HTMLElement>(stagger).forEach((child, i) => {
        child.style.setProperty("--i", String(Math.min(i, 12)));
      });
    }
    const rect = el.getBoundingClientRect();
    // A tall element can never show `threshold` of itself: ask for at most 60% of the viewport instead.
    const t = rect.height > 0 ? Math.min(threshold, (innerHeight * 0.6) / rect.height) : 0;
    // Round so elements of similar height share one observer.
    const io = observerFor(Math.max(0.01, Math.floor(t * 20) / 20 || 0.01));
    if (rect.top > innerHeight * line) el.classList.add("rv-wait");
    io.observe(el);
  }
}
