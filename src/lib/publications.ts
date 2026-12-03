import { getCollection } from "astro:content";

/** Publications shown on the site: entries with `listed: false` stay in the data but are never rendered. */
export async function listedPublications() {
  return (await getCollection("publications")).map((e) => e.data).filter((p) => p.listed);
}
