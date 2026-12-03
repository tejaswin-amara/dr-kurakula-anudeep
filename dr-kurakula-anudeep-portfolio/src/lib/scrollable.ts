/**
 * Makes a scroll container keyboard-reachable only while its content actually overflows.
 * Adds tabindex="0" (and, with `label`, role="region" plus an aria-label) when it scrolls;
 * removes them again when it fits, so non-scrolling regions are not extra tab stops.
 */
export function focusableWhenOverflowing(el: HTMLElement, label?: string): void {
  const sync = () => {
    const overflows = el.scrollWidth > el.clientWidth + 1;
    if (overflows) {
      el.setAttribute("tabindex", "0");
      if (label) {
        el.setAttribute("role", "region");
        el.setAttribute("aria-label", label);
      }
    } else {
      el.removeAttribute("tabindex");
      if (label) {
        el.removeAttribute("role");
        el.removeAttribute("aria-label");
      }
    }
  };
  sync();
  new ResizeObserver(sync).observe(el);
}
