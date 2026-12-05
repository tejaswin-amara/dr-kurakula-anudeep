// Interactive charts are React islands (bklit-ui). The static SVG is the default; these mount over it
// when their figure nears the viewport, so React and the chart code stay off the first load. No server
// rendering: React would emit style attributes, which the strict CSP blocks.
import type { EfficiencyDatum } from "../components/EfficiencyBars";

export function loadLiveCharts(): void {
  const hosts = document.querySelectorAll<HTMLElement>("[data-live-chart]");
  if (!hosts.length || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        void mount(entry.target as HTMLElement);
      }
    },
    { rootMargin: "300px 0px" },
  );
  for (const host of hosts) io.observe(host);
}

async function mount(host: HTMLElement): Promise<void> {
  if (host.dataset.liveChart !== "efficiency") return;
  const [{ createElement }, { createRoot }, { default: EfficiencyBars }] = await Promise.all([
    import("react"),
    import("react-dom/client"),
    import("../components/EfficiencyBars"),
  ]);
  const data = JSON.parse(host.dataset.points ?? "[]") as EfficiencyDatum[];
  createRoot(host).render(createElement(EfficiencyBars, { data, alt: host.dataset.alt ?? "" }));
}
