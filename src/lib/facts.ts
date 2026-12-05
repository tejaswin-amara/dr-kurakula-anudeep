// Derived facts for the v2 pages (docs/REBUILD_PLAN.md sections 6.2 and 6.3). Every number and title
// shown on the home page comes from here, and here only reads src/data, so nothing is typed twice.
import experience from "../data/experience.json";
import news from "../data/news.json";
import paperFacts from "../data/paper-facts.json";
import patents from "../data/patents.json";
import profile from "../data/profile.json";
import publications from "../data/publications.json";
import results from "../data/results.json";

const NB = "\u00a0";

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`facts: ${what} is missing from src/data`);
  return value;
}

/** Paper counts. "Published" means listed and published; hidden or unpublished papers are counted apart. */
export const paperCounts = (() => {
  const listed = publications.filter((p) => p.listed !== false);
  return {
    published: listed.filter((p) => p.status === "published").length,
    accepted: publications.filter((p) => p.status === "accepted").length,
    underReview: publications.filter((p) => p.status === "under-review").length,
    journals: listed.filter((p) => p.status === "published" && p.type === "journal").length,
  };
})();

const hil = required(
  results.efficiencyProgression.find((d) => d.platform.startsWith("HIL")),
  "the HIL efficiency row",
);
const granted = required(
  patents.find((p) => p.status === "granted"),
  "a granted patent",
);
const awards = profile.recognition.filter((r) => r.kind === "award");

export type KeyResult = { id: string; value: string; label: string; source: string; href: string };

/** The three results the home page leads with. */
export const keyResults: KeyResult[] = [
  {
    id: "result.hil-efficiency",
    value: `${hil.value}%`,
    label:
      "Average energy-management efficiency of the Fuzzy-RL controller on dSPACE Hardware-in-the-Loop",
    source: "Doctoral thesis, Chapter 4",
    href: "/research/hess-protection#ch4",
  },
  {
    id: "patent.granted",
    value: `No.${NB}${granted.grantNo}`,
    label: "Granted Indian patent on a Digital Twin for monitoring the health of an article",
    source: `Filed ${granted.year}, granted ${granted.grantYear}`,
    href: "/publications#patents",
  },
  {
    id: "awards.best-paper",
    value: String(awards.length),
    label: "Best paper awards",
    source: awards.map((a) => a.title.replace(/^Best Paper Award,\s*/, "")).join(" and "),
    href: "/publications",
  },
];

const phd = required(
  profile.education.find((e) => e.degree.startsWith("Ph.D.")),
  "the Ph.D. entry",
);
const jrf = required(
  experience.find((e) => e.category === "fellowship"),
  "the fellowship role",
);

/** The hero's second line, built from education and experience (replaces "Former Research Associate"). */
export const credentialLine = `Ph.D., ${phd.institution} (${phd.period.slice(-4)}). Formerly ${jrf.role.replace(/\s*\(.*\)$/, "")} on the ${paperFacts.project.replace("-", "\u2011")} project.`;

/** News, newest first. Year-only items sort after dated items of the same year. */
export const newsItems = [...news].sort((a, b) =>
  b.date.padEnd(7, "-").localeCompare(a.date.padEnd(7, "-")),
);

/** "Jul 2026" or "2026". */
export function formatNewsDate(date: string): string {
  const [y, m] = date.split("-");
  if (!m) return y;
  const month = new Date(Date.UTC(Number(y), Number(m) - 1, 1)).toLocaleString("en-GB", {
    month: "short",
    timeZone: "UTC",
  });
  return `${month} ${y}`;
}
