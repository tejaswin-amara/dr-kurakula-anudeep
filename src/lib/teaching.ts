// Teaching-assistant courses from profile.json, split into the terms the page shows and counts.
import profile from "../data/profile.json";

/** "Sem II (2021–22, 2022–23)" becomes [{ sem: "Sem II", years: ["2021–22", "2022–23"] }]. */
function parseTerms(terms: string): { sem: string; years: string[] }[] {
  return [...terms.matchAll(/(Sem [IV]+) \(([^)]+)\)/g)].map((m) => ({
    sem: m[1],
    years: m[2].split(",").map((y) => y.trim()),
  }));
}

export const assistedCourses = profile.teachingAssistantCourses.map((c) => ({
  ...c,
  parsed: parseTerms(c.terms),
}));

/** One course semester per academic year listed in a course's terms. */
export const semesterCount = assistedCourses.reduce(
  (n, c) => n + c.parsed.reduce((m, t) => m + t.years.length, 0),
  0,
);
