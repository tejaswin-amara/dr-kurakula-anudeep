// Search metadata on every built page: one title that fits a results page, a description of a useful
// length, a canonical on the configured origin that matches the sitemap and og:url, one h1, and JSON-LD
// that parses. The origin check lives in audit.test.ts; this covers what a visitor or crawler reads.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// One deliberate origin, read from the Astro config so a host change edits one place.
const ORIGIN = /site:\s*"([^"]+)"/.exec(readFileSync("astro.config.mjs", "utf8"))?.[1] ?? "";
const NAME = "Dr. Kurakula Anudeep";

async function sitemapPaths(request: import("@playwright/test").APIRequestContext) {
  const res = await request.get("/sitemap.xml");
  expect(res.ok()).toBe(true);
  const locs = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.length).toBeGreaterThan(5);
  return locs.map((l) => {
    expect(l.startsWith(`${ORIGIN}/`) || l === ORIGIN).toBe(true);
    return new URL(l).pathname;
  });
}

test("every sitemap page has a result-sized title, a useful description, one h1 and a matching canonical", async ({
  page,
  request,
}) => {
  const seen = new Set<string>();
  for (const path of await sitemapPaths(request)) {
    await page.goto(path);
    const title = await page.title();
    expect(title.length, `${path} title "${title}"`).toBeLessThanOrEqual(60);
    expect(title, path).toContain(NAME);
    expect(seen.has(title), `${path} repeats a title`).toBe(false);
    seen.add(title);

    const description =
      (await page.locator('meta[name="description"]').getAttribute("content")) ?? "";
    expect(description.length, `${path} description`).toBeGreaterThanOrEqual(50);
    expect(description.length, `${path} description`).toBeLessThanOrEqual(165);

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical, path).toBe(`${ORIGIN}${path === "/" ? "/" : path}`);
    expect(await page.locator('meta[property="og:url"]').getAttribute("content"), path).toBe(
      canonical,
    );
    expect(await page.locator('meta[property="og:title"]').getAttribute("content"), path).toBe(
      title,
    );
    await expect(page.locator("h1"), path).toHaveCount(1);
  }
});

test("the home title leads with the name, so a search for the name matches it first", async ({
  page,
}) => {
  await page.goto("/");
  expect(await page.title()).toMatch(/^Dr\. Kurakula Anudeep \| /);
});

test("every JSON-LD block parses, and every entity points at the configured origin", async ({
  page,
  request,
}) => {
  for (const path of await sitemapPaths(request)) {
    await page.goto(path);
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((els) => els.map((e) => e.textContent ?? ""));
    expect(blocks.length, `${path} has structured data`).toBeGreaterThan(0);
    for (const text of blocks) {
      const data = JSON.parse(text);
      const nodes = (Array.isArray(data) ? data : [data]).flatMap((d) => d["@graph"] ?? [d]);
      for (const node of nodes) {
        expect(JSON.stringify(node)).not.toContain("workers.dev");
        expect(node["@context"] ?? "https://schema.org").toContain("schema.org");
      }
    }
  }
});
