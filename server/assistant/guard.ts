// Checks on the model's reply, run before anything is streamed to the visitor (section 9.4, step 5):
// shape and length, no HTML, unknown ids dropped, every number grounded in a cited fact, no PII.
import { CARD_KINDS, extractNumbers } from "../../scripts/build-facts.mjs";
import type { Fact } from "./corpus.ts";
import { MAX_CARDS, MAX_WORDS } from "./prompt.ts";

export const SAFE_ANSWER = "I could not answer that reliably from the site's data.";
const FALLBACK_CARDS = ["page.research", "page.publications"];

type Card = { type: string; id: string };
export type Draft = { answer: string; citations: string[]; cards: Card[]; refused: boolean };
export type Checked = { ok: true; value: Draft } | { ok: false; reason: string };

const MAX_ANSWER_CHARS = 1500;

function parseJson(raw: string): unknown {
  const text = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Numbers the answer states itself: list markers, [bracketed refs] and fact ids do not count. */
export function answerNumbers(answer: string, facts: Fact[]): string[] {
  let text = answer.replace(/^\s*\d+[.)]\s+/gm, "").replace(/\[[^\]]*\]/g, " ");
  for (const f of facts) {
    text = text.split(f.id).join(" ");
    // A bare slug such as "ajse-2026-frl" for "publication.ajse-2026-frl" is an id too.
    const slug = f.id.slice(f.id.indexOf(".") + 1);
    if (slug.length >= 6 && slug.includes("-")) text = text.split(slug).join(" ");
  }
  return extractNumbers(text);
}

const PII = [
  /\b[A-Z]{5}[0-9]{4}[A-Z]\b/, // PAN
  /\b[A-Z]{4}0[A-Z0-9]{6}\b/, // IFSC
  /\b[2-9][0-9]{3}[\s-][0-9]{4}[\s-][0-9]{4}\b/, // 12-digit grouped ID
  /\+\d{1,3}[\s-]?\d[\d\s-]{7,}/, // international phone
  /(?<!\d)[6-9]\d{9}(?!\d)/, // ten-digit mobile
  /date of birth|\bd\.?o\.?b\b|aadhaar|aadhar|passport|home address|bank account/i,
];

/** True when the answer holds a PII pattern that no cited fact contains verbatim. */
function hasPii(answer: string, cited: Fact[]): boolean {
  const factText = cited.map((f) => f.text).join("\n");
  return PII.some((re) => {
    const g = new RegExp(re.source, `${re.flags.replace("g", "")}g`);
    for (const m of answer.matchAll(g)) if (!factText.includes(m[0])) return true;
    return false;
  });
}

export function checkDraft(raw: string, facts: Fact[]): Checked {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const o = parseJson(raw) as Record<string, unknown> | undefined;
  if (!o || typeof o !== "object" || Array.isArray(o)) return { ok: false, reason: "not-json" };
  const { answer, citations, cards, refused } = o;
  if (typeof answer !== "string" || typeof refused !== "boolean")
    return { ok: false, reason: "shape" };
  if (!Array.isArray(citations) || !Array.isArray(cards)) return { ok: false, reason: "shape" };
  const text = answer.trim();
  if (!text || text.length > MAX_ANSWER_CHARS) return { ok: false, reason: "length" };
  if (text.split(/\s+/).length > MAX_WORDS) return { ok: false, reason: "words" };
  if (/<\/?[a-z!][^>]*>/i.test(text) || /javascript:/i.test(text))
    return { ok: false, reason: "html" };

  // Unknown ids are dropped, not fatal.
  const cited = [
    ...new Set(citations.filter((c): c is string => typeof c === "string" && byId.has(c))),
  ];
  const shown: Card[] = [];
  for (const c of cards) {
    const card = c as Partial<Card> | null;
    if (!card || typeof card.type !== "string" || typeof card.id !== "string") continue;
    const fact = byId.get(card.id);
    if (!fact || !CARD_KINDS.includes(card.type) || fact.kind !== card.type) continue;
    if (shown.some((s) => s.id === card.id)) continue;
    shown.push({ type: card.type, id: card.id });
    if (shown.length === MAX_CARDS) break;
  }

  const citedFacts = cited.map((id) => byId.get(id) as Fact);
  if (!refused && citedFacts.length === 0) return { ok: false, reason: "uncited" };
  const allowed = new Set(citedFacts.flatMap((f) => f.numbers));
  const stray = answerNumbers(text, facts).filter((n) => !allowed.has(n));
  if (stray.length > 0) return { ok: false, reason: "number" };
  if (hasPii(text, citedFacts)) return { ok: false, reason: "pii" };
  return { ok: true, value: { answer: text, citations: cited, cards: shown, refused } };
}

export function fallbackDraft(): Draft {
  return {
    answer: SAFE_ANSWER,
    citations: [],
    cards: FALLBACK_CARDS.map((id) => ({ type: "page", id })),
    refused: true,
  };
}
