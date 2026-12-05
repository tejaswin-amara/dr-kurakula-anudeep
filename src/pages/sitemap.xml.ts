import type { APIRoute } from "astro";
import { sitemapPaths } from "../lib/routes";

const modules = import.meta.glob("./**/*.astro");

export const GET: APIRoute = ({ site }) => {
  const base = site?.href ?? "https://example.com/";
  const urls = sitemapPaths(Object.keys(modules))
    .map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`)
    .join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
