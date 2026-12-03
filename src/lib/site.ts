import patents from "../data/patents.json";
import results from "../data/results.json";

export const nav = [
  { href: "/research", label: "Research" },
  { href: "/publications", label: "Publications" },
  { href: "/teaching", label: "Teaching" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

/** Where the CV PDF is published. Only CI builds it (needs Chromium), so the link is opt-in: INCLUDE_CV_PDF=1. */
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

const NB = "\u00a0"; // non-breaking space: keeps a number with its unit

const eff = results.efficiencyProgression;
const hil = eff.find((d) => d.platform.startsWith("HIL"));
const rf = results.regression.find((d) => d.model.startsWith("Random forest"));
if (!hil || !rf)
  throw new Error("results.json: HIL efficiency and Random forest rows are required");
const granted = patents.find((p) => p.status === "granted");
if (!granted) throw new Error("patents.json: a granted patent is required");

/** The three research threads, in the order they sit on the home page's signal trace.
 * `title` is the short thread title: the h1 of the case study and the shared view-transition name's text.
 * `result` folds the context and the headline number into one line (read from results.json). */
export const researchThreads = [
  {
    href: "/research/hess-protection",
    vt: "vt-hess",
    symbol: "battery",
    mini: "efficiency",
    title: "Intelligent protection of battery\u2013supercapacitor storage",
    text: "A passive hybrid storage pack for electric vehicles, protected by a supervisory current limit, Fuzzy Reinforcement Learning, sequential CC\u2011CV charging and one controller for grid, traction and PV modes.",
    result: `Doctoral research, BITS Pilani, 2026: ${hil.value}%${NB}average efficiency on dSPACE hardware`,
  },
  {
    href: "/research/component-digital-twin",
    vt: "vt-twin",
    symbol: "capacitor",
    mini: "twin",
    title: "A component Digital Twin for a protective casing",
    text: `Dynamic mechanical analysis of ROCASIN rubber from \u2212140${NB}\u00b0C to 100${NB}\u00b0C, a benchmark of eight regression models and a Safe, Caution, Danger health index.`,
    result: `Random Forest MAE ${rf.mae}; best paper award, Springer ICDSA 2026`,
  },
  {
    href: "/research/embedded-iot",
    vt: "vt-iot",
    symbol: "chip",
    mini: "iot",
    title: "Embedded platforms, edge intelligence and energy harvesting",
    text: "Multi\u2011sensor acquisition for defence stored articles on the DRDO\u2011CARS project, earlier IoT prototypes, and the student research group at KL University.",
    result: `Co\u2011invented a granted Digital Twin patent (No.${NB}${granted.grantNo})`,
  },
] as const;
