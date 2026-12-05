# AGENTS.md

## Project Scope

Static academic and research portfolio for Dr. Kurakula Anudeep, built with Astro SSG. It is being rebuilt as "v2" (`docs/REBUILD_PLAN.md`, ADRs 0007–0009): new editorial design, a grounded research assistant, and hosting on Vercel. Until Phase 5b of the plan lands, the live site is still deployed via Cloudflare Workers Static Assets.

## Engineering Guardrails

1. **YAGNI First**: Do not introduce client frameworks (React/Vue), headless CMSs, databases, or runtime APIs unless explicitly requested. The approved exceptions are the admin (docs/ADMIN.md: the local dashboard `npm run admin` and the password-protected server routes `/admin` and `/api/admin/*`) and the research assistant (ADR 0008: `/api/assistant*` plus one client-only React island mounted on intent). Server code handles only those routes; every other URL stays static. The admin allowlist (`scripts/admin/policy.mjs`) must never include `worker/`, `server/`, `api/`, `legacy-redirect/`, `scripts/`, CI, `wrangler.jsonc`, `vercel.json` or `package.json`.
2. **Strict PII Boundary**: Never commit government IDs, bank details, home addresses, dates of birth, phone numbers, or unredacted transcripts/certificates. Only public academic contact details (email, ORCID, LinkedIn, institutional affiliation) belong in this repository.
3. **Verified Facts Only**: Keep all dates, grades, DOIs, patent numbers, and experimental metrics strictly aligned with official certificates and the revised doctoral thesis.
4. **Plain Academic Voice**: Avoid promotional buzzwords, inflated claims, and AI writing clichés.
5. **Verification Gate**: Before opening or merging any PR, run `npm run lint`, `npm run check`, `npm test`, and `npm run build`.
6. **Build-Time Figures Only**: Charts (Observable Plot) and equations (KaTeX MathML) render at build time as static SVG and MathML, and stay the default and the fallback. Do not add client chart or math libraries. The legacy exception (ADR 0006, `EfficiencyBars.tsx`) is removed in Phase 4 of the rebuild and must not be reused. Every plotted number lives in `src/data/results.json` and must match the thesis.
7. **Motion Tests Hide `navigator.webdriver`**: Automated browsers render the static, finished state on purpose. A Playwright test that exercises motion (legacy: scroll, reveal, `miniflow`, live chart; v2: the hero figure and figure entrances) must set `navigator.webdriver` to `false` with `addInitScript`, as `tests/scroll.spec.ts` does.
8. **One Styling System in v2**: Rebuilt pages use `SiteLayout.astro`, Tailwind v4 tokens (`src/styles/tokens.css`) and the shared variants in `src/design/recipes.ts`. No inline `style` attributes, no `transition: all`, every motion behind `prefers-reduced-motion: no-preference`. Do not add new rules to the legacy `global.css`.
9. **Assistant Answers Only From Verified Data**: The assistant may use only the generated `facts.json`; numbers shown on its cards come from the data files, never from model text; questions and answers are never logged.
