export interface PublicationItem {
  id: string;
  title: string;
  authors?: string;
  venue: string;
  publisher: string;
  year: number;
  type: "journal" | "conference";
  status: "published" | "accepted" | "under-review";
  doi?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  award?: string;
  tags: string[];
  bibtex?: string;
}

export type PublicationFilter = "all" | "journal" | "conference" | "award";
export type PublicationStatusFilter = "all" | PublicationItem["status"];

/** The lower-cased text the keyword search looks through. */
export function searchText(item: PublicationItem): string {
  return `${item.title} ${item.venue} ${item.publisher} ${item.tags.join(" ")} ${item.year}`.toLowerCase();
}

/** The one filter rule, shared by the tested helper below and the page script (which reads data attributes). */
export function matchesFilter(
  entry: { type: string; award: boolean; search: string; status?: string },
  filter: string,
  query = "",
  status = "all",
): boolean {
  const normalizedQuery = query.trim().toLowerCase();
  const typeMatch = filter === "all" || (filter === "award" ? entry.award : entry.type === filter);
  const statusMatch = status === "all" || entry.status === status;
  return typeMatch && statusMatch && entry.search.includes(normalizedQuery);
}

export function filterPublications(
  items: readonly PublicationItem[],
  filter: PublicationFilter,
  query = "",
  status: PublicationStatusFilter = "all",
): PublicationItem[] {
  return items.filter((item) =>
    matchesFilter(
      {
        type: item.type,
        award: Boolean(item.award),
        search: searchText(item),
        status: item.status,
      },
      filter,
      query,
      status,
    ),
  );
}

/** Query string (without "?") for the filter state; empty when nothing is filtered. */
export function buildFilterQuery(filter: string, query: string, status = "all"): string {
  const next = new URLSearchParams();
  if (filter !== "all") next.set("type", filter);
  if (query.trim()) next.set("q", query.trim());
  if (status !== "all") next.set("status", status);
  return next.toString();
}

/**
 * Venue, publisher and status for a reference line. Status shows only when it is not the
 * default "published", once; a publisher that just repeats the status is dropped.
 */
export function citationParts(item: PublicationItem): {
  venue: string;
  publisher?: string;
  status?: string;
} {
  const label = item.status === "published" ? undefined : item.status.replace("-", " ");
  const repeats = (text: string) => label !== undefined && text.trim().toLowerCase() === label;
  // A venue such as "Manuscript under review" already says the status.
  const status = label && item.venue.toLowerCase().includes(label) ? undefined : label;
  return {
    venue: item.venue,
    publisher: !item.publisher || repeats(item.publisher) ? undefined : item.publisher,
    status,
  };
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
