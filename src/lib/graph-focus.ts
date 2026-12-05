// Hero work graph: while a dot is hovered or focused, keep it, its neighbours and its wires at full strength
// and let the rest recede (CSS in WorkGraphHero.astro reads `data-focus` and `.on`). Nothing is hidden without
// script, and the state clears on leave or blur.
export function bindGraphFocus(svg: SVGSVGElement): void {
  const nodes = [...svg.querySelectorAll<SVGAElement>(".hg-node")];
  const edges = [...svg.querySelectorAll<SVGPathElement>(".hg-edge")];
  const clear = () => {
    svg.removeAttribute("data-focus");
    for (const el of [...nodes, ...edges]) el.classList.remove("on");
  };
  const focus = (node: SVGAElement) => {
    const id = node.dataset.id as string;
    const near = new Set((node.dataset.near ?? "").split(" ").filter(Boolean));
    svg.setAttribute("data-focus", "");
    for (const n of nodes) n.classList.toggle("on", n === node || near.has(n.dataset.id as string));
    for (const e of edges) e.classList.toggle("on", e.dataset.a === id || e.dataset.b === id);
  };
  for (const n of nodes) {
    n.addEventListener("pointerenter", () => focus(n));
    n.addEventListener("pointerleave", clear);
    n.addEventListener("focus", () => focus(n));
    n.addEventListener("blur", clear);
  }
}
