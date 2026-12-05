// The browser's copy of the verified facts (/facts.json, written at build time). Answer cards and source
// links are drawn from these, never from model text.
export type ClientFact = { id: string; kind: string; text: string; url: string };

let cache: Promise<Map<string, ClientFact>> | undefined;

/** Loads /facts.json once. Resolves to an empty map when it cannot be read; cards then simply do not render. */
export function loadFacts(fetchImpl: typeof fetch = fetch): Promise<Map<string, ClientFact>> {
  cache ??= fetchImpl("/facts.json", { credentials: "omit" })
    .then((r) => (r.ok ? r.json() : { facts: [] }))
    .then((j: { facts?: ClientFact[] }) => new Map((j.facts ?? []).map((f) => [f.id, f])))
    .catch(() => new Map());
  return cache;
}

const LABELS: Record<string, string> = {
  publication: "Publication",
  result: "Result",
  patent: "Patent",
  page: "Page",
  contact: "Contact",
};
export const cardLabel = (type: string) => LABELS[type] ?? "Page";

const SECTION: Record<string, string> = {
  publication: "Publications",
  patent: "Publications",
  result: "Research",
  research: "Research",
  teaching: "Teaching",
  contact: "Contact",
  education: "About",
  experience: "About",
  profile: "About",
  award: "About",
  news: "News",
  summary: "Publications",
  page: "Site",
};
/** A short, honest source label such as "Publications" or "Research". */
export const sourceLabel = (fact: ClientFact) => SECTION[fact.kind] ?? "Site";
