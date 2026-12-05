// Plain-text site summary for AI assistants (the llms.txt convention), built from the same data as the pages.
import { researchThreads } from "./site";

export function llmsText(input: {
  profile: { name: string; headline: string; role: string; institution: string };
  pubs: readonly unknown[];
  base: string;
}): string {
  const { profile, pubs, base } = input;
  const url = (p: string) => new URL(p, base).href;
  const lines = [
    `# ${profile.name}`,
    "",
    `> ${profile.headline}`,
    "",
    `${profile.role}, ${profile.institution}.`,
    "",
    "## Research",
    ...researchThreads.map((t) => `- [${t.title}](${url(t.href)}): ${t.text}`),
    "",
    "## Pages",
    `- [Publications](${url("/publications")}): ${pubs.length} listed papers, with BibTeX, and Indian patents`,
    `- [News](${url("/news")}): dated updates`,
    `- [CV](${url("/cv")}): education, experience, patents, awards`,
    `- [Teaching](${url("/teaching")}): courses and student research group`,
    `- [About](${url("/about")}): biography and timeline`,
    `- [Contact](${url("/contact")}): email and ORCID`,
    `- [Accessibility and privacy](${url("/accessibility")}): accessibility statement and privacy notice`,
  ];
  // The page copy uses non-breaking hyphens (U+2011) to keep names on one line; plain text should use "-".
  return `${lines.join("\n")}\n`.replaceAll("‑", "-");
}
