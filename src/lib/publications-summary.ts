// The sentence under the publications heading. Counts are passed in from src/lib/facts.ts and the
// patents data, so no number is typed into a template.
export function publicationsStandfirst(
  counts: { published: number; accepted: number; underReview: number },
  patents: readonly unknown[],
): string {
  return `${counts.published} published papers, ${counts.accepted} accepted and ${counts.underReview} under review, and ${patents.length} Indian patents, on hybrid energy storage, Digital Twins, intelligent control and embedded systems.`;
}
