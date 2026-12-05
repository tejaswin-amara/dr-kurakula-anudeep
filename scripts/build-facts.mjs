// Builds the grounding corpus for the assistant (docs/REBUILD_PLAN.md section 9.3, ADR 0008).
// One fact per statement the assistant may use: { id, kind, text, url, numbers[] }. Every fact is
// derived from src/data/*.json, so nothing is typed twice and the numbers stay equal to the data.
//
// `buildFacts(data)` is pure. server/assistant/corpus.ts calls it with the imported JSON; running this
// file (`node scripts/build-facts.mjs [dist]`) writes the public dist/facts.json that the browser reads
// to draw answer cards. Hidden papers (`listed: false`) never enter the corpus, and a paper under
// review enters as title and status only.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Card types the assistant may show, and the fact kinds each may point at. */
export const CARD_KINDS = ["publication", "result", "patent", "page", "contact"];

/** "97.34", "100,000" -> "100000", "2026". Numeric tokens only; used on facts and on answers. */
export function extractNumbers(text) {
  const tokens = String(text).match(/\d+(?:[.,]\d+)*/g) ?? [];
  return [...new Set(tokens.map(normalizeNumber))];
}
/** Drops thousands separators and trailing punctuation so "100,000" and "100000" compare equal. */
export function normalizeNumber(token) {
  return token.replace(/[.,]+$/, "").replace(/,(?=\d{3}\b)/g, "");
}

/** Typographic spaces and hyphens from the data are plain characters in the corpus. */
const plain = (s) =>
  String(s).replace(/[  ]/g, " ").replace(/[‑]/g, "-").replace(/\s+/g, " ").trim();

const DATA_FILES = [
  "profile",
  "experience",
  "publications",
  "patents",
  "results",
  "paper-facts",
  "news",
];

/** Which page each kind of fact lives on. Pages are listed so the assistant can point to them. */
const PAGES = [
  ["page.home", "/", "Home: the research summary, key results and latest news."],
  ["page.research", "/research", "Research: the three research threads and their case studies."],
  [
    "page.hess-protection",
    "/research/hess-protection",
    "Case study: protection of battery-supercapacitor hybrid storage for electric vehicles, from the doctoral thesis.",
  ],
  [
    "page.component-digital-twin",
    "/research/component-digital-twin",
    "Case study: a component Digital Twin for a protective casing, with the regression benchmark and health index.",
  ],
  [
    "page.embedded-iot",
    "/research/embedded-iot",
    "Case study: embedded platforms, edge intelligence and energy harvesting.",
  ],
  ["page.publications", "/publications", "Publications: papers, conference papers and patents."],
  ["page.teaching", "/teaching", "Teaching: courses taught and the student research group."],
  ["page.about", "/about", "About: biography, education and experience."],
  ["page.contact", "/contact", "Contact: public email, ORCID and LinkedIn."],
  ["page.cv", "/cv", "Curriculum vitae."],
];

const slug = (s) =>
  plain(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** @param {Record<string, any>} data the parsed src/data files, keyed by file name without .json */
export function buildFacts(data) {
  const { profile, experience, publications, patents, results, news } = data;
  const paperFacts = data["paper-facts"];
  const facts = [];
  const add = (id, kind, text, url) => {
    const t = plain(text);
    facts.push({ id, kind, text: t, url, numbers: extractNumbers(t) });
  };

  for (const [id, url, text] of PAGES) add(id, "page", text, url);

  add(
    "profile.summary",
    "profile",
    `${profile.name} is ${profile.role}, ${profile.institution}, ${profile.location}. ${profile.headline} ${profile.statement}`,
    "/about",
  );
  add("profile.biography", "profile", profile.biography, "/about");
  add(
    "profile.interests",
    "profile",
    `Research interests: ${profile.researchInterests.join("; ")}.`,
    "/research",
  );
  add(
    "contact.email",
    "contact",
    `Public contact for ${profile.name}: email ${profile.email}; ORCID ${profile.orcid} (${profile.orcidUrl}); LinkedIn ${profile.linkedinUrl}.`,
    "/contact",
  );
  profile.education.forEach((e, i) => {
    add(
      `education.${i}`,
      "education",
      `${e.degree}, ${e.institution}, ${e.period}. ${e.grade}.${e.thesis ? ` Thesis: ${e.thesis}.` : ""}`,
      "/about",
    );
  });
  for (const e of experience) {
    add(
      `experience.${e.id}`,
      "experience",
      `${e.role}, ${e.department}, ${e.institution}, ${e.period}. ${e.highlights.join(" ")}`,
      e.href ?? "/about",
    );
  }
  profile.recognition.forEach((r, i) => {
    add(
      `recognition.${i}`,
      "award",
      `${r.title}. ${r.detail}.${r.amount ? ` Amount: ${r.amount}.` : ""}`,
      "/publications",
    );
  });
  const awards = profile.recognition.filter((r) => r.kind === "award");
  add(
    "awards.best-paper",
    "award",
    `${awards.length} best paper awards: ${awards.map((a) => `${a.title} (${a.detail})`).join("; ")}.`,
    "/publications",
  );

  for (const p of publications) {
    if (p.listed === false) continue;
    if (p.status === "under-review") {
      add(
        `publication.${p.id}`,
        "publication",
        `Under review (no details are public yet): ${p.title}`,
        "/publications",
      );
      continue;
    }
    const venue = [p.venue, p.publisher].filter(Boolean).join(", ");
    add(
      `publication.${p.id}`,
      "publication",
      `${p.title}. ${p.authors}. ${venue}, ${p.year}. Status: ${p.status}.${p.doi ? ` DOI: ${p.doi}.` : ""}`,
      "/publications",
    );
  }
  const listed = publications.filter((p) => p.listed !== false);
  const published = listed.filter((p) => p.status === "published");
  add(
    "summary.counts",
    "summary",
    `${published.length} listed papers are published (${published.filter((p) => p.type === "journal").length} journal papers). ${listed.filter((p) => p.status === "under-review").length} manuscript is under review.`,
    "/publications",
  );

  for (const p of patents) {
    const grant = p.status === "granted";
    add(
      grant ? "patent.granted" : `patent.${p.id}`,
      "patent",
      `${p.title}. ${p.summary} Application No. ${p.applicationNo}, filed ${p.year}.${grant ? ` Granted ${p.grantYear} as patent No. ${p.grantNo}.` : " Status: filed."}`,
      "/publications#patents",
    );
  }

  const eff = results.efficiencyProgression;
  for (const d of eff) {
    const hil = d.platform.startsWith("HIL");
    add(
      hil ? "result.hil-efficiency" : `result.efficiency.${slug(`${d.label} ${d.platform}`)}`,
      "result",
      `Average energy-management efficiency, ${d.label} on ${d.platform}: ${d.value}%${d.ideal ? " (ideal case)" : ""}.`,
      "/research/hess-protection#ch4",
    );
  }
  add(
    "result.battery-share",
    "result",
    `Share of battery current: ${results.batteryCurrentShare.passive}% with the passive topology and ${results.batteryCurrentShare.fuzzyRl}% with Fuzzy-RL.`,
    "/research/hess-protection",
  );
  for (const m of results.modeEfficiency) {
    add(
      `result.mode.${slug(m.mode)}`,
      "result",
      `Efficiency in ${m.mode} mode: ${m.baseline}% for the baseline and ${m.proposed}% for the proposed controller.`,
      "/research/hess-protection",
    );
  }
  for (const c of results.charging) {
    add(
      `result.charging.${slug(c.component)}`,
      "result",
      `Charging time of the ${c.component.toLowerCase()}, before and after the sequential CC-CV scheme: ${c.before} seconds and ${c.after} seconds.`,
      "/research/hess-protection",
    );
  }
  for (const r of results.regression) {
    add(
      `result.regression.${slug(r.model)}`,
      "result",
      `${r.model}, split ${r.split}: MSE ${r.mse}, MAE ${r.mae}, R2 ${r.r2}.`,
      "/research/component-digital-twin",
    );
  }

  add(
    "research.hess-setup",
    "research",
    `Test pack: ${paperFacts.pack.battery.chemistry} battery of ${paperFacts.pack.battery.volts} V and ${paperFacts.pack.battery.ampHours} Ah with a supercapacitor of ${paperFacts.pack.supercapacitor.volts} V and ${paperFacts.pack.supercapacitor.farads} F. Supervisory current limit: ${paperFacts.supervisoryLimitAmps} A. Validation platforms: ${Object.values(paperFacts.platforms).join(", ")}.`,
    "/research/hess-protection",
  );
  add(
    "research.twin",
    "research",
    `Dynamic mechanical analysis of the casing material from ${paperFacts.dma.minC} to ${paperFacts.dma.maxC} degrees C. Digital Twin synchronisation error between ${paperFacts.twinSyncError.min} and ${paperFacts.twinSyncError.max}.`,
    "/research/component-digital-twin",
  );
  add(
    "research.embedded",
    "research",
    `Embedded acquisition nodes on ${paperFacts.boards.join(", ")} for the ${paperFacts.project} project.`,
    "/research/embedded-iot",
  );

  for (const n of news) add(`news.${n.id}`, "news", `${n.date}: ${n.text}`, n.href ?? "/");

  add(
    "teaching.faculty",
    "teaching",
    `Courses taught: ${profile.facultyCourses.map((c) => `${c.course}, ${c.institution}, ${c.period}`).join("; ")}.`,
    "/teaching",
  );
  add(
    "teaching.assistant",
    "teaching",
    `Teaching assistant courses at BITS Pilani: ${profile.teachingAssistantCourses.map((c) => `${c.course} (${c.code}), ${c.terms}`).join("; ")}.`,
    "/teaching",
  );

  const seen = new Set();
  for (const f of facts) {
    if (seen.has(f.id)) throw new Error(`facts: duplicate id ${f.id}`);
    seen.add(f.id);
  }
  return facts;
}

/** Reads the data files from disk (used by the command line and by tests). */
export function readData(root = process.cwd()) {
  return Object.fromEntries(
    DATA_FILES.map((name) => [
      name,
      JSON.parse(readFileSync(join(root, "src/data", `${name}.json`), "utf8")),
    ]),
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = resolve(process.argv[2] ?? "dist");
  const facts = buildFacts(readData());
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, "facts.json"), `${JSON.stringify({ facts }, null, 0)}\n`);
  console.log(`facts: ${facts.length} facts written to ${join(dist, "facts.json")}`);
}
