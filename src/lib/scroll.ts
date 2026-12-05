// Scroll motion for every page. The libraries (GSAP, ScrollTrigger, Lenis, about 70 KB) are loaded only
// when a visitor will use them: Lenis for a fine pointer, the ScrollTrigger trace for browsers that lack
// CSS scroll-driven animations, and neither under reduced motion. Touch screens keep native scrolling,
// and so do automated captures (navigator.webdriver). If the preference changes later, the change
// listeners load them then.

const FINE = "(hover: hover) and (pointer: fine)";

export function initScroll(): void {
  if (navigator.webdriver) return;
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const fine = matchMedia(FINE);
  const noTimelines = !CSS.supports("animation-timeline: view()");
  const wanted = () => motion.matches && (fine.matches || noTimelines);

  const start = () => {
    motion.removeEventListener("change", check);
    fine.removeEventListener("change", check);
    void import("./scroll-motion").then((m) => m.startScrollMotion());
  };
  const check = () => {
    if (wanted()) start();
  };
  if (wanted()) start();
  else {
    motion.addEventListener("change", check);
    fine.addEventListener("change", check);
  }
}
