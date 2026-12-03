# Admin dashboard

A local tool for editing the site's data files without touching JSON by hand.

```bash
npm run admin
```

Open the full link it prints (it ends in `#token=...`). The token is new each time you start it.

## What it edits

The six files in `src/data/`: `profile`, `experience`, `patents`, `publications`, `results`, `paper-facts`.
These feed the home, about, CV, publications, teaching and research pages, the diagrams, `llms.txt` and the structured data.
Text that lives in page templates (`src/pages/*.astro`, `src/lib/site.ts`, the case-study prose) is not covered; edit those in code.

- **Form** view builds a form from the file. Lists have Move up, Move down, Delete and Add item. **Raw JSON** view edits the whole file as text.
- **Save** checks the data first (`scripts/admin/validate.mjs`): field types, required fields, unique ids, DOI and ORCID shape, the "Dr." title, at least one granted patent. Nothing is written if a check fails.
- Each save keeps the previous file in `.admin-backups/` (git-ignored) and formats the file with Biome so `git diff` shows only your edits.

## Safety

- Listens on `127.0.0.1` only. It is not part of the built site and is never deployed.
- Every API call needs the token. Requests with a wrong `Host` or a foreign `Origin` are refused (DNS rebinding and cross-site requests).
- Only the six listed files can be read or written; there is no path input.
- It does not run git, push or deploy. After saving: `npm run verify`, review `git diff`, commit, open a pull request.

## Adding a field the validator does not know

The validator rejects unknown fields on purpose, so a typo does not slip into the data. To add a new field, add it to the spec in `scripts/admin/validate.mjs` and to the template that renders it.
