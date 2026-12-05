# Admin: edit the site from /admin

Two ways to use the same editor.

|         | Hosted `/admin`                                                                                            | Local `npm run admin`                    |
| ------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Where   | https://dr-kurakula-anudeep.vercel.app/admin                                                               | `http://127.0.0.1:4322` on your computer |
| Sign-in | Password                                                                                                   | One-time token in the link it prints     |
| Save    | One commit on `main` per save; Cloudflare rebuilds in about a minute, or on Vercel CI verifies and deploys | Writes the file on disk; you commit      |

## What you can edit

- **Data (forms):** `profile`, `experience`, `patents`, `publications`, `results`, `paper-facts`. Add, edit, reorder and delete items. A raw JSON view is also there. Every save is checked first (types, required fields, unique ids, DOI and ORCID shape, the "Dr." title, at least one granted patent) and written in the repo's Biome format.
- **Styles and robots (hosted and local):** any `.css` file under `src/styles` and `public/robots.txt`. Edit as text; **Delete** removes a stylesheet.
- **Pages, layouts, components and `src/lib/site.ts` (local dashboard only):** `.astro` and `.md` files under `src/pages`, `src/layouts` and `src/components`, plus `src/lib/site.ts`. `.astro` files and `site.ts` run as code when the site is built, and Markdown pages are kept local with them, so the hosted `/admin` refuses all of these (HTTP 403) and does not list them. **New page** creates a file (for example `src/pages/news.astro` becomes `/news`) and shows only in the local dashboard.
- **Images:** upload `.png`, `.jpg` or `.webp` (max 1.5 MB, checked to be a real image) to `public/img/`. Use one in a page as `/img/name.webp`.

## What it cannot touch

The Worker itself (`worker/`), `scripts/`, `tests/`, CI (`.github/`), `wrangler.jsonc`, `package.json`, the lockfile, Astro config and the security headers. This is a fixed allowlist in `scripts/admin/policy.mjs`. The hosted `/admin` also cannot write anything that executes at build time (`.astro` files, `src/lib/site.ts`), so a stolen password cannot change the login, the deploy or the dependencies.

## One-time setup for hosted /admin

1. Merge the pull request so Cloudflare deploys the Worker. Until step 4 is done, `/admin` shows "Admin is not set up" and the API answers 503.
2. Make the password hash and session secret (the password is typed hidden, at least 14 characters):

   ```bash
   npm run admin:hash
   ```

3. Run the two commands it prints and paste each value when asked:

   ```bash
   npx wrangler secret put ADMIN_PASSWORD_HASH
   npx wrangler secret put SESSION_SECRET
   ```

4. On GitHub, create a **fine-grained personal access token**: only this repository, permission **Contents: Read and write**, nothing else, with an expiry date. Then:

   ```bash
   npx wrangler secret put GITHUB_TOKEN
   ```

5. Open `/admin` and sign in. Sessions last 8 hours.

To change the password, repeat steps 2 and 3. Changing `SESSION_SECRET` signs everyone out. When the GitHub token expires, saving shows "GitHub refused the access token"; make a new one and repeat step 4.

## Safety, and what to know

- **Login:** the password is stored only as a salted PBKDF2 hash. The session is a signed `HttpOnly`, `Secure`, `SameSite=Strict` cookie. Login attempts are limited to 5 a minute per location by a Cloudflare rate-limit binding. Writes also require a matching `Origin`.
- **Saves go straight to `main`** with no pull request and without the CI checks. Cloudflare builds only `npm run build`: a page edit that breaks the build means the new version is not deployed and the old site stays up. A change that builds but reads wrongly goes live, so check the site after saving. To undo a save, revert the commit on GitHub; every save is one commit named "Edit <path> via admin".
- **Page files contain code, so they are local-only.** An `.astro` file can run code at build time, so the hosted editor does not accept it. Use `npm run admin` on your own computer for pages, then commit. Keep the password long and the GitHub token limited as in step 4. If you ever lose control of the password, rotate all three secrets and review recent commits.
- **`SESSION_SECRET` must be at least 32 characters** (the `npm run admin:hash` helper makes one). A shorter value makes the Worker answer 503 "Admin is not set up".
- **If `main` has a ruleset** that requires pull requests or status checks, give the fine-grained token's identity bypass permission on it, or hosted saves are refused with an error from GitHub.
- If someone else (or you, locally) commits to the same file between loading and saving, the save is refused with "changed on GitHub since you opened it". Reload and apply the edit again.
- Local mode listens on `127.0.0.1` only, checks Host and Origin, and keeps backups of changed files in `.admin-backups/` (git-ignored).

## Adding a field the validator does not know

The data validator rejects unknown fields on purpose, so a typo does not slip in. To add a new field, add it to `scripts/admin/validate.mjs` and to the page that shows it. That is a code change, not something /admin can do.

## Hosted on Vercel (ADR 0009)

On Vercel the same editor runs as Vercel Functions: `/admin` is a rewrite to `api/admin/ui`, and `/api/admin/*` is `api/admin/[...path].ts`. The logic is in `server/admin/handler.ts`, shared with the legacy Cloudflare Worker.

- **Secrets** are Vercel environment variables, Production only: `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` (at least 32 characters), `GITHUB_TOKEN`, `GITHUB_REPO` (`owner/name`) and `GITHUB_BRANCH`. `npm run admin:hash` still makes the hash and the session secret. Preview deployments have none, so `/admin` shows "Admin is not set up" there and a preview can never commit to `main`.
- **Login rate limit:** 5 attempts per 60 seconds per IP through Upstash Redis (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or the Marketplace's `KV_REST_API_*`). It fails closed: without the Upstash settings, or when Redis is unreachable, sign-in answers 503 instead of running unlimited.
- **Saves go live after CI** (about 10 minutes): each save is a commit on `main`, and the CI `deploy-vercel` job verifies it and deploys. Every edit is now checked before it goes live, but a save is no longer live within a minute. Vercel's own Git integration does not deploy `main` (`git.deploymentEnabled.main` is false).
- The allowlist still excludes `worker/`, `server/`, `api/`, `legacy-redirect/`, `scripts/`, `tests/`, CI, `wrangler.jsonc`, `vercel.json` and `package.json` (`tests/admin.test.ts`). `tests/admin-api.test.ts` runs the same cases as the Worker tests against the Vercel handlers.
