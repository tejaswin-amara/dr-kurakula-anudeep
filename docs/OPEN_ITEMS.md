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

Student co-author consent for the 2026 group papers: not documented anywhere in the repository. The papers were removed from every tracked file on this branch; see `docs/CONSENT_REMOVAL.md`. Adding one back needs written consent from every co-author first.

## Home page facts (6 Dec 2026)

- The home page now reads "Ph.D., BITS Pilani (2026). Formerly Junior Research Fellow on the DRDO‑CARS project." in place of "Former Research Associate ... DRDO CAS". It is built from `profile.json`, `experience.json` and `paper-facts.json` in `src/lib/facts.ts`.
- The earlier home wording ("8 published, 4 more accepted, 1 under review") was replaced on 6 Dec 2026 by the author's counts (see the last item: 15 in total). No page states a count of student or group papers. `tests/facts.test.ts` and `tests/counts.spec.ts` fail if a withheld title (checked by hash) or such a count appears.
- **Chart contrast resolved (6 Dec 2026).** Commit `39c9c5a` changes the light-theme `--chart-2` and `--chart-3` tokens to `#b07200` and `#738079`, respectively. Their contrast against the drafting-paper background is approximately 3.7:1 and 3.8:1. `tests/contrast.test.ts` now asserts that all chart series colours meet the 3:1 minimum in both themes. No author colour decision remains.
- **Figures quoted in prose but not in `results.json`.** `hess-protection.astro` says the supercapacitor was "left 50% undercharged" and reaches "99 to 100% state of charge on dSPACE" (line 150; line 280 repeats only the 50%). Neither value is in `src/data/results.json`, so `tests/facts.test.ts` lists 50 as a known exception. Confirm both against the thesis, then add them to `results.json` and read them from there.
- **Credentials without a source field.** `profile.json` states "10.0 CGPA (Coursework)", "8.24 CGPA" and "72.47%"; unlike `results.json` there is no `_source`. Check them against the certificates.
- **Consent-pending student papers (resolved by removal, owner action still open).** No consent is documented, so the entries, the four-paper count (teaching, embedded-iot) and the embedded-iot tile were removed from the public tree. Still open for the owner: (a) the git history up to 586f50d still holds the titles, and rewriting it needs your explicit authorization (`docs/CONSENT_REMOVAL.md`, section "Proposal"); (b) once all co-authors consent in writing, send the details and the entries can be re-added; (c) README.md, docs/EVIDENCE_MATRIX.md, docs/FRONTEND_AUDIT.md, docs/HOSTING_RECONCILIATION.md and docs/IMPROVEMENT_PLAN.md still describe the old `listed: false` set-up (no titles, but wording is stale).
- **Paper counts updated from the author (6 Dec 2026).** The home stats now read 5 journal papers (3 SCI, 2 UGC CARE, 1 more under review), 9 conference papers (3 published, 6 accepted) and 2 patents. The counts live in `src/data/paper-facts.json` (`declaredCounts`) and `indexing` on each journal in `publications.json`. Please confirm: (a) which journal is SCI and which is UGC CARE (set from the author's 3 and 2: Arabian Journal for Science and Engineering, Energy Storage and Energy Technology as SCI; the 2019 and 2020 journals as UGC CARE); (b) the six accepted conference papers: none is entered in `publications.json` now, so the author's figure of 6 cannot be verified from the data files; send details only for papers whose co-authors agree to disclosure; (c) the sentence "Submitted 18 various IEEE and Springer conference papers in 2026" (experience, shown on CV and About) is the author's own figure, read by `src/lib/facts.ts` from that sentence (`conferencePapersSubmitted2026`) and not verifiable here; it counts submissions, not acceptances, and is different from the 9 conference papers. The older "four accepted" copy was removed from teaching and embedded-iot.

- Combined count 15 = 5 journal + 9 conference + 1 under review (client's figure; it includes accepted and under-review work, so the label is "Papers in total", not "published"). "Scopus indexed" under Conferences was requested by the author; please confirm it holds for all nine.

## Decided 8 Dec 2026 (round 3)

- KL University start: July 2026 (the profile PDF's August is not used).
- Best paper award: ICDSA 2025 (confirmed on the conference's award page).
- M.Tech CGPA: 8.24.
- BITS Pilani experience entry runs to "Present"; the Ph.D. education line keeps "Sep 2021 – Nov 2026" from round 1.
- DRDO-CARS: ten machine learning techniques.
- Profile headline: the three titles "HIL Tester, Research Associate, Assistant professor" are all correct. The site shows only "Assistant Professor" today; add the other two where the author wants them.
- DRDO CAS: the Centre for Advanced Systems, Hyderabad (author's wording). The site names it only on the HESS research page and uses "DRDO-CARS" as the project label; it never expands CARS.
- Still unverified, needs the author: Journal of Engineering Sciences 2019 page range (site 509–514; one issue listing showed 463–468).

## Count reconciliation (9 Dec 2026)

`src/lib/facts.ts` is the one source for every displayed count: 5 published journal papers (3 SCI, 2 UGC CARE), 3 published conference papers, 6 accepted conference papers not listed (author-declared), 1 under review, 2 patents. Home total 15 = 5 + (3 + 6) + 1. `/publications` lists 9 = 5 + 3 + 1 and now says so beside its heading. The consent-pending count is omitted from every page by design.

## Research figures with no source in the repository (9 Dec 2026)

1. The thesis file is not in the repository, so these cannot be verified here: Q-learning with 10 discrete load-current states and 21 discrete current corrections, alpha 0.1, gamma 0.95 (Chapter 4, Eq 4.11); the unregulated transient split 1.85 / 2.462 A (Chapter 3); "MATLAB/Simulink 2023b" and "the passive baseline comes from simulation" (Table 5.1).
2. Digital Twin data: 100,000 interpolated points, 80,000/20,000 split (70,000/30,000 for XGBoost), strips 50 x 10 x 2 mm (Chapter 7).
3. `embedded-iot` says eight regression models on DRDO-CARS, but Profile_6.pdf and the 8 Dec decision say ten techniques (the eight belong to the Chapter 7 benchmark). Decide the wording and the "8 Regression models compared" tile.
4. Values in `results.json` and `paper-facts.json` cite the thesis but carry no page or table reference.
