// Derived home-page facts. Every paper count and the credential line come from src/data, so nothing is
// typed twice. The counts read every entry, including those with `listed: false` (student papers kept
// off the site until the students consent): they are counted here but never named.
import experience from "../data/experience.json";
import paperFacts from "../data/paper-facts.json";
import profile from "../data/profile.json";
import publications from "../data/publications.json";

type Paper = { status: string; type: string; listed?: boolean; indexing?: string };
const papers: readonly Paper[] = publications;

/**
 * "Published" means listed and published; accepted and under-review papers are counted apart.
 * `accepted` counts the entries in publications.json; `acceptedConferences` is the author's own count
 * (paper-facts.json), which is higher until the remaining accepted papers are entered.
 */
export const paperCounts = (() => {
  const listed = papers.filter((p) => p.listed !== false);
  const publishedJournals = listed.filter((p) => p.status === "published" && p.type === "journal");
  const publishedConferences = listed.filter(
    (p) => p.status === "published" && p.type === "conference",
  );
  const declared = paperFacts.declaredCounts;
  return {
    published: listed.filter((p) => p.status === "published").length,
    accepted: papers.filter((p) => p.status === "accepted").length,
    underReview: papers.filter((p) => p.status === "under-review").length,
    journals: publishedJournals.length,
    journalsSci: publishedJournals.filter((p) => p.indexing === "SCI").length,
    journalsUgcCare: publishedJournals.filter((p) => p.indexing === "UGC CARE").length,
    conferencesPublished: publishedConferences.length,
    acceptedConferences: declared.conferencesAccepted,
    conferences: publishedConferences.length + declared.conferencesAccepted,
    declaredSci: declared.journalsSci,
    declaredUgcCare: declared.journalsUgcCare,
  };
})();

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`facts: ${what} is missing from src/data`);
  return value;
}

const phd = required(
  profile.education.find((e) => e.degree.startsWith("Ph.D.")),
  "the Ph.D. entry",
);
const jrf = required(
  experience.find((e) => e.category === "fellowship"),
  "the fellowship role",
);

/** The hero's second line, built from education and experience. */
export const credentialLine = `Ph.D., ${phd.institution.replace(/,.*$/, "")} (${phd.period.slice(-4)}). Formerly ${jrf.role.replace(/\s*\(.*\)$/, "")} on the ${paperFacts.project.replace("-", "‑")} project.`;

/** The three paper tiles (combined, journals, conferences), shared by the home and research pages. */
export function paperStatTiles() {
  const c = paperCounts;
  return [
    {
      value: String(c.journals + c.conferences + c.underReview),
      label: "Papers in total",
      detail: `${c.journals} journal, ${c.conferences} conference, ${c.underReview} under review.`,
    },
    {
      value: String(c.journals),
      label: "Journal papers",
      detail: `${c.journalsSci} SCI, ${c.journalsUgcCare} UGC\u00a0CARE.`,
    },
    {
      value: String(c.conferences),
      label: "Conference papers",
      detail: `Scopus indexed. ${c.conferencesPublished} published, ${c.acceptedConferences} accepted.`,
    },
  ];
}
