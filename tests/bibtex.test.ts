import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  filterPublications,
  formatDoiUrl,
  type PublicationItem,
  sortPublicationsDesc,
} from '../src/lib/bibtex';

const dataDir = join(process.cwd(), 'src', 'data');
const publications: PublicationItem[] = JSON.parse(
  readFileSync(join(dataDir, 'publications.json'), 'utf8'),
);
const profileRaw = readFileSync(join(dataDir, 'profile.json'), 'utf8');
const profile = JSON.parse(profileRaw) as { stats: Array<{ label: string; value: string }> };
const experienceRaw = readFileSync(join(dataDir, 'experience.json'), 'utf8');
const patentsRaw = readFileSync(join(dataDir, 'patents.json'), 'utf8');

describe('BibTeX and publication helpers', () => {
  it('filters by publication type, awards, and search query', () => {
    const journals = filterPublications(publications, 'journal');
    expect(journals.every((p) => p.type === 'journal')).toBe(true);
    expect(journals.length).toBeGreaterThanOrEqual(4);

    const awards = filterPublications(publications, 'award');
    expect(awards.length).toBe(2);
    expect(awards.every((p) => Boolean(p.award))).toBe(true);

    const roc = filterPublications(publications, 'all', 'ROCASIN');
    expect(roc).toHaveLength(1);
    expect(roc[0].id).toBe('springer-icdsa-2026-rocasin');
  });

  it('sorts publications descending by year without mutating the input array', () => {
    const snapshot = publications.map((p) => p.id);
    const sorted = sortPublicationsDesc(publications);
    expect(publications.map((p) => p.id)).toEqual(snapshot);
    expect(sorted[0].year).toBeGreaterThanOrEqual(sorted[sorted.length - 1].year);
  });

  it('normalizes DOI URLs cleanly', () => {
    expect(formatDoiUrl('10.1002/est2.70436')).toBe('https://doi.org/10.1002/est2.70436');
    expect(formatDoiUrl('https://doi.org/10.1002/ente.70569')).toBe(
      'https://doi.org/10.1002/ente.70569',
    );
    expect(formatDoiUrl(undefined)).toBeNull();
  });
});

describe('Academic data integrity and PII-absence guardrails', () => {
  const combinedData = `${profileRaw}\n${experienceRaw}\n${patentsRaw}\n${JSON.stringify(publications)}`;

  it('keeps profile publication count in sync with publications.json', () => {
    const pubStat = profile.stats.find((s) => s.label === 'Publications');
    expect(pubStat?.value).toBe(String(publications.length));
  });

  it('contains verified official M.Tech. CGPA (8.24) and granted patent number (582152)', () => {
    expect(profileRaw).toContain('8.24 CGPA');
    expect(patentsRaw).toContain('582152');
    expect(patentsRaw).toContain('202211039703');
  });

  it('contains zero Indian PAN, IFSC, or 12-digit grouped national ID patterns', () => {
    expect(combinedData).not.toMatch(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/);
    expect(combinedData).not.toMatch(/\b[A-Z]{4}0[A-Z0-9]{6}\b/);
    expect(combinedData).not.toMatch(/\b[2-9][0-9]{3}[\s-][0-9]{4}[\s-][0-9]{4}\b/);
  });

  it('omits personal mobile numbers and house/PIN address strings', () => {
    expect(combinedData).not.toMatch(/\+91[\s-]?[6-9][0-9]{9}/);
    expect(combinedData).not.toMatch(/\b500078\b/);
    expect(combinedData).not.toMatch(/\b1-120\/35\b/);
  });
});
