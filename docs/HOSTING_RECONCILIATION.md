# Hosting and canonical origin reconciliation

Status: evidence collected 6 Dec 2026 for the master remediation mission. **No hosting setting, canonical URL, sitemap origin, redirect, secret or DNS record was changed.** The decision belongs to the owner; this page gives the evidence and the exact steps for each choice.

## Intended host (from the repository)

[ADR 0007](adr/0007-hosting-on-vercel-only.md) (owner decision, 6 Dec 2026) made Vercel the host and `https://dr-kurakula-anudeep.vercel.app` the canonical origin. The owner later withdrew the "only" ([ADR 0014](adr/0014-hosting-decision-after-vercel-only-withdrawn.md)): that choice stands on evidence, not as a rule, and this page is the 6 Dec 2026 snapshot. `astro.config.mjs` (`site`), `vercel.json` and `tests/audit.test.ts` all agree with it. The owner-supplied `workers.dev` address in the mission prompt predates that ADR and is not evidence of a migration back.

## What is live (read-only probes, 6 Dec 2026)

| Probe                                                         | `dr-kurakula-anudeep.vercel.app`                                  | `dr-kurakula-anudeep.tejaswinamara.workers.dev` |
| ------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------- |
| Server header                                                 | `Vercel`                                                          | `cloudflare`                                    |
| `last-modified`                                               | 6 Dec 2026 02:54 GMT (older than most of the 16 merged PRs since) | not sent                                        |
| Home page content                                             | old build, no "Research output" band                              | current build (includes "Research output")      |
| `<link rel="canonical">` on `/`                               | `dr-kurakula-anudeep.tejaswinamara.workers.dev/`                  | `https://dr-kurakula-anudeep.vercel.app/`       |
| `sitemap.xml` `<loc>`                                         | `workers.dev` URLs                                                | `vercel.app` URLs                               |
| `/about`                                                      | 200                                                               | **307** (canonical URLs have no slash)          |
| `/admin`                                                      | 404                                                               | 404                                             |
| Security headers (HSTS, `x-frame-options`, `referrer-policy`) | present (`vercel.json`)                                           | **none**                                        |
| CSP `<meta>` tag                                              | present                                                           | present                                         |

## What GitHub shows

- Every push to `main` gets a **Workers Builds: dr-kurakula-anudeep** check (app `cloudflare-workers-and-pages`), result `success`. So Cloudflare still builds and publishes each merge, which is why `workers.dev` is current.
- The CI job `deploy-vercel` is **skipped** on every push (`if: ... vars.VERCEL_CI_DEPLOY == 'true'`). With `git.deploymentEnabled.main: false` in `vercel.json`, nothing updates the Vercel production site. It therefore serves the last build from before the ADR.
- GitHub also runs **pages build and deployment** on every push (deployments in the `github-pages` environment); `https://tejaswin-amara.github.io/dr-kurakula-anudeep-portfolio/` answers 404, so no usable site is published there, but the deployment noise and an unused public surface remain.
- The repository variable could not be read (the proxy blocks the Actions API), so `VERCEL_CI_DEPLOY` is inferred from the skipped job, not read.

## Findings

| ID  | Severity | Finding                                                                           | Why it matters                                                                                                                                                                                                                                                                 |
| --- | -------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| H1  | P1       | The two hosts name each other as canonical.                                       | Search engines get a canonical loop between a stale page and a current page; neither is clearly authoritative.                                                                                                                                                                 |
| H2  | P1       | The intended host (Vercel) is stale; the unintended host (Cloudflare) is current. | Visitors and the owner-supplied link see different content from the canonical origin.                                                                                                                                                                                          |
| H3  | P1       | `workers.dev` serves no security headers.                                         | `vercel.json` carries HSTS, `x-frame-options`, `referrer-policy`, COOP and the header CSP; the Cloudflare deploy has no `_headers` file any more (removed by ADR 0007). The CSP `<meta>` still limits scripts and styles, but framing and transport headers are missing there. |
| H4  | P2       | Canonical URLs 307-redirect on `workers.dev`.                                     | Cloudflare adds a trailing slash; `trailingSlash: false` is only a Vercel setting.                                                                                                                                                                                             |
| H5  | P2       | The admin (`/admin`, `/api/admin/*`) is unreachable on both hosts.                | It exists only after a Vercel deploy with the Upstash and session secrets. Expected until launch, but it means the admin boundary has not been exercised in production.                                                                                                        |
| H6  | P3       | GitHub Pages builds every push for a repository that returns 404.                 | Wasted minutes, an unused public URL.                                                                                                                                                                                                                                          |

## Decision for the owner

Pick one; the repository already implements option A.

**A. Finish the Vercel launch (matches ADR 0007, recommended).**

1. Follow `docs/LAUNCH_CHECKLIST.md` steps 1 to 4: Vercel project, Upstash, Production-only variables, GitHub secrets, then set the repository variable `VERCEL_CI_DEPLOY` to `true`.
2. Re-run the latest `CI` workflow on `main`; confirm `deploy-vercel` runs and `https://dr-kurakula-anudeep.vercel.app/` shows "Research output" and `rel="canonical"` equal to itself.
3. In Cloudflare: Workers & Pages > `dr-kurakula-anudeep` > Settings > disconnect the Git repository, delete the Worker and its secrets. This ends H1, H3 and H4.
4. In GitHub: Settings > Pages > set the source to "GitHub Actions" with no workflow, or disable Pages. This ends H6.
5. Optionally ask Vercel or a redirect to send the old `workers.dev` address to the canonical host, then remove it.

**B. Keep Cloudflare as the production host.** This reverses ADR 0007 and needs a new ADR, `wrangler.jsonc`, `public/_headers`, `public/_redirects`, a canonical and sitemap change, and a Cloudflare port of the admin. It is the larger change and is not recommended.

**C. Both hosts live.** Not acceptable under the mission rules (two canonicals). If a mirror is wanted, the mirror must send `rel="canonical"` to the primary and `noindex`, and carry the same security headers.

## What was verified in the repository

- `astro.config.mjs` `site` is `https://dr-kurakula-anudeep.vercel.app`; `tests/audit.test.ts` rejects any mirror or other deployment host as a site address outside documents that describe the mirror.
- `vercel.json` defines the security headers, `trailingSlash: false`, three 301 redirects and turns off Vercel's own production deploy from Git.
- `dist/` built from `main` has canonical, `og:url`, sitemap and `og:image` on the `vercel.app` origin, with a 1200 by 630 image.

## The Cloudflare check on PR #71

- The check run is **Workers Builds: dr-kurakula-anudeep** (app `cloudflare-workers-and-pages`), conclusion `failure`; the Cloudflare bot comment on the PR reads "Failed" and "Not deployed". The check summary on GitHub carries only a build link; the build log is in the Cloudflare dashboard, which is not reachable from here, so the `previews` configuration message reported earlier is **not independently confirmed** in this session.
- It is **not blocking**: `main` has no branch protection (the API answers 404) and the repository lists no rulesets, so no check is required to merge. The checks that matter (`verify`, `analyze`, CodeQL, `review`) are separate and are not Cloudflare's.
- It is **not an application defect**: the same commit builds with `npm run build`, passes the unit and Playwright suites, and the Vercel preview check is green. The Worker was removed from the repository by ADR 0007 (no `wrangler.jsonc`), so Cloudflare's pull-request preview integration has nothing to configure.
- Correct resolution: the owner disconnects Workers Builds in the Cloudflare dashboard (step 3 above). Restoring `wrangler.jsonc` to quiet it would bring back a second production host and is the wrong fix. Nothing was changed.

## Vercel readiness, checked against the repository

| Requirement (ADR 0007)                                  | Result                                                                                                                 |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Canonical, `og:url`, JSON-LD `url` on the Vercel origin | yes, on `/` (and `tests/audit.test.ts`, `tests/seo.test.ts` pass)                                                      |
| Sitemap                                                 | 11 URLs, all on the Vercel origin, no `/admin`                                                                         |
| Stray hosts in built HTML, XML, robots, `llms.txt`      | none (`workers.dev`, other `vercel.app`, `pages.dev`)                                                                  |
| Redirects                                               | three 301s in `vercel.json` (`/mentorship`, `/group` to `/teaching`; `/experience` to `/about`)                        |
| Security headers                                        | `vercel.json` sets them for `/(.*)`, immutable cache for `/_astro/*`, `no-store` and `noindex` for `/admin` and `/api` |
| Production-only secrets                                 | the checklist marks them Production only and Sensitive; admin answers 503 outside Production                           |
| Admin fails closed                                      | `tests/admin-api.test.ts` "fails closed (503) when the rate limiter is not configured or unreachable" passes           |
| CI deploy gate                                          | `deploy-vercel` runs only when `vars.VERCEL_CI_DEPLOY == 'true'`; `git.deploymentEnabled.main` is `false`              |

Not verifiable until the first production deploy (as ADR 0007 already says): `.ts` import specifiers on Vercel's runtime, the header CSP on function responses, the Upstash connection and the CI deploy itself.

## Other items re-checked on 6 Dec 2026

- The remote branches `feat/fix-x` and `feat/fix-y` no longer exist (`gh api` lists only `main` and the PR branch), so nothing is left to delete.
- GitHub Pages is still enabled (Pages builds run on every push; the Pages URL answers 404). It is unused. It was not disabled; that needs the owner.
- Hidden student papers: none of the four titles appears in any built HTML, XML, TXT, JSON or BibTeX file.

## Owner decision, 7 Dec 2026: Cloudflare for development, Vercel stable

Recorded in [ADR 0013](adr/0013-cloudflare-development-mirror.md). The repository now carries a minimal `wrangler.jsonc` (assets from `dist/`, `previews: {}`) and `cloudflare/worker.mjs` (noindex, security headers, no admin). This addresses H1 (the mirror is noindex and every page names Vercel as canonical), H3 (headers added), H4 (`drop-trailing-slash`) and the Cloudflare check failure. H2 (Vercel stale) still needs the Vercel launch, and H6 (GitHub Pages) is unchanged. After merge, the owner sets the Workers Builds commands from step 5 of the launch checklist; whether the check turns green can only be confirmed by Cloudflare's build.
