// One IntersectionObserver per call. Matching elements get `rv-in` the first time they enter view.
// Elements that start below the fold get `rv-wait` first, which CSS uses as the pre-animation state,
// so without JavaScript, or with reduced motion, nothing is ever hidden.
// `stagger` numbers matching descendants with a --i custom property (set from JS, so CSP-safe).

interface RevealOptions {
  /** Descendant selector whose matches get --i = 0, 1, 2 ... for CSS staggers. */
  stagger?: string;
  /** Share of the element that must be visible; small values suit tall elements. */
  threshold?: number;
}

export function reveal(selector: string, { stagger, threshold = 0.2 }: RevealOptions = {}): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const targets = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.classList.contains("rv-in") && !el.classList.contains("rv-wait"),
  );
  if (!targets.length || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.classList.add("rv-in");
        el.classList.remove("rv-wait");
        io.unobserve(el);
      }
    },
    { threshold, rootMargin: "0px 0px -8% 0px" },
  );
  for (const el of targets) {
    if (stagger) {
      el.querySelectorAll<HTMLElement>(stagger).forEach((child, i) => {
        child.style.setProperty("--i", String(Math.min(i, 12)));
      });
    }
    if (el.getBoundingClientRect().top > innerHeight * 0.85) el.classList.add("rv-wait");
    io.observe(el);
  }
}
