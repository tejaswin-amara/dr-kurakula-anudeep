import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { z } from "astro/zod";

const publications = defineCollection({
  loader: file("src/data/publications.json"),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    /** Omitted for manuscripts under review: the author list is not shown until publication. */
    authors: z.string().optional(),
    venue: z.string(),
    publisher: z.string(),
    year: z.number().int().min(2015).max(2030),
    type: z.enum(["journal", "conference"]),
    status: z.enum(["published", "accepted", "under-review"]),
    doi: z.string().optional(),
    volume: z.string().optional(),
    issue: z.string().optional(),
    /** Page range or article number (e70436). */
    pages: z.string().optional(),
    award: z.string().optional(),
    tags: z.array(z.string()),
    /** Omitted when there is nothing citable yet (under review). */
    bibtex: z.string().optional(),
    /** false keeps an entry off the site, e.g. student papers awaiting the students' consent. */
    listed: z.boolean().default(true),
  }),
});

const patents = defineCollection({
  loader: file("src/data/patents.json"),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    applicationNo: z.string(),
    grantNo: z.string().optional(),
    status: z.enum(["granted", "filed"]),
    /** Filing year. */
    year: z.number().int(),
    /** Year the patent was granted. */
    grantYear: z.number().int().optional(),
    summary: z.string(),
  }),
});

const experience = defineCollection({
  loader: file("src/data/experience.json"),
  schema: z.object({
    id: z.string(),
    role: z.string(),
    department: z.string(),
    institution: z.string(),
    location: z.string(),
    period: z.string(),
    category: z.enum(["faculty", "research", "fellowship"]),
    highlights: z.array(z.string()),
    featured: z.boolean().optional(),
    href: z.string().optional(),
    highlight: z.string().optional(),
    project: z.string().optional(),
    sponsor: z.string().optional(),
    people: z.array(z.object({ name: z.string(), role: z.string() })).optional(),
  }),
});

const news = defineCollection({
  loader: file("src/data/news.json"),
  schema: z.object({
    id: z.string(),
    /** "YYYY-MM" when the month is on record, otherwise "YYYY". */
    date: z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/),
    text: z.string(),
    href: z.string().startsWith("/").optional(),
  }),
});

export const collections = { publications, patents, experience, news };
