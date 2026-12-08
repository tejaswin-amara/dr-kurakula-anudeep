# Search and discoverability audit (8 Dec 2026)

Scope: the built site on `main` at `7569ccc`, plus read-only probes of the live Vercel site. Measured, not assumed.

## What was already sound (measured)

- Lighthouse lab scores on all 11 pages: performance 98 to 100, accessibility, best practices and SEO 100. LCP 0.76 to 0.91 s, CLS 0.000, total transfer 96 to 112 KB per page. No performance work was needed.
- Every indexable page has one `h1`, a unique title, a description of 57 to 145 characters, a self-referencing canonical on the configured origin, matching `og:url`, Open Graph and Twitter cards with an image and alt text, and a BreadcrumbList. The 404 page is `noindex` with no canonical.
- `sitemap.xml`, `robots.txt` (with `Disallow` for the admin) and `llms.txt` are built from the same data and use the one origin.
- JSON-LD already covered Person, ScholarlyArticle (every listed paper), Thesis and patents.
- `npm run verify`, `knip`, `size`, `html` and `links` all pass on `main`.

## Changes made

| Change                                                                                                                                                                                                                                                                        | Why                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home title is now "Dr. Kurakula Anudeep \| Hybrid energy storage, Digital Twins" (59 characters). It was 77 and led with the topic.                                                                                                                                           | Someone searching the name should see the name first, and Google shortens long titles by device width. Google publishes no rule on word order, so this is a judgement call. |
| `WebSite` markup on the home page, and a `ProfilePage` whose main entity is the Person (home and About). The Person keeps one `@id`.                                                                                                                                          | Google's ProfilePage guideline fits a page about one person; `WebSite` carries the site name. Neither promises a rich result, so they are disambiguation aids only.         |
| `tests/meta.spec.ts`: every sitemap page has a title of 60 characters or fewer that contains the name, a unique title, a 50 to 165 character description, one `h1`, a canonical equal to its sitemap URL and `og:url`, and JSON-LD that parses and never names `workers.dev`. | These properties were not pinned by any test.                                                                                                                               |

## Resources evaluated and not adopted

No dependency or skill was installed. Each of these either duplicates what the site already builds or is too young and small to trust.

- **Astro SEO packages:** `astro-seo` (1.4k stars) only renders meta tags the layout already renders. `astro-meta` (6 stars) and `astro-seo-toolkit` (9 stars, 8 weeks old) duplicate the sitemap, `llms.txt` and JSON-LD and add peer dependencies. `astro-seo-complement` has no Person or ScholarlyArticle builders. `@astrojs/sitemap` would emit `sitemap-index.xml` and `sitemap-0.xml`; the existing `sitemap.xml` endpoint already does the job and Context7 confirms the `Astro.site` pattern is current for Astro 7.
- **Agent skills:** `claude-seo` and `geo-seo-claude` install scripts, hooks or a `curl | bash`, so they carry supply-chain risk. `web-quality-skills`, the `astro-seo` skill and the generative-engine-optimization skill were read as reference text only.

## Findings that need the owner

1. **Production is stale and names the wrong origin.** Live `dr-kurakula-anudeep.vercel.app` still serves a build from before the recent merges, and its canonical, `og:url`, `og:image`, JSON-LD origin and robots `Sitemap:` line all point at the `workers.dev` mirror. This is `H1` and `H2` in [HOSTING_RECONCILIATION.md](HOSTING_RECONCILIATION.md). The cause is that `deploy-vercel` is skipped until the repository variable `VERCEL_CI_DEPLOY` is `true` and the Vercel secrets exist. That needs the owner's accounts, so nothing here changes it. Until it is done, search engines see the wrong canonical.
2. **AI crawler policy.** `robots.txt` allows every crawler. Whether to block training-only bots (`GPTBot`, `ClaudeBot`, `Google-Extended`) while allowing search bots (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) is a content decision; blocking `Google-Extended` does not affect Google Search.
3. **`llms.txt`** is kept. Google states Search does not use it and no AI vendor documents reading it, so treat it as harmless, not as a ranking factor.

## Not done on purpose

- Sitemap `lastmod`: Google uses it only when it is verifiably accurate, and page dates here are not tracked per page. `changefreq` and `priority` are ignored by Google.
- FAQPage and HowTo markup: not supported for rich results.
- Google Scholar `citation_*` tags: they apply to hosted full-text PDFs, which this site does not publish.
