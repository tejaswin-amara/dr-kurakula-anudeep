# ADR 0003: Strict Zero-PII Policy and Sanitized Public Data

- **Status:** Accepted
- **Date:** 2026-12-02

## Context

Source documentation used to verify credentials includes private personal records (government identity numbers, tax IDs, bank account records, residential addresses, dates of birth, and personal phone numbers).

## Decision

1. Exclude all raw certificates and personal PDFs via `.gitignore`.
2. Publish only academic and professional information: institutional affiliations, degrees/honors, reconciled employment dates, publications, patents, ORCID, LinkedIn, and professional email (`kurakulaanudeep@gmail.com`).
3. Enforce automated regex checks in `.gitleaks.toml` and `tests/bibtex.test.ts` to prevent accidental PII exposure in git history or rendered datasets.

## Consequences

- Safe to open-source or host publicly without leaking sensitive personal identifiers.
- Any downloadable CV placed in `public/` must first be manually scrubbed of personal phone numbers, residential addresses, and government/student ID numbers.
