// Site-wide motion, kept small and lazy: no animation engine, only CSS (src/styles/motion.css), the
// IntersectionObserver reveals in inview.ts and, for the work graph, the Web Animations API.
//
// Static first. Nothing here is needed to read a page: with no JavaScript, under reduced motion, in print
// or in an automated browser (navigator.webdriver) every element is in its finished state and `canMove()`
// is false. The head script in SiteLayout adds `html.motion` under the same conditions, which is what the
// page-entrance CSS keys on.
import { reveal } from "./inview";

/** True when this visitor should see motion at all. */
export function canMove(): boolean {
  return (
    !navigator.webdriver &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    "IntersectionObserver" in window
  );
}

let started = false;

/** Section groups and figures reveal once as they are reached. Safe to call again: it starts once per
 * document, and inview.ts never observes an element twice (a restore from the back/forward cache keeps
 * the existing observers and the revealed state). */
export function initMotion(): void {
  if (started) return;
  started = true;
  if (!canMove()) return;
  reveal("[data-rv]", { threshold: 0.01, line: 0.9 }); // any visible sliver reveals: a jump can leave only the tail of a section on screen
  reveal(".rfig", { stagger: ".nd, .arr", threshold: 0.2, line: 0.88 });
}

/** Plays the short entrance once on an element that has just come back (a filtered list item). The class
 * is removed when the animation ends, so the element returns to its plain state. */
export function enterOnce(el: HTMLElement): void {
  if (!canMove() || el.classList.contains("m-in")) return;
  el.classList.add("m-in");
  el.addEventListener("animationend", () => el.classList.remove("m-in"), { once: true });
}
