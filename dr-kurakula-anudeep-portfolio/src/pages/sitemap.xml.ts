import type { APIRoute } from "astro";

const modules = import.meta.glob("./**/*.astro");

/** Build date, used as lastmod for every page (the site is rebuilt on each content change). */
const lastmod = new Date().toISOString().slice(0, 10);

export const GET: APIRoute = ({ site }) => {
  const base = site?.href ?? "https://example.com/";
  const paths = Object.keys(modules)
    .map((p) =>
      p
        .replace(/^\.\//, "")
        .replace(/\.astro$/, "")
        .replace(/(^|\/)index$/, ""),
    )
    .filter((p) => p !== "404" && !p.includes("["))
    .sort();
  const urls = paths
    .map((p) => `  <url><loc>${new URL(p, base).href}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
