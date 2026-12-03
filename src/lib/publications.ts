import { getCollection } from "astro:content";

/** Publications shown on the site: entries with `listed: false` stay in the data but are never rendered. */
export async function listedPublications() {
  return (await getCollection("publications")).map((e) => e.data).filter((p) => p.listed);
}

/** "vol. 51, no. 8, pp. 11689–11707", "e70436" or "" from the optional citation fields. */
export function citationDetail(p: { volume?: string; issue?: string; pages?: string }): string {
  const parts = [p.volume && `vol. ${p.volume}`, p.issue && `no. ${p.issue}`];
  if (p.pages) parts.push(/^\d/.test(p.pages) ? `pp. ${p.pages}` : p.pages);
  return parts.filter(Boolean).join(", ");
}
