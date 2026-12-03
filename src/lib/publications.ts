import { getCollection } from "astro:content";
import type { PublicationItem } from "./bibtex";

/** Publications shown on the site: entries with `listed: false` stay in the data but are never rendered. */
export async function listedPublications() {
  return (await getCollection("publications")).map((e) => e.data).filter((p) => p.listed);
}

/** Return bibliographic detail not already represented by the venue label. */
export function citationDetail(item: PublicationItem): string | null {
  const readField = (key: string): string | null => {
    const match = item.bibtex.match(
      new RegExp(`(?:^|\\n)\\s*${key}\\s*=\\s*[{"']([^}"']+)[}"']`, "i"),
    );
    return match?.[1]?.trim() ?? null;
  };
  const venue = item.venue.toLowerCase();
  const volume = readField("volume");
  const issue = readField("number");
  const pages = readField("pages");
  const parts: string[] = [];
  if (volume && !venue.includes(volume.toLowerCase())) parts.push(`Vol. ${volume}`);
  if (issue && !venue.includes(issue.toLowerCase())) parts.push(`Issue ${issue}`);
  if (pages) parts.push(`pp. ${pages}`);
  return parts.length ? parts.join(", ") : null;
}
