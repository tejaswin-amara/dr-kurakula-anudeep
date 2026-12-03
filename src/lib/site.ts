export const nav = [
  { href: "/", label: "Home" },
  { href: "/research", label: "Research" },
  { href: "/publications", label: "Publications" },
  { href: "/experience", label: "Teaching" },
  { href: "/group", label: "Group" },
  { href: "/cv", label: "CV" },
  { href: "/contact", label: "Contact" },
] as const;

/** Built by scripts/export-cv-pdf.mjs after astro build. */
export const cvPdfPath = "/cv/Kurakula_Anudeep_CV.pdf";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Sorts roles newest first by the start of `period` ("Jul 2026 – Present"). */
export function byStartDesc<T extends { period: string }>(items: T[]): T[] {
  const start = (p: string) => {
    const [m, y] = p.split(" ");
    return Number(y) * 12 + MONTHS.indexOf(m);
  };
  return [...items].sort((a, b) => start(b.period) - start(a.period));
}
