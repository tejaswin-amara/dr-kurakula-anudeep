// Shared helpers for the paper diagrams. Everything is computed at build time.

/** Greedy word wrap by character count (the diagram text is short, so a fixed average width is enough). */
export function wrap(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (line && `${line} ${w}`.length > maxChars) {
      lines.push(line);
      line = w;
    } else {
      line = line ? `${line} ${w}` : w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export const NB = " ";
export const MINUS = "−";
/** Line height in user units for 14-unit body text. */
export const LH = 19;

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
export function numberWord(n: number): string {
  return WORDS[n] ?? String(n);
}

/** Lowercase the capital that starts each ordinary word, so a sentence reads naturally, but keep
 *  acronyms, camel-case names and units as written ("EV", "LSTM", "XGBoost", "6 A", "Q-learning"). */
export function lowerKeepingAcronyms(text: string): string {
  return text
    .split(" ")
    .map((w) => (/^[A-Z][a-z]/.test(w) ? w[0].toLowerCase() + w.slice(1) : w))
    .join(" ");
}
