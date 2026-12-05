// Table of contents for a case study (REBUILD_PLAN 8.3).
// - Marks the last chapter whose heading is above the reading line (30% of the viewport), and nothing
//   above the first. A rAF-throttled scroll listener; no layout is read until a frame is due.
// - The list is open in the markup (so it shows without JavaScript). Below 64rem it folds into a
//   disclosure that starts closed; from 64rem it stays open and its summary is hidden by CSS.
export function initToc(root: ParentNode = document): void {
  const nav = root.querySelector<HTMLElement>("[data-toc]");
  if (!nav) return;

  const details = nav.querySelector<HTMLDetailsElement>("details");
  if (details) {
    const wide = matchMedia("(min-width: 64rem)");
    const sync = () => {
      details.open = wide.matches;
    };
    sync();
    wide.addEventListener("change", sync);
  }

  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']"));
  const chapters = links.map((a) =>
    document.getElementById(a.getAttribute("href")?.slice(1) ?? ""),
  );
  let frame = 0;
  const update = () => {
    frame = 0;
    const line = innerHeight * 0.3;
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    let current = -1;
    chapters.forEach((el, i) => {
      if (el && el.getBoundingClientRect().top <= line) current = i;
    });
    if (atEnd) current = chapters.length - 1;
    links.forEach((a, i) => {
      if (i === current) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  update();
}
