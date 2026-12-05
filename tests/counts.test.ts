// Counts and indexes on the rebuilt pages equal the data (docs/REBUILD_PLAN.md sections 8.4, 8.5, 8.9):
// the publications header, the teaching semester count, the sitemap, llms.txt and the page JSON-LD.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import news from "../src/data/news.json";
import patents from "../src/data/patents.json";
import profile from "../src/data/profile.json";
import publications from "../src/data/publications.json";
import { paperCounts } from "../src/lib/facts";
import { contactPageLd, newsLd, profilePageLd } from "../src/lib/jsonld";
import { llmsText } from "../src/lib/llms";
import { publicationsStandfirst } from "../src/lib/publications-summary";
import { sitemapPaths } from "../src/lib/routes";
import { assistedCourses, semesterCount } from "../src/lib/teaching";

const site = "https://example.com";

function pageFiles(dir: string, prefix = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? pageFiles(join(dir, e.name), `${prefix}${e.name}/`)
      : [`./${prefix}${e.name}`],
  );
}

describe("publications standfirst", () => {
  const text = publicationsStandfirst(paperCounts, patents);
  it("states published, accepted and under-review counts from the data", () => {
    expect(text).toContain(`${paperCounts.published} published papers`);
    expect(text).toContain(`${paperCounts.accepted} accepted`);
    expect(text).toContain(`${paperCounts.underReview} under review`);
  });
  it("counts only listed, published papers as published", () => {
    const listedPublished = publications.filter(
      (p) => p.status === "published" && p.listed !== false,
    ).length;
    expect(paperCounts.published).toBe(listedPublished);
  });
  it("counts the patents in the data", () => {
    expect(text).toContain(`${patents.length} Indian patents`);
  });
});

describe("teaching semesters", () => {
  it("counts one semester per academic year in the course terms", () => {
    const fromData = profile.teachingAssistantCourses.reduce(
      (n, c) => n + (c.terms.match(/\d{4}–\d{2}/g)?.length ?? 0),
      0,
    );
    expect(semesterCount).toBe(fromData);
    expect(assistedCourses).toHaveLength(profile.teachingAssistantCourses.length);
  });
});

describe("sitemap paths", () => {
  const paths = sitemapPaths(pageFiles(join(process.cwd(), "src/pages")));
  it("includes the news page and the rebuilt routes", () => {
    for (const p of [
      "",
      "news",
      "publications",
      "teaching",
      "about",
      "cv",
      "contact",
      "accessibility",
    ])
      expect(paths, p).toContain(p);
  });
  it("leaves out the 404 page, dynamic routes and endpoints", () => {
    expect(paths).not.toContain("404");
    expect(paths.some((p) => p.includes("["))).toBe(false);
    expect(paths.some((p) => p.includes("llms") || p.includes("sitemap"))).toBe(false);
  });
});

describe("llms.txt", () => {
  const pubs = publications.filter((p) => p.listed !== false);
  const text = llmsText({ profile, pubs, base: `${site}/` });
  it("links the news page and the accessibility statement", () => {
    expect(text).toContain(`${site}/news`);
    expect(text).toContain(`${site}/accessibility`);
  });
  it("states the listed paper count and never names an unlisted paper", () => {
    expect(text).toContain(`${pubs.length} listed papers`);
    for (const p of publications.filter((x) => x.listed === false))
      expect(text).not.toContain(p.title);
  });
});

describe("page JSON-LD", () => {
  it("lists every news item with its date", () => {
    const ld = newsLd(news, site) as { itemListElement: { item: { datePublished: string } }[] };
    expect(ld.itemListElement).toHaveLength(news.length);
    expect(ld.itemListElement.map((i) => i.item.datePublished).sort()).toEqual(
      news.map((n) => n.date).sort(),
    );
  });
  it("describes the about page as a profile page of the person", () => {
    const ld = profilePageLd(site, "/about", "About") as Record<string, unknown>;
    expect(ld["@type"]).toBe("ProfilePage");
    expect(ld.mainEntity).toEqual({ "@id": `${site}/#person` });
  });
  it("describes the contact page with the public email only", () => {
    const ld = contactPageLd(profile, site) as Record<string, unknown>;
    expect(ld["@type"]).toBe("ContactPage");
    const text = JSON.stringify(ld);
    expect(text).toContain(profile.email);
    expect(text).not.toMatch(/telephone|address/i);
  });
});
