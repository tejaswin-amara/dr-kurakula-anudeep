export interface PublicationItem {
  id: string;
  title: string;
  authors: string;
  venue: string;
  publisher: string;
  year: number;
  type: "journal" | "conference";
  status: "published" | "accepted" | "under-review";
  doi?: string;
  award?: string;
  tags: string[];
  bibtex: string;
}

type PublicationFilter = "all" | "journal" | "conference" | "award";

export function filterPublications(
  items: readonly PublicationItem[],
  filter: PublicationFilter,
  query = "",
): PublicationItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  return items.filter((item) => {
    const matchesFilter =
      filter === "all" || (filter === "award" ? Boolean(item.award) : item.type === filter);

    if (!matchesFilter) return false;
    if (!normalizedQuery) return true;

    const haystack =
      `${item.title} ${item.venue} ${item.publisher} ${item.tags.join(" ")} ${item.year}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function sortPublicationsDesc(items: readonly PublicationItem[]): PublicationItem[] {
  return [...items].sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    if (Boolean(b.award) !== Boolean(a.award))
      return Number(Boolean(b.award)) - Number(Boolean(a.award));
    return a.title.localeCompare(b.title);
  });
}

export function formatDoiUrl(doi?: string): string | null {
  if (!doi) return null;
  const cleaned = doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  return cleaned ? `https://doi.org/${cleaned}` : null;
}

/** Fields used by the compact reference-list renderer. */
export function citationParts(item: PublicationItem): {
  venue: string;
  publisher: string;
  status: string | null;
} {
  return {
    venue: item.venue,
    publisher: item.publisher,
    status: item.status === "published" ? null : item.status.replace("-", " "),
  };
}

/** Plain-text index for client-side publication filtering. */
export function searchText(item: PublicationItem): string {
  return [
    item.title,
    item.authors,
    item.venue,
    item.publisher,
    item.year,
    ...item.tags,
    item.award ?? "",
    item.status,
  ]
    .join(" ")
    .toLowerCase();
}
