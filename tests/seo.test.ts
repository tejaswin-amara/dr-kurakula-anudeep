import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import patents from "../src/data/patents.json";
import profile from "../src/data/profile.json";
import publications from "../src/data/publications.json";
import { patentsLd, personLd, publicationsLd, thesisLd } from "../src/lib/jsonld";

const site = "https://example.com";
// biome-ignore lint/suspicious/noExplicitAny: test helper over loosely typed JSON-LD
type Item = Record<string, any>;
const items = (publicationsLd(publications as never).itemListElement as Item[]).map((i) => i.item);

describe("Person JSON-LD", () => {
  const p = personLd(profile, site) as Item;
  it("has url, image, ORCID, employer and alma maters", () => {
    expect(p.url).toBe("https://example.com/");
    expect(p.image).toBe("https://example.com/og.png");
    expect(p.identifier).toMatchObject({ propertyID: "ORCID", value: profile.orcid });
    expect(p.sameAs).toContain(profile.orcidUrl);
    expect(p.worksFor.name).toContain("KL University");
    expect(p.alumniOf.map((a: Item) => a.name)).toContain("BITS Pilani, Hyderabad Campus");
  });
});

describe("publication JSON-LD", () => {
  const listed = publications.filter((x: Item) => x.listed !== false);
  it("covers every listed paper and none that are unlisted", () => {
    expect(items).toHaveLength(listed.length);
    const text = JSON.stringify(items);
    for (const x of publications.filter((y: Item) => y.listed === false)) {
      expect(text).not.toContain(x.title);
    }
  });
  it("uses headline, DOI identifier and doi.org sameAs", () => {
    for (const [i, x] of listed.entries()) {
      expect(items[i].headline).toBe(x.title);
      expect(items[i].name).toBeUndefined();
      if (x.doi) {
        expect(items[i].identifier).toMatchObject({ propertyID: "DOI", value: x.doi });
        expect(items[i].sameAs).toBe(`https://doi.org/${x.doi}`);
      }
    }
  });
  it("marks conferences with a publication event and omits absent authors", () => {
    const conf = items.find((i) => i.publication);
    expect(conf["@type"]).toBe("ScholarlyArticle");
    expect(conf.publication["@type"]).toBe("PublicationEvent");
    const review = publications.find((p: Item) => p.status === "under-review");
    const anonymousReview = publicationsLd([{ ...review, authors: undefined }] as never) as Item;
    expect(anonymousReview.itemListElement[0].item.author).toBeUndefined();
  });
});

describe("thesis and patent JSON-LD", () => {
  it("describes the thesis", () => {
    const t = thesisLd(profile, site) as Item;
    expect(t["@type"]).toBe("Thesis");
    expect(t.inSupportOf).toBe("Ph.D.");
    expect(t.sourceOrganization.name).toBe("BITS Pilani, Hyderabad Campus");
  });
  it("lists patents with numbers, filing year and grant year", () => {
    const list = (patentsLd(patents as never) as Item).itemListElement.map((i: Item) => i.item);
    expect(list).toHaveLength(patents.length);
    const granted = list.find((x: Item) => x.creativeWorkStatus === "Granted");
    expect(granted.dateCreated).toBe("2022");
    expect(granted.datePublished).toBe("2026");
    expect(JSON.stringify(granted.identifier)).toContain("582152");
  });
});

describe("public/_headers", () => {
  const text = readFileSync("public/_headers", "utf8");
  const csp = /Content-Security-Policy:\s*(.*)/.exec(text)?.[1] ?? "";
  it("has a strict CSP without unsafe-inline", () => {
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).toBe("frame-ancestors 'none'");
    const astroConfig = readFileSync("astro.config.mjs", "utf8");
    expect(astroConfig).toContain("security:");
    expect(astroConfig).toContain("csp: true");
  });
  it("sets the other security headers", () => {
    for (const h of [
      "X-Content-Type-Options: nosniff",
      "Cross-Origin-Resource-Policy: same-origin",
      "Cross-Origin-Opener-Policy: same-origin",
      "Strict-Transport-Security:",
      "Referrer-Policy:",
      "Permissions-Policy:",
    ]) {
      expect(text).toContain(h);
    }
  });
});
