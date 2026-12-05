// Derived facts for the research pages (docs/REBUILD_PLAN.md sections 8.2, 8.3). The key-result strips on
// the three case studies and the headline results on the research index read from here, and here only
// reads src/data, so no number is typed into a template.
import facts from "../data/paper-facts.json";
import patents from "../data/patents.json";
import publications from "../data/publications.json";
import results from "../data/results.json";

const NB = " ";
const MINUS = "−";

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`research: ${what} is missing from src/data`);
  return value;
}

const hil = required(
  results.efficiencyProgression.find((d) => d.platform.startsWith("HIL")),
  "the HIL efficiency row",
);
const battery = required(
  results.charging.find((c) => c.component === "Battery"),
  "the battery charging row",
);
const supercap = required(
  results.charging.find((c) => c.component === "Supercapacitor"),
  "the supercapacitor charging row",
);
const rf = required(
  results.regression.find((r) => r.model.startsWith("Random forest")),
  "the Random forest row",
);
const granted = required(
  patents.find((p) => p.status === "granted"),
  "a granted patent",
);
const share = results.batteryCurrentShare;
const held = publications.filter((p) => p.listed === false && p.status === "accepted");

export interface CaseStat {
  value: string;
  label: string;
  detail: string;
}

export const caseStats: Record<"hess" | "twin" | "iot", CaseStat[]> = {
  hess: [
    { value: `${hil.value}%`, label: "Average HIL efficiency", detail: "Fuzzy-RL, Chapter 4" },
    {
      value: `${share.fuzzyRl}%`,
      label: "Battery current share",
      detail: `Down from ${share.passive}% in the passive topology, transient`,
    },
    {
      value: `${battery.after}${NB}s`,
      label: "Battery time to full SOC",
      detail: `Supercapacitor ${supercap.after}${NB}s, simulation and HIL`,
    },
    {
      value: String(rf.mae),
      label: "Digital Twin mean absolute error (MAE)",
      detail: "Random Forest, Chapter 7",
    },
  ],
  twin: [
    { value: String(rf.mae), label: "Mean absolute error", detail: "Random Forest" },
    { value: String(rf.mse), label: "Mean squared error", detail: "Random Forest" },
    {
      value: String(facts.twinSyncError.max),
      label: "Largest synchronisation error",
      detail: `Range ${facts.twinSyncError.min}–${facts.twinSyncError.max}, physical vs virtual`,
    },
    {
      value: `${facts.dma.maxC}${NB}°C`,
      label: "Top of the DMA sweep",
      detail: `From ${facts.dma.minC < 0 ? MINUS : ""}${Math.abs(facts.dma.minC)}${NB}°C, dual cantilever`,
    },
  ],
  iot: [
    {
      value: String(facts.boards.length),
      label: "Embedded platforms",
      detail: facts.boards.map((b) => b.replace(/ Nucleo.*$/, "")).join(", "),
    },
    {
      value: String(results.regression.length),
      label: "Regression models compared",
      detail: `${facts.project} project, Python`,
    },
    {
      value: granted.grantNo ?? "",
      label: "Granted patent",
      detail: "Digital Twin for health monitoring",
    },
    {
      value: String(held.length),
      label: "Student papers, 2026",
      detail: "Accepted at IEEE and Springer conferences",
    },
  ],
};

/** The two headline results shown for each thread on /research. */
export const threadResults: Record<"hess" | "twin" | "iot", CaseStat[]> = {
  hess: [caseStats.hess[0], caseStats.hess[1]],
  twin: [caseStats.twin[0], caseStats.twin[2]],
  iot: [caseStats.iot[1], caseStats.iot[2]],
};

/** Listed papers each thread cites in its related-publications list. */
export const relatedPaperIds = {
  hess: [
    "ajse-2026-frl",
    "wiley-est-2026-ddpg",
    "wiley-ente-2026-review",
    "ieee-icefeet-2024-pcc",
    "ieee-ic3-2025-soc",
    "surrogate-rl-g2v-v2g-2026",
  ],
  twin: ["springer-icdsa-2026-rocasin"],
  iot: [] as string[],
} as const;
