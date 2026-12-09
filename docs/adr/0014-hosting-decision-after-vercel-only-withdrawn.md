# ADR 0014: Hosting decision after the Vercel-only restriction was withdrawn

- **Status:** Accepted (9 Dec 2026), pending owner confirmation
- **Date:** 2026-12-09
- **Amends:** [ADR 0007](0007-hosting-on-vercel-only.md) (the word "only" is no longer a rule; the production host is unchanged), [ADR 0013](0013-cloudflare-development-mirror.md) (the mirror stays as decided)

## Context

The owner withdrew the "Vercel only" restriction and asked for Vercel to be compared with Cloudflare, and with others only where there is a concrete benefit. Evidence was gathered on 9 Dec 2026 (read-only `curl` from one sandbox region, three samples each, plus the repository):

| Item                       | Vercel (production)                                                                                | Cloudflare Workers static assets (mirror) |
| -------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Build served               | Stale: about 10 hours behind `main`, the CI deploy job is off                                      | Current: Workers Builds builds each push  |
| Headers from `vercel.json` | CSP header, Permissions-Policy, COOP and CORP absent on the live deploy (an old build)             | Present, set in `cloudflare/worker.mjs`   |
| TTFB, home page            | 0.12, 0.12, 0.33 s (first call 0.94 s)                                                             | 0.17, 0.15, 0.15 s (first call 0.45 s)    |
| Protocol                   | TLS 1.3, HTTP/2                                                                                    | TLS 1.3, HTTP/2, HTTP/3 advertised        |
| Admin                      | Vercel Functions with Upstash (code written, untested live: it returns 404 until the first deploy) | Not available: answers 404 by design      |
| Trailing slash             | `/about/` serves 200                                                                               | `/about/` redirects 307 to `/about`       |

The differences in speed are inside the noise of a single-region sample. The measured gap that matters is not a host property: the first Vercel deploy has not happened (the deploy job is gated on `VERCEL_CI_DEPLOY`), so production serves an old build whose canonical and sitemap still point at the mirror.

## Options

1. **Keep Vercel as production, Cloudflare as the noindex mirror (chosen).** The admin, the Upstash limiter, the deploy job, the redirects and the tests already target Vercel. Nothing needs to move to fix the real problem.
2. **Move production to Cloudflare, with the admin as a Worker.** Headers would live in code in one place and TTFB is no worse. But it needs: the two admin entry points rewritten as a Worker, the client-address source changed (see below), an explicit production flag, the three secrets and Upstash settings recreated, headers and three redirects ported, the deploy job and `tests/audit.test.ts` rewritten, and `site`, canonicals and `security.txt` changed together. About a day of work and a window where nothing is verified end to end.
3. **Netlify or Coolify.** The same port as option 2 with no measured gain; Coolify adds self-run TLS, patching and an exposed admin. Rejected.

## Decision

Keep Vercel as the production host and Cloudflare as the development mirror. No migration. The Vercel-only rule is dropped as a constraint; the choice is now a recommendation that stands on evidence and can be revisited.

The blocker is the unfinished first deploy, not the host. The owner steps are in `docs/LAUNCH_CHECKLIST.md`: set the repository variable `VERCEL_CI_DEPLOY` to `true`, add the Vercel secrets, add Upstash, and set `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` and `GITHUB_TOKEN`. After that, re-run `curl -sI` against the Vercel origin and confirm the four headers, the `/mentorship` redirect and a live `/admin` login.

## What would have to change before the admin can run on another host

These are recorded so a later move is not a surprise:

- `server/http.ts` `clientIp` trusts `x-real-ip` and `x-forwarded-for`, which only Vercel overwrites. On another host a client could rotate the header and escape the 5-per-minute limit; use the host's own header there (`cf-connecting-ip`).
- `server/admin/handler.ts` treats an unset `VERCEL_ENV` as production, so the production guard is silently off on any other host. Require an explicit flag first.
- The Cloudflare Worker sends no header CSP (only the meta CSP). If it ever serves production, copy the Vercel CSP into its header map.

## Consequences

- Production stays blocked on the owner's Vercel steps; nothing in this pass changes the live site.
- ADR 0007 gains an "Amended by" line; its Decision still holds.
- `tests/audit.test.ts` no longer asserts a `vercel.app` host. It reads `site` from `astro.config.mjs` and checks that the canonical link, `og:url`, sitemap, JSON-LD, `robots.txt`, `security.txt` and `llms.txt` agree with it, and that no other deployment host (mirror, preview, platform default) is named outside documents that describe the mirror. A later move changes `site` and the files that quote it, and no test.
- The deploy-credential tests stay provider specific on purpose: they cover the `deploy-vercel` job, and assert there is no Cloudflare credential or deploy step in `ci.yml` while that is true.
