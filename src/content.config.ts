import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const publications = defineCollection({
  loader: file('src/data/publications.json'),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    authors: z.string(),
    venue: z.string(),
    publisher: z.string(),
    year: z.number().int().min(2015).max(2030),
    type: z.enum(['journal', 'conference']),
    status: z.enum(['published', 'accepted', 'under-review']),
    doi: z.string().optional(),
    award: z.string().optional(),
    tags: z.array(z.string()),
    bibtex: z.string(),
  }),
});

const patents = defineCollection({
  loader: file('src/data/patents.json'),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    applicationNo: z.string(),
    grantNo: z.string().optional(),
    status: z.enum(['granted', 'filed']),
    year: z.number().int(),
    summary: z.string(),
  }),
});

const experience = defineCollection({
  loader: file('src/data/experience.json'),
  schema: z.object({
    id: z.string(),
    role: z.string(),
    department: z.string(),
    institution: z.string(),
    location: z.string(),
    period: z.string(),
    category: z.enum(['faculty', 'research', 'fellowship']),
    highlights: z.array(z.string()),
  }),
});

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    period: z.string(),
    institution: z.string(),
    tags: z.array(z.string()),
    featured: z.boolean().default(false),
  }),
});

export const collections = { publications, patents, experience, projects };
