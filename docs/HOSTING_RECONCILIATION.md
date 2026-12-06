# Hosting and canonical origin reconciliation

Status: evidence collected 6 Dec 2026 for the master remediation mission. **No hosting setting, canonical URL, sitemap origin, redirect, secret or DNS record was changed.** The decision belongs to the owner; this page gives the evidence and the exact steps for each choice.

## Intended host (from the repository)

[ADR 0007](adr/0007-hosting-on-vercel-only.md) (owner decision, 6 Dec 2026) makes Vercel the only host and `https://dr-kurakula-anudeep.vercel.app` the only canonical origin. `astro.config.mjs` (`site`), `vercel.json` and `tests/audit.test.ts` all agree with it. The owner-supplied `workers.dev` address in the mission prompt predates that ADR and is not evidence of a migration back.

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

- `astro.config.mjs` `site` is `https://dr-kurakula-anudeep.vercel.app`; `tests/audit.test.ts` rejects a `workers.dev` address in source.
- `vercel.json` defines the security headers, `trailingSlash: false`, three 301 redirects and turns off Vercel's own production deploy from Git.
- `dist/` built from `main` has canonical, `og:url`, sitemap and `og:image` on the `vercel.app` origin, with a 1200 by 630 image.
