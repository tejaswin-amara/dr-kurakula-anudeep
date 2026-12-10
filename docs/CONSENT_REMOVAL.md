# Removal of consent-pending student papers

Date: 9 Dec 2026. Branch: the Agent 3 worktree branch cut from `hardening/post-pr83-followup` (main at 586f50d).

## Why

Four 2026 conference papers by students in the group (status "accepted") were kept in `src/data/publications.json` with `listed: false`. That hid them from the built site, but the repository is public, so the titles, venues and BibTeX were readable in the source, in tests and in docs. Hiding from HTML does not make source private.

No written consent from the students or co-authors is documented anywhere in the repository (`docs/OPEN_ITEMS.md` recorded it as "pending"). Without it, the titles are treated as not for disclosure.

## What was removed

From the working tree (this branch):

- `src/data/publications.json`: the four entries (title, authors, venue, publisher, tags, BibTeX, id). The file now holds only the nine papers that appear on `/publications`.
- `tests/quality.spec.ts` and `tests/counts.spec.ts`: the lists and checks that named the titles. They now compare against hashes only (see below).
- `src/pages/teaching.astro` and `src/pages/research/embedded-iot.astro`: the sentences and the "4 Student papers, 2026" tile that counted them. No page states a count of student or group papers.
- `docs/OPEN_ITEMS.md`: venue names and the old count wording.
- Not removed, because they are not consent-dependent: the author's own total of 15 papers (it includes six accepted conference papers, `src/data/paper-facts.json`) and the sentence "Submitted 18 various IEEE and Springer conference papers in 2026" (`experience.json`), which the author wrote. Both are author-declared figures that cannot be verified from the data files; see `docs/OPEN_ITEMS.md`.

Nothing was moved to another tracked file, hidden directory, encoded blob or generated bundle. No replacement titles were invented.

## How it is guarded without the titles

`tests/fixtures/withheld-title-hashes.json` holds, for each withheld title, its word count and the SHA-256 of the normalised title (lower case, letters and digits only, single spaces). `tests/facts.test.ts` hashes every window of that length in every text file of the tree; `tests/counts.spec.ts` and `tests/quality.spec.ts` do the same for the built pages. Any match fails the test.

Tradeoff, stated plainly: a hash of a long title cannot be reversed in practice, but it can confirm a guess. The titles are 8 to 18 words long, so a blind guess is unrealistic, but someone who already has a candidate title (for example from the git history below) can check it. The hashes therefore add no exposure beyond what the history already gives. If the owner prefers, the fixture can be deleted and the guard dropped once the history is cleaned and the titles are public by consent.

## Git history exposure

Commits up to and including 586f50d on the public repository, and every fork, clone, pull-request diff and CI log made from them, still contain the titles. This change does not alter history. A history rewrite and a force-push were NOT done; they need explicit authorization from the repository owner.

## Proposal (not carried out): cleaning the history

Only the owner should decide this. Steps if authorised:

1. Back up: `git clone --mirror` the repository to a private location.
2. In a fresh clone, run `git filter-repo --replace-text expressions.txt` (or `--invert-paths` for files that held only the entries) with the strings to remove. Keep `expressions.txt` out of the repository and out of shared chat, since it contains the titles.
3. Check: `git log -S '<distinctive phrase>' --all` returns nothing.
4. Force-push all branches and tags (`git push --force --mirror`), after warning collaborators; every open pull request and local clone must be re-created from the new history.
5. Ask GitHub Support to remove cached views and the unreachable objects (old commits stay reachable by SHA, in pull-request refs and in forks until purged), and to purge any forks they can. Search engines and archives may still hold copies.

Risks: all commit SHAs change (links, signatures, the PR #83 references and CI history break); open branches need rebasing; forks and clones made earlier keep the titles; a purge request is not guaranteed; a mistake with `--replace-text` can alter unrelated text, so review the diff of the rewritten repository before pushing. The alternative is to accept the history exposure and treat the titles as already public once the students consent.

## Re-adding a paper

Only after written consent from every co-author is on file (keep the proof outside the repository, record only the date and the person who confirmed). Then add the entry to `publications.json`, update the counts in `paper-facts.json`, and remove its hash from the fixture.
