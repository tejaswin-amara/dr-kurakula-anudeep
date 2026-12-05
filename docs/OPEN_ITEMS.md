# Open Items Needing Author Decisions

These came from comparing the CV, the revised thesis, the certificates and the site data. None contain personal identifiers.

## Wording and evidence

1. **Ph.D. conferral.** Decided 2 Dec 2026: keep "Dr." and "Ph.D. Sep 2021 – Nov 2026" (author's decision).
2. **KSRMCE end date (Jul 2021).** No end-date document was provided.

## Decided 2 Dec 2026 (round 2)

- Thesis title: the revised title.
- DRDO-CARS: project title, PI (Prof. Sandip S. Deshmukh) and co-PIs (Prof. Alivelu Manga Parimi, Prof. Parikshit Sahatiya) are public.
- Paper under review: no author list or BibTeX until it is published.
- Digital Twin page: keep all five sensor inputs.
- Courses and certifications: shown on About and in the CV.
- Patent 582152: filed 2022, granted 2026.
- JRF tenure: Jan 2022 – Jul 2023, as in the CV. ICEFEET 2024 author order: Anudeep, Parimi, Deshmukh, Sahatiya.

## Thesis inconsistencies

Listed with exact locations and corrected wording in `docs/THESIS_ERRATA.md` (ten items, including charging 35% → 65%, 0.75% → 98.5%, Chapter 5 dSPACE validation, journal names, the JRF timing in the author biography and the ICEFEET author order in reference [338]). The site already follows Table 5.1.

Per-mode HIL efficiencies: the thesis text gives simulation values only, so the site shows the rounded abstract values.

## CV corrections (outside this repository)

The CV PDF built by `npm run build:pdf` (CI artifact `cv-pdf`) already uses the certificate values below; it can replace the old PDF.

- M.Tech CGPA: CV 8.29, memo 8.24.
- GCET end: CV 02/2021, certificate 13 Mar 2021.

## Content still needed

Headshot, KL University course list, award and patent certificates, Google Scholar or GitHub links.

Student co-author consent for the four 2026 group papers: pending. The papers are hidden (`"listed": false`) until the students agree.

## v2 rebuild: copy awaiting the author's approval (added 5 Dec 2026)

- Home statement (`profile.json` `statement`): "I work on protecting battery–supercapacitor storage in electric vehicles, from the control loop to the materials around it, and test each controller in real time on Hardware‑in‑the‑Loop rigs." First person; the biography stays in the third person.
- News (`news.json`): seven items built from existing records. Months are given only where the data has them (KL University Jul 2026, Ph.D. Nov 2026); the rest show the year. Exact months for the patent grant, the ICDSA award and the journal papers would sharpen the list.
- Skills added from the CV (self-reported): Matplotlib, Plotly, Google Colab, Fritzing.
- CV figures that differ from the certificates (the site keeps the certificate value): M.Tech. CGPA 8.29 on the CV against 8.24 on the memo; programme start 08/2021 on the CV against Sep 2021; GCET end 02/2021 on the CV against Mar 2021.

## v2 rebuild: owner checks before launch (added 5 Dec 2026)

- Approve or replace the new "How the work connects" intro on `/research`; decide whether the old per-thread "result" line stays beside the key-result tiles (the efficiency figure now appears twice).
- Confirm the related-paper wording on `/research` (hess "6" includes the paper under review).
- Privacy section on `/accessibility`: confirm the wording and Gemini's no-training terms. Reconfirm "Last reviewed 2 December 2026" and the accessibility-tree review claim now that pages are rebuilt.
- Teaching page says "10 course semesters" (derived from data); the CV carries "References available on request".
- Vercel: create the project, add Upstash, set the Production variables and GitHub secrets (`docs/ASSISTANT.md`, README), then check that `api/` imports with `.ts` extensions build (switch to `.js` if not).
- `.ts` import extensions in `api/` and `server/` (26 imports) are kept on purpose: `npm run dev:api` loads them with Node's native type stripping, which needs the extension. Community reports (not Vercel documentation) say Vercel's Node runtime can fail on `.ts` specifiers and prefers `.js`. If the first deploy returns 500 with ERR_MODULE_NOT_FOUND or "unknown file extension", rewrite the specifiers to `.js` (tsc, Vitest and Vercel resolve them to the `.ts` files) and run `dev:api` through a loader such as `tsx`.
- Not built: the research-block editor in the admin (plan section 12). It needs the research prose moved out of the `.astro` pages into `src/data/research/*.json` first, which should wait for the owner's copy approval above. Until then the admin edits only the existing data files.
- Lighthouse after the v2 hero (5 Dec 2026, local `dist`, 12 pages plus `/ask`): performance 95–100, accessibility 100, best practices 96, SEO 100 (`/ask` is `noindex` by design).
