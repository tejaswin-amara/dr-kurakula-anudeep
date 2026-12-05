# Launch checklist (v2)

Tick each item on the release PR. Items marked owner need the author or the Vercel and Google accounts.

## Automated (CI and local)

- [ ] `npm run verify`, `npm run knip`, `npm run size` pass.
- [ ] Playwright suite passes (axe light and dark, 375/768/1024/1440, CSP, print, assistant).
- [ ] `npm run lhci` at 0.95 or higher in all four categories on every route (not run in the sandbox).
- [ ] `npm run links` passes after the first production deploy (remove the `vercel.app` skip if desired).

## Front-End Checklist (pre-launch audit)

- [ ] One `h1` per page, unique `title` and meta description, canonical URL, Open Graph image (`npm run og`).
- [ ] Sitemap, `robots.txt`, `llms.txt`, JSON-LD and `security.txt` use the production origin.
- [ ] Keyboard-only pass; screen-reader smoke test (VoiceOver, NVDA) on Home, Publications, Ask.
- [ ] 320 px, 200% zoom, forced colours, reduced motion.

## Owner

- [ ] Approve copy (home statement, news, `/research` intro, privacy text); see `docs/OPEN_ITEMS.md`.
- [ ] Vercel project, Upstash, Production variables and GitHub secrets set; `VERCEL_CI_DEPLOY=true`.
- [ ] `/api/assistant/health` reports enabled; one real question answered with citations; CSP console clean.
- [ ] Redirect or retire the `workers.dev` address (ADR 0009), then delete the Cloudflare files.
