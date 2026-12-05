// Builders for the schema.org JSON-LD payloads. Pure functions: pages pass in data, tests call them directly.

type Json = Record<string, unknown>;

export interface LdProfile {
  name: string;
  institution: string;
  orcid: string;
  orcidUrl: string;
  linkedinUrl: string;
  researchInterests: readonly string[];
  education: readonly { degree: string; institution: string; thesis?: string }[];
}

export interface LdPublication {
  id: string;
  title: string;
  authors?: string;
  venue: string;
  publisher: string;
  year: number;
  type: "journal" | "conference";
  status: "published" | "accepted" | "under-review";
  doi?: string;
  award?: string;
  listed?: boolean;
}

export interface LdPatent {
  id: string;
  title: string;
  applicationNo: string;
  grantNo?: string;
  status: "granted" | "filed";
  year: number;
  grantYear?: number;
  summary: string;
}

const CONTEXT = "https://schema.org";

/** Absolute URL on the site, without a trailing slash for the home page. */
function siteUrl(site: string | URL, path = ""): string {
  return new URL(path, site).href;
}

function personId(site: string | URL): string {
  return `${siteUrl(site, "/")}#person`;
}

function doiOf(doi: string): string {
  return doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
}

export function personLd(profile: LdProfile, site: string | URL): Json {
  const alumni = [...new Set(profile.education.map((e) => e.institution))].map((name) => ({
    "@type": "CollegeOrUniversity",
    name,
  }));
  return {
    "@context": CONTEXT,
    "@type": "Person",
    "@id": personId(site),
    name: profile.name,
    url: siteUrl(site, "/"),
    image: siteUrl(site, "/og.png"),
    jobTitle: "Assistant Professor",
    worksFor: { "@type": "CollegeOrUniversity", name: profile.institution },
    affiliation: { "@type": "CollegeOrUniversity", name: profile.institution },
    alumniOf: alumni,
    identifier: {
      "@type": "PropertyValue",
      propertyID: "ORCID",
      value: profile.orcid,
      url: profile.orcidUrl,
    },
    sameAs: [profile.orcidUrl, profile.linkedinUrl],
    knowsAbout: [...profile.researchInterests],
  };
}

function authorsOf(authors?: string): Json[] {
  return (authors ?? "")
    .split(", ")
    .filter(Boolean)
    .map((name) => ({ "@type": "Person", name }));
}

function articleLd(p: LdPublication): Json {
  const out: Json = {
    "@type": "ScholarlyArticle",
    headline: p.title,
    datePublished: String(p.year),
  };
  if (p.publisher) out.publisher = { "@type": "Organization", name: p.publisher };
  const authors = authorsOf(p.authors);
  if (authors.length) out.author = authors;
  // No venue for a manuscript under review.
  if (p.status === "under-review") out.creativeWorkStatus = "Under review";
  else if (p.type === "journal") {
    out.isPartOf = { "@type": "Periodical", name: p.venue };
  } else {
    out.publication = {
      "@type": "PublicationEvent",
      name: p.venue,
      startDate: String(p.year),
    };
  }
  if (p.status !== "published")
    out.creativeWorkStatus = p.status === "accepted" ? "Accepted" : "Under review";
  if (p.award) out.award = p.award;
  if (p.doi) {
    const doi = doiOf(p.doi);
    out.identifier = { "@type": "PropertyValue", propertyID: "DOI", value: doi };
    out.sameAs = `https://doi.org/${doi}`;
  }
  return out;
}

/** Every listed paper; `listed: false` entries never appear. */
export function publicationsLd(pubs: readonly LdPublication[]): Json {
  const listed = pubs.filter((p) => p.listed !== false);
  return {
    "@context": CONTEXT,
    "@type": "ItemList",
    itemListElement: listed.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: articleLd(p),
    })),
  };
}

export function thesisLd(profile: LdProfile, site: string | URL): Json | null {
  const phd = profile.education.find((e) => e.degree.startsWith("Ph.D.") && e.thesis);
  if (!phd?.thesis) return null;
  return {
    "@context": CONTEXT,
    "@type": "Thesis",
    name: phd.thesis,
    headline: phd.thesis,
    url: siteUrl(site, "/research/hess-protection"),
    inSupportOf: "Ph.D.",
    sourceOrganization: { "@type": "CollegeOrUniversity", name: phd.institution },
    author: { "@id": personId(site) },
  };
}

function patentLd(p: LdPatent): Json {
  const identifier: Json[] = [
    {
      "@type": "PropertyValue",
      propertyID: "Indian patent application number",
      value: p.applicationNo,
    },
  ];
  if (p.grantNo) {
    identifier.push({
      "@type": "PropertyValue",
      propertyID: "Indian patent grant number",
      value: p.grantNo,
    });
  }
  const out: Json = {
    "@type": "CreativeWork",
    name: p.title,
    description: p.summary,
    identifier,
    dateCreated: String(p.year),
    creativeWorkStatus: p.status === "granted" ? "Granted" : "Filed",
  };
  if (p.grantYear) out.datePublished = String(p.grantYear);
  return out;
}

export function patentsLd(patents: readonly LdPatent[]): Json {
  return {
    "@context": CONTEXT,
    "@type": "ItemList",
    itemListElement: patents.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: patentLd(p),
    })),
  };
}

/** A page that is about the person (About, CV): points at the Person node of the home page. */
export function profilePageLd(site: string | URL, path: string, name: string): Json {
  return {
    "@context": CONTEXT,
    "@type": "ProfilePage",
    name,
    url: siteUrl(site, path),
    mainEntity: { "@id": personId(site) },
  };
}

/** The contact page lists the public email only (no phone, no street address). */
export function contactPageLd(profile: { name: string; email: string }, site: string | URL): Json {
  return {
    "@context": CONTEXT,
    "@type": "ContactPage",
    name: `Contact ${profile.name}`,
    url: siteUrl(site, "/contact"),
    mainEntity: { "@id": personId(site), email: profile.email },
  };
}

export interface LdNews {
  id: string;
  date: string;
  text: string;
  href?: string;
}

/** News as an ItemList; `date` stays as written ("2026-07" or "2026"), which schema.org accepts. */
export function newsLd(items: readonly LdNews[], site: string | URL): Json {
  return {
    "@context": CONTEXT,
    "@type": "ItemList",
    name: "News",
    itemListElement: items.map((n, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "NewsArticle",
        headline: n.text,
        datePublished: n.date,
        author: { "@id": personId(site) },
        ...(n.href ? { url: siteUrl(site, n.href) } : {}),
      },
    })),
  };
}
