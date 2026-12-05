// The grounding corpus as the function sees it: the same facts scripts/build-facts.mjs writes to
// dist/facts.json, built here from the JSON files the bundler traces into the function.

import { buildFacts } from "../../scripts/build-facts.mjs";
import experience from "../../src/data/experience.json";
import news from "../../src/data/news.json";
import paperFacts from "../../src/data/paper-facts.json";
import patents from "../../src/data/patents.json";
import profile from "../../src/data/profile.json";
import publications from "../../src/data/publications.json";
import results from "../../src/data/results.json";

type FactKind =
  | "page"
  | "profile"
  | "contact"
  | "education"
  | "experience"
  | "award"
  | "publication"
  | "summary"
  | "patent"
  | "result"
  | "research"
  | "news"
  | "teaching";
export type Fact = { id: string; kind: FactKind; text: string; url: string; numbers: string[] };

export const corpus: Fact[] = buildFacts({
  profile,
  experience,
  publications,
  patents,
  results,
  "paper-facts": paperFacts,
  news,
});
