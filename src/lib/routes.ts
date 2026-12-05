// Sitemap paths from the page files under src/pages (the glob keys of sitemap.xml.ts, "./news.astro").
// Dynamic routes, the 404 page and endpoint files (llms.txt.ts) are left out.
export function sitemapPaths(files: readonly string[]): string[] {
  return files
    .filter((f) => f.endsWith(".astro"))
    .map((f) =>
      f
        .replace(/^\.\//, "")
        .replace(/\.astro$/, "")
        .replace(/(^|\/)index$/, ""),
    )
    .filter((p) => p !== "404" && !p.includes("["))
    .sort();
}
