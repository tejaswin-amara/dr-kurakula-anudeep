import type { APIRoute } from "astro";
import profile from "../data/profile.json";
import { listedPublications } from "../lib/publications";
import { researchThreads } from "../lib/site";

/** Plain-text site summary for AI assistants (llms.txt convention). Built from the same data as the pages. */
export const GET: APIRoute = async ({ site }) => {
  const base = site?.href ?? "https://example.com/";
  const url = (p: string) => new URL(p, base).href;
  const pubs = await listedPublications();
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
    `- [Publications](${url("/publications")}): ${pubs.length} listed papers, with BibTeX`,
    `- [CV](${url("/cv")}): education, experience, patents, awards`,
    `- [Teaching](${url("/teaching")}): courses and student research group`,
    `- [About](${url("/about")}): biography and timeline`,
    `- [Contact](${url("/contact")}): email and ORCID`,
  ];
  // The page copy uses non-breaking hyphens (U+2011) to keep names on one line; plain text should use "-".
  const text = `${lines.join("\n")}\n`.replaceAll("\u2011", "-");
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
