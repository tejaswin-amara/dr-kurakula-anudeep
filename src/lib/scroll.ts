// Scroll motion for every page: Lenis smooths wheel and trackpad scrolling, and GSAP ScrollTrigger
// scrubs the signal trace in browsers that lack CSS scroll-driven animations (global.css draws it
// with animation-timeline where it exists). Lenis runs on GSAP's ticker, so both share one frame.
// Everything lives inside gsap.matchMedia: reduced motion undoes it, and touch screens keep their own
// inertia. Automated captures (navigator.webdriver) keep native scrolling.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

/** Regions that can scroll on their own: when they overflow, wheel events there must reach the element. */
const OWN_SCROLL = ".table-wrap, .eq-body, [data-lenis-prevent]";

export function initScroll(): void {
  if (navigator.webdriver) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
    // Anchors honour scroll-padding-top, so links land below the sticky header.
    const lenis = new Lenis({
      autoRaf: false,
      anchors: true,
      stopInertiaOnNavigate: true,
      // Only a region that really overflows keeps its wheel. A table that fits is not a scroller, and
      // handing it the wheel made the page jump there instead of gliding.
      prevent: (node) => {
        const region = node.closest(OWN_SCROLL);
        return region !== null && region.scrollWidth > region.clientWidth;
      },
    });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000); // GSAP gives seconds, Lenis wants ms
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  });

  if (!CSS.supports("animation-timeline: view()")) {
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const wires = gsap.utils.toArray<HTMLElement>(".traced");
      for (const wire of wires) {
        wire.classList.add("gs-trace");
        gsap.fromTo(
          wire,
          { "--fill": "0%" },
          {
            "--fill": "100%",
            ease: "none",
            scrollTrigger: { trigger: wire, start: "top 90%", end: "bottom 30%", scrub: true },
          },
        );
      }
      return () => {
        for (const wire of wires) wire.classList.remove("gs-trace");
      };
    });
  }
}
