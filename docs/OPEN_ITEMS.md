# Open Items Needing Author Decisions

These came from comparing the CV, the revised thesis, the certificates and the site data. None contain personal identifiers.

## Wording and evidence

1. **Ph.D. conferral.** The BITS letters dated 16 Jul 2026 say the thesis was submitted and under examination; the revised thesis is dated 30 Nov 2026. No uploaded document shows the degree conferred. The site uses "Dr." (`profile.json` `name`) and "Ph.D. ... Sep 2021 – Nov 2026" (`education[0]`). Keep, or change to "thesis submitted" until the award letter is available.
2. **KSRMCE end date (Jul 2021).** No end-date document was provided.

## Thesis inconsistencies

Listed with exact locations and corrected wording in `docs/THESIS_ERRATA.md` (charging 35% should be 65%, 0.75% should be 98.5%, Chapter 5 includes dSPACE validation, two journal names). The site already follows Table 5.1.

Per-mode HIL efficiencies: the thesis text gives simulation values only, so the site shows the rounded abstract values.

## CV corrections (outside this repository)

The CV PDF built by `npm run build` (`/cv/Kurakula_Anudeep_CV.pdf`) already uses the certificate values below; it can replace the old PDF.

- M.Tech CGPA: CV 8.29, memo 8.24.
- JRF start: CV 01/2022, letter 01 Feb 2022.
- GCET end: CV 02/2021, certificate 13 Mar 2021.

## Content still needed

Headshot, KL University course list, award and patent certificates, Google Scholar or GitHub links, student co-author consent for the four 2026 group papers, public-release limits for DRDO-CARS details.
