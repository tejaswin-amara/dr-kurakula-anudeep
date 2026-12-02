# STRIDE Threat Model — Academic Portfolio

## Scope

Static Astro site hosted on Cloudflare Workers Static Assets (`./dist`) with build-time JSON/Markdown collections and a client-side publication filter + BibTeX clipboard helper.

| Category                   | Threat                                                                                            | Mitigation                                                                                                        | Verification                                  |
| :------------------------- | :------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------- | :-------------------------------------------- |
| **Spoofing**               | Impersonation or spoofed researcher identity                                                      | Canonical ORCID (`0009-0002-7934-1942`), official DOI links, HTTPS via Cloudflare                                 | Link verification (`lychee`)                  |
| **Tampering**              | Compromised CI action or dependency injecting malicious scripts                                   | Minimal dependencies, strict CSP in `public/_headers`, GitHub Actions SHA pinning                                 | `check_pins.py`, `npm audit`                  |
| **Repudiation**            | Unattributed edits to credentials or publication metrics                                          | Git commit history, PR reviews, ADR trail                                                                         | GitHub branch protection                      |
| **Information Disclosure** | Accidental leakage of government IDs, PAN, bank details, DOB, or address from source certificates | `.gitignore` exclusions, `.gitleaks.toml` custom PII rules, Vitest PII-absence assertions, GitHub Secret Scanning | `npm test`, `gitleaks`, `run_secret_scanning` |
| **Denial of Service**      | Traffic spikes knocking portfolio offline                                                         | Fully static assets served from Cloudflare's global edge CDN                                                      | Cloudflare Workers Static Assets              |
| **Elevation of Privilege** | XSS via DOM manipulation in client-side filter script                                             | Use `textContent` and `dataset` attributes only; never `innerHTML` with untrusted input; strict CSP               | Code review + Biome                           |
