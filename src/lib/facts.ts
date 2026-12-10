// Derived site facts: ONE typed source of truth for every paper and patent count a page shows. Counts come
// from src/data (publications.json, patents.json, paper-facts.json), so nothing is typed twice.
// Papers whose co-authors have not agreed to disclosure are not in the public data at all
// (docs/CONSENT_REMOVAL.md). They are neither stored nor counted here, and no page may state a count of them.
import experience from "../data/experience.json";
import paperFacts from "../data/paper-facts.json";
import patents from "../data/patents.json";
import profile from "../data/profile.json";
import publications from "../data/publications.json";

type Paper = { status: string; type: string; listed?: boolean; indexing?: string };
const papers: readonly Paper[] = publications;

/** Every count a page may show, each with one meaning. */
export type PaperCounts = {
  /** Published journal papers (entries in publications.json). */
  journalsPublished: number;
  journalsSci: number;
  journalsUgcCare: number;
  /** Published conference papers (entries in publications.json). */
  conferencesPublished: number;
  /** Accepted conference papers the author counts but has not entered in publications.json (author-declared). */
  conferencesAcceptedNotListed: number;
  /** conferencesPublished + conferencesAcceptedNotListed. */
  conferencesTotal: number;
  /** Manuscripts under review (entries in publications.json). */
  underReview: number;
  /** Papers listed on /publications and /cv: published journals and conferences plus those under review. */
  listedOnPublicationsPage: number;
  /** journalsPublished + conferencesTotal + underReview: the home page's "Papers in total". */
  total: number;
  /** Indian patents, granted and filed (patents.json). */
  patents: number;
  /** Conference papers the author says were submitted in 2026 (author-declared, unverified; docs/OPEN_ITEMS.md). */
  conferencePapersSubmitted2026: number;
};

// The author's own sentence in experience.json ("Submitted 18 ... conference papers in 2026"). Read from there
// so the figure is typed once; it is unverified (docs/OPEN_ITEMS.md).
const submitted2026 = Number(
  JSON.stringify(experience).match(/Submitted (\d+) [^."]*conference papers in 2026/)?.[1],
);

export const paperCounts: PaperCounts = (() => {
  const listed = papers.filter((p) => p.listed !== false);
  const journals = listed.filter((p) => p.status === "published" && p.type === "journal");
  const conferences = listed.filter((p) => p.status === "published" && p.type === "conference");
  const declared = paperFacts.declaredCounts;
  const underReview = listed.filter((p) => p.status === "under-review").length;
  const conferencesTotal = conferences.length + declared.conferencesAccepted;
  return {
    journalsPublished: journals.length,
    journalsSci: journals.filter((p) => p.indexing === "SCI").length,
    journalsUgcCare: journals.filter((p) => p.indexing === "UGC CARE").length,
    conferencesPublished: conferences.length,
    conferencesAcceptedNotListed: declared.conferencesAccepted,
    conferencesTotal,
    underReview,
    listedOnPublicationsPage: journals.length + conferences.length + underReview,
    total: journals.length + conferencesTotal + underReview,
    patents: patents.length,
    conferencePapersSubmitted2026: submitted2026,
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

/** The home page's paper tile: the combined count, with the journal, conference and review split, and their indexing, in its detail. */
export function paperTotalTile() {
  const c = paperCounts;
  return {
    value: String(c.total),
    label: "Papers in total",
    detail: `${c.journalsPublished} journal (${c.journalsSci} SCI, ${c.journalsUgcCare} UGC CARE), ${c.conferencesTotal} conference (${c.conferencesPublished} published, ${c.conferencesAcceptedNotListed} accepted, as declared by the author), ${c.underReview} under review.`,
  };
}

/** The sentence on /publications that ties its list to the home page total. */
export function publicationsReconciliation() {
  const c = paperCounts;
  return `Listed here: ${c.journalsPublished} journal papers, ${c.conferencesPublished} conference papers and ${c.underReview} under review (${c.listedOnPublicationsPage}). The home page total of ${c.total} also counts ${c.conferencesAcceptedNotListed} accepted conference papers that are not listed here yet.`;
}
