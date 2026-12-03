export const nav = [
  { href: "/", label: "Home" },
  { href: "/research", label: "Research" },
  { href: "/publications", label: "Publications" },
  { href: "/experience", label: "Teaching" },
  { href: "/group", label: "Group" },
  { href: "/cv", label: "CV" },
  { href: "/contact", label: "Contact" },
] as const;

/** Built by scripts/export-cv-pdf.mjs after astro build. */
export const cvPdfPath = "/cv/Kurakula_Anudeep_CV.pdf";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Sorts roles newest first by the start of `period` ("Jul 2026 – Present"). */
export function byStartDesc<T extends { period: string }>(items: T[]): T[] {
  const start = (p: string) => {
    const [m, y] = p.split(" ");
    return Number(y) * 12 + MONTHS.indexOf(m);
  };
  return [...items].sort((a, b) => start(b.period) - start(a.period));
}


/** Curated research threads shared by the home showcase and case-study layout. */
export const researchThreads = [
  {
    id: "hess",
    vt: "thread-hess",
    href: "/research/hess-protection",
    title: "Hybrid energy storage protection",
    text: "A passive hybrid storage system for electric vehicles, protected by a supervisory current limit, a Fuzzy Reinforcement Learning controller, sequential CC-CV charging and a surrogate RL controller for grid, traction and PV modes.",
    result: "Supervisory protection, intelligent control and sequential CC-CV charging",
    symbol: "battery",
    mini: "efficiency",
  },
  {
    id: "twin",
    vt: "thread-twin",
    href: "/research/component-digital-twin",
    title: "Component Digital Twin",
    text: "Dynamic mechanical analysis of ROCASIN rubber from −140 °C to 100 °C, a benchmark of eight regression models and a health index with Safe, Caution and Danger states. Related to a granted patent.",
    result: "Material testing, regression benchmarking and condition monitoring",
    symbol: "chip",
    mini: "twin",
  },
  {
    id: "iot",
    vt: "thread-iot",
    href: "/research/embedded-iot",
    title: "Embedded systems and IoT",
    text: "Multi-sensor acquisition for defence stored articles, earlier IoT prototypes, and the 2026 student papers from the KL University research group.",
    result: "Embedded sensing, edge intelligence and applied student research",
    symbol: "ground",
    mini: "iot",
  },
] as const;
