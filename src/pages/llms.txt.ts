import type { APIRoute } from "astro";
import profile from "../data/profile.json";
import { llmsText } from "../lib/llms";
import { listedPublications } from "../lib/publications";

/** Plain-text site summary for AI assistants (llms.txt convention). Built from the same data as the pages. */
export const GET: APIRoute = async ({ site }) => {
  const pubs = await listedPublications();
  const text = llmsText({ profile, pubs, base: site?.href ?? "https://example.com/" });
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
