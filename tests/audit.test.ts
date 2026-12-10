// Regression tests for the December 2026 audit (docs/FIX_PLAN.md). One block per sheet item.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import experience from "../src/data/experience.json";
import profile from "../src/data/profile.json";

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8");
const walk = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((f) => {
    const rel = `${dir}/${f}`;
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });
const uiFiles = [...walk("src/pages"), ...walk("src/components"), ...walk("src/layouts")].filter(
  (f) => f.endsWith(".astro"),
);

const months: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};
const start = (period: string) => {
  const [m, y] = period.split(" ");
  return Number(y) * 12 + months[m];
};

describe("#10 experience order", () => {
  it("lists roles newest first", () => {
    const starts = experience.map((e) => start(e.period));
    expect(starts).toEqual([...starts].sort((a, b) => b - a));
  });
});

describe("#11 copy style (DESIGN.md rule 1)", () => {
  it("uses no middle-dot or spaced em-dash separators", () => {
    for (const f of uiFiles) {
      const src = read(f);
      expect(src, f).not.toMatch(/&middot;|·|&mdash;| — /);
    }
  });
  it("uses sentence-case headings and buttons", () => {
    const titleCaseWord =
      /\b(And|Of|For|The|To|In|On|With|Not|Found|Page|Publications|Patents|Experience|Channels|Students|Collaborators|Recognition|Grants|Awards|Affiliation|Conference|Home|Return|Browse|Group|Mentorship|Vitae|Statement)\b/;
    for (const f of uiFiles) {
      for (const m of read(f).matchAll(/<(h[1-3]|button)[^>]*>([^<{]+)</g)) {
        const rest = m[2].trim().split(/\s+/).slice(1).join(" ");
        expect(rest, `${f}: ${m[2].trim()}`).not.toMatch(titleCaseWord);
      }
      for (const m of read(f).matchAll(/title="([^"]+)"/g)) {
        const rest = m[1].split(/\s+/).slice(1).join(" ");
        expect(rest, `${f} title: ${m[1]}`).not.toMatch(titleCaseWord);
      }
    }
  });
});

describe("#12 no inline styles, one source for awards and grants", () => {
  it("has no style attributes in templates", () => {
    for (const f of uiFiles) expect(read(f), f).not.toMatch(/\sstyle="/);
  });
  it("keeps recognition in profile.json only", () => {
    expect(profile).toHaveProperty("recognition");
    for (const f of [
      "src/pages/cv.astro",
      "src/pages/teaching.astro",
      "src/pages/about.astro",
      "src/pages/index.astro",
    ]) {
      expect(read(f), f).not.toMatch(/ICEFEET|1,00,000|First Prize/);
    }
  });
});

describe("#15 home title", () => {
  it("is not a generic label", () => {
    expect(read("src/pages/index.astro")).not.toContain('title="Academic Portfolio"');
  });
});

describe("#19 no orphaned content", () => {
  it("has no unused projects collection", () => {
    expect(existsSync(join(root, "src/content/projects"))).toBe(false);
    expect(read("src/content.config.ts")).not.toContain("projects");
  });
});

describe("#20 font payload", () => {
  it("loads only Latin subsets and no web monospace font", () => {
    const layout = read("src/layouts/BaseLayout.astro");
    expect(layout).not.toMatch(/ibm-plex-mono\/500/);
    expect(layout).not.toMatch(/"@fontsource-variable\/source-serif-4";/);
    expect(read("src/styles/fonts.css")).not.toMatch(/cyrillic|greek|vietnamese/);
    expect(layout).toContain("styles/fonts.css");
  });
});

describe("#21 key figures read clearly", () => {
  it("do not use slash or ambiguous wording", () => {
    const home = read("src/pages/index.astro");
    expect(home).not.toMatch(/Granted \/ |Published; /);
    expect(JSON.stringify(profile)).not.toMatch(/Granted \/ |Published; /);
  });
});

describe("#23 links", () => {
  it("opens no links in new tabs", () => {
    for (const f of uiFiles) expect(read(f), f).not.toMatch(/target=["{]/);
  });
  it("contact page has no print tip", () => {
    expect(read("src/pages/contact.astro")).not.toMatch(/Print function/);
  });
});

describe("citation details", () => {
  it("formats volume, issue and pages", async () => {
    const { citationDetail } = await import("../src/lib/publications");
    expect(citationDetail({ volume: "51", issue: "8", pages: "11689–11707" })).toBe(
      "vol. 51, no. 8, pp. 11689–11707",
    );
    expect(citationDetail({ volume: "8", issue: "5", pages: "e70436" })).toBe(
      "vol. 8, no. 5, e70436",
    );
    expect(citationDetail({})).toBe("");
  });
});

describe("deploy credentials are scoped to the deploy steps", () => {
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  const start = ci.indexOf("\n  deploy-vercel:");
  const job = ci.slice(start);
  // Every step of the job, by name. Only these two may see Vercel credentials.
  const steps = job.split(/\n {6}- name: /).slice(1);
  const allowed = ["Pull Vercel project settings", "Deploy to Vercel"];
  it("has a deploy-vercel job that waits for verify and stays off until VERCEL_CI_DEPLOY is set", () => {
    expect(start).toBeGreaterThan(0);
    expect(job).toMatch(/needs:\s*\[verify\]/);
    expect(job).toContain("github.ref == 'refs/heads/main'");
    expect(job).toContain("github.event_name == 'push'");
    expect(job).toContain("vars.VERCEL_CI_DEPLOY == 'true'");
    expect(job).toContain("deploy --prebuilt --prod");
  });
  it("keeps every Vercel secret out of every step except pull and deploy", () => {
    expect(steps.map((x) => x.split("\n")[0]).filter((n) => allowed.includes(n))).toEqual(allowed);
    for (const step of steps) {
      const name = step.split("\n")[0];
      if (allowed.includes(name)) expect(step, name).toContain("secrets.VERCEL_TOKEN");
      else expect(step, name).not.toMatch(/VERCEL_(TOKEN|ORG_ID|PROJECT_ID)/);
    }
    // Nothing above the first step (job-level env, for example) carries them either.
    expect(job.slice(0, job.indexOf("\n      - name:"))).not.toMatch(
      /VERCEL_(TOKEN|ORG_ID|PROJECT_ID)/,
    );
  });
  it("never prints a secret", () => {
    expect(ci).not.toMatch(/echo[^\n]*secrets\./);
    expect(ci).not.toMatch(/(?:cat|printenv|env)\b[^\n]*(?:TOKEN|SECRET|PASSWORD)/i);
    // Outside the deploy job only the automatic GITHUB_TOKEN may appear.
    const before = ci.slice(0, start);
    const names = [...before.matchAll(/secrets\.(\w+)/g)].map((m) => m[1]);
    expect(names.filter((n) => n !== "GITHUB_TOKEN")).toEqual([]);
  });
  it("has no Cloudflare credentials or deploy step in ci.yml (reason: ADR 0013 and 0014 deploy the mirror from Cloudflare Workers Builds, not from GitHub Actions)", () => {
    // Revisit this assertion, and scope any new credentials to their own deploy steps as above, if the
    // owner decides to deploy a Cloudflare host from CI.
    expect(ci).not.toMatch(/wrangler|CLOUDFLARE_|CF_CI_DEPLOY/i);
    expect(ci).not.toMatch(/\n {2}deploy:/);
  });
});

// Provider-neutral canonical origin (ADR 0014). The production host is a recorded choice, not a rule: the one
// place that names it is `site` in astro.config.mjs, and every test below follows that value. Moving to another
// host or a custom domain means editing `site` (and the files that quote it); no test needs rewriting.
// Astro docs (Context7, /withastro/docs, `site`): "Your final, deployed URL. Astro uses this full URL to
// generate your sitemap and canonical URLs in your final build." The docs index has no v7 tree, so the
// current docs were used.
const siteOrigin = /site:\s*"([^"]+)"/.exec(read("astro.config.mjs"))?.[1] ?? "";
// Deployment-specific hosts: a mirror, a preview or a platform default.
const platformHost =
  /(?:[a-z0-9-]+\.)+(?:workers\.dev|pages\.dev|vercel\.app|netlify\.app|github\.io)\b/gi;

describe("canonical origin (provider-neutral, ADR 0014)", () => {
  const origin = new URL(siteOrigin).origin;
  const host = new URL(siteOrigin).host;
  // A per-deployment or per-branch address can never be the production origin.
  const previewHost =
    /(?:-git-[a-z0-9-]+|-[a-z0-9]{9}-[a-z0-9-]+)\.vercel\.app$|^[a-f0-9]{8}\.[a-z0-9-]+\.pages\.dev$|--[a-z0-9-]+\.netlify\.app$|\.workers\.dev$/i; // workers.dev is the development mirror
  // Documents that explicitly describe the mirror, the old host or a hosting probe may name other hosts.
  const describesMirror = (f: string) =>
    f.startsWith("docs/adr/") ||
    ["docs/HOSTING_RECONCILIATION.md", "docs/SEO_AUDIT.md", "docs/LAUNCH_CHECKLIST.md"].includes(f);
  const files = [
    "README.md",
    "SECURITY.md",
    "astro.config.mjs",
    "vercel.json",
    "wrangler.jsonc",
    ...["docs", "src", "public", "scripts", "api", "server", "cloudflare", ".github"].flatMap(walk),
  ].filter((f) => /\.(md|mjs|ts|tsx|astro|json|jsonc|txt|yml|css|js)$/.test(f));

  it("sets `site` to one explicit https origin with no path, query or credentials", () => {
    const u = new URL(siteOrigin);
    expect(u.protocol).toBe("https:");
    expect(siteOrigin, "no trailing slash, path, query or fragment").toBe(u.origin);
    expect(u.username + u.password).toBe("");
    expect(u.port).toBe("");
    expect(u.hostname).toContain(".");
    expect(u.hostname).not.toMatch(/^(localhost|127\.|\[|example\.)/);
    expect(u.hostname, "a preview or branch address cannot be production").not.toMatch(previewHost);
  });
  it("is quoted by the files that must repeat it (robots.txt, security.txt, README, SECURITY.md)", () => {
    expect(read("public/robots.txt")).toContain(`Sitemap: ${origin}/sitemap.xml`);
    expect(read("public/.well-known/security.txt")).toContain(
      `Canonical: ${origin}/.well-known/security.txt`,
    );
    for (const f of ["README.md", "SECURITY.md"]) expect(read(f), f).toContain(origin);
  });
  it("is the only deployment host named outside documents that describe the mirror", () => {
    const stray = files
      .filter((f) => !describesMirror(f))
      .flatMap((f) =>
        (read(f).match(platformHost) ?? [])
          .filter((h) => h.toLowerCase() !== host.toLowerCase())
          .map((h) => `${f}: ${h}`),
      );
    expect(stray).toEqual([]);
  });
  it("builds every address from Astro's `site`, not from a literal host", () => {
    const allowed = /schema\.org|w3\.org|sitemaps\.org|orcid\.org|doi\.org|example\.com/;
    for (const f of [
      "src/layouts/BaseLayout.astro",
      "src/pages/sitemap.xml.ts",
      "src/pages/llms.txt.ts",
    ]) {
      const bad = (read(f).match(/https?:\/\/[\w.-]+\.[a-z]{2,}/gi) ?? []).filter(
        (u) => !allowed.test(u),
      );
      expect(bad, f).toEqual([]);
    }
    expect(read("src/layouts/BaseLayout.astro")).toContain("Astro.site");
  });
  it("builds the sitemap on the configured origin, without the redirect sources", async () => {
    const { GET } = await import("../src/pages/sitemap.xml");
    const xml = await (await GET({ site: new URL(siteOrigin) } as never)).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThan(3);
    for (const loc of locs)
      expect(loc === `${origin}/` || loc.startsWith(`${origin}/`), loc).toBe(true);
    for (const r of JSON.parse(read("vercel.json")).redirects)
      expect(locs, r.source).not.toContain(`${origin}${r.source}`);
  });
  it("keeps the vercel.json admin and API paths noindex and uncached", () => {
    const v = JSON.parse(read("vercel.json"));
    expect(v.outputDirectory).toBe("dist");
    for (const source of ["/admin(.*)", "/_admin/(.*)", "/api/(.*)"]) {
      const h = v.headers.find((x: { source: string }) => x.source === source)?.headers ?? [];
      const get = (k: string) => h.find((x: { key: string }) => x.key === k)?.value;
      expect(get("X-Robots-Tag"), source).toContain("noindex");
      expect(get("Cache-Control"), source).toBe("no-store");
    }
  });
});

// Built output. `dist/` exists after `npm run build`; CI runs `npm test` before the build, so this block
// reports itself as skipped there and tests/meta.spec.ts (run after the build) covers the same facts.
describe.skipIf(!existsSync(join(root, "dist")))(
  "canonical origin in the built site (needs `npm run build` first)",
  () => {
    const origin = new URL(siteOrigin).origin;
    const host = new URL(siteOrigin).host;
    const dist = existsSync(join(root, "dist")) ? walk("dist") : [];
    const html = dist.filter((f) => f.endsWith(".html"));
    const text = dist.filter((f) => /\.(html|xml|txt|json|webmanifest)$/.test(f));
    const all = (src: string, re: RegExp) => [...src.matchAll(re)].map((m) => m[1]);
    const onOrigin = (u: string) => u === origin || u.startsWith(`${origin}/`);

    it("has pages, and every canonical link and og:url is on the origin", () => {
      expect(html.length).toBeGreaterThan(3);
      for (const f of html) {
        const src = read(f);
        if (/<meta name="robots" content="noindex"/.test(src)) continue;
        const canon = all(src, /<link rel="canonical" href="([^"]+)"/g);
        const og = all(src, /<meta property="og:url" content="([^"]+)"/g);
        expect(canon.length, `${f} canonical`).toBe(1);
        expect(og, `${f} og:url`).toEqual(canon);
        expect(onOrigin(canon[0]), `${f}: ${canon[0]}`).toBe(true);
      }
    });
    it("has JSON-LD @id and url values and og:image on the origin", () => {
      const external =
        /^https?:\/\/(www\.)?(orcid\.org|doi\.org|scholar\.google|linkedin\.com|github\.com)/;
      for (const f of html) {
        const src = read(f);
        for (const block of all(
          src,
          /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
        ))
          for (const u of all(block, /"(?:@id|url|item)"\s*:\s*"(https?:[^"]+)"/g))
            if (!external.test(u)) expect(new URL(u).host, `${f}: ${u}`).toBe(host);
        for (const u of all(src, /<meta property="og:image" content="([^"]+)"/g))
          expect(new URL(u).host, `${f} og:image`).toBe(host);
      }
    });
    it("has sitemap, robots.txt, security.txt and llms.txt on the origin", () => {
      const locs = all(read("dist/sitemap.xml"), /<loc>([^<]+)<\/loc>/g);
      expect(locs.length).toBeGreaterThan(3);
      for (const l of locs) expect(onOrigin(l), l).toBe(true);
      expect(read("dist/robots.txt")).toContain(`Sitemap: ${origin}/sitemap.xml`);
      expect(read("dist/.well-known/security.txt")).toContain(
        `Canonical: ${origin}/.well-known/security.txt`,
      );
      const llms = all(read("dist/llms.txt"), /\]\((https?:[^)]+)\)/g);
      expect(llms.length).toBeGreaterThan(3);
      for (const u of llms) expect(onOrigin(u), u).toBe(true);
    });
    it("never names a mirror, preview or other deployment host in built files", () => {
      const stray = text.flatMap((f) =>
        (read(f).match(platformHost) ?? [])
          .filter((h) => h.toLowerCase() !== host.toLowerCase())
          .map((h) => `${f}: ${h}`),
      );
      expect(stray).toEqual([]);
    });
  },
);

// docs/ANTI_SLOP_PLAN.md W1: running copy is written for readers. Template punctuation and filler that the
// anti-slop sources agree on (an em dash as casual punctuation, "learn more", "leverage") stays out of the
// text the site renders. Titles, citations and the author's own words are not rewritten to satisfy this:
// the list is short and only holds phrases that carry no meaning.
describe("copy: no template filler", () => {
  const rendered = [...walk("src/data").filter((f) => f.endsWith(".json")), ...uiFiles];
  it("has no em dash in rendered copy", () => {
    const hits = rendered.filter((f) => read(f).includes("—"));
    expect(hits).toEqual([]);
  });
  it("has no marketing filler phrases", () => {
    const filler =
      /\b(learn more|in order to|utilize[sd]?|leverag(?:e|es|ed|ing)|seamless(?:ly)?|cutting-edge|game-chang\w+|revolutionary)\b/i;
    const hits = rendered.flatMap((f) => {
      const m = read(f).match(filler);
      return m ? [`${f}: ${m[0]}`] : [];
    });
    expect(hits).toEqual([]);
  });
});
