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
    // A real `target` attribute only; `popovertarget` (native popovers) is not a link target.
    for (const f of uiFiles) expect(read(f), f).not.toMatch(/(?<![\w-])target=["{]/);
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

describe("deploy credentials are scoped to the deploy step", () => {
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  const deploy = ci.slice(ci.indexOf("\n  deploy:"));
  const step = deploy.indexOf("- name: Deploy to Cloudflare Workers");
  it("keeps CLOUDFLARE_* out of every step before the deploy step", () => {
    expect(step).toBeGreaterThan(0);
    expect(deploy.slice(0, step)).not.toContain("CLOUDFLARE_");
    expect(deploy.slice(step)).toContain("CLOUDFLARE_API_TOKEN");
  });
});

describe("the Vercel deploy job is hardened and its credentials are scoped", () => {
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  const job = ci.slice(ci.indexOf("\n  deploy-vercel:"));
  const names = [...job.matchAll(/^ {6}- name: (.+)$/gm)].map((m) => m[1]);
  const stepText = (name: string) => {
    const start = job.indexOf(`- name: ${name}`);
    const next = job.indexOf("\n      - name:", start + 1);
    return job.slice(start, next === -1 ? undefined : next);
  };
  it("runs only on main after verify, behind a repository variable", () => {
    expect(job).toContain("needs: [verify]");
    expect(job).toContain("github.ref == 'refs/heads/main'");
    expect(job).toContain("vars.VERCEL_CI_DEPLOY == 'true'");
    expect(job).toContain("vercel@");
    expect(job).not.toMatch(/vercel@(latest|\^|~)/);
  });
  it("hardens the runner, pins every action by SHA and keeps no git credentials", () => {
    expect(stepText(names[0])).toContain("step-security/harden-runner@");
    for (const use of job.matchAll(/uses: (\S+)@(\S+)/g))
      expect(use[2], use[1]).toMatch(/^[0-9a-f]{40}$/);
    expect(stepText("Checkout repository")).toContain("persist-credentials: false");
  });
  it("gives VERCEL_TOKEN to the pull and deploy steps only", () => {
    const withToken = names.filter((n) => stepText(n).includes("secrets.VERCEL_TOKEN"));
    expect(withToken).toEqual(["Pull Vercel project settings", "Deploy to Vercel"]);
    expect(job.slice(0, job.indexOf("steps:"))).not.toContain("VERCEL_TOKEN");
    expect(stepText("Build for Vercel (static output, functions and the CV PDF)")).not.toContain(
      "VERCEL_TOKEN",
    );
  });
  it("keeps the Cloudflare credentials out of the Vercel job", () => {
    expect(job).not.toContain("CLOUDFLARE_");
  });
});

describe("canonical deployment URL (ADR 0009)", () => {
  const site = /site:\s*"([^"]+)"/.exec(read("astro.config.mjs"))?.[1] ?? "";
  const files = [
    "README.md",
    "SECURITY.md",
    "astro.config.mjs",
    ...["docs", "src", "public", "scripts"].flatMap(walk),
  ].filter((f) => /\.(md|mjs|ts|tsx|astro|json|txt|yml|css|js)$/.test(f));
  // The previous Cloudflare host is documented once in README.md as the legacy address, which answers
  // with 301 redirects to the same path on the canonical origin for six months after launch.
  const LEGACY_HOST = "dr-kurakula-anudeep.tejaswinamara.workers.dev";
  const workersHosts = (text: string) => text.match(/(?:[\w-]+\.)+workers\.dev/gi) ?? [];

  it("reads a vercel.app origin from astro.config.mjs", () => {
    expect(site).toMatch(/^https:\/\/[\w-]+\.vercel\.app$/);
  });
  it("fails on any vercel.app host other than the canonical one", () => {
    const host = new URL(site).host;
    const stray = files.flatMap((f) =>
      (read(f).match(/[\w-]+\.vercel\.app/gi) ?? [])
        .filter((h) => h.toLowerCase() !== host)
        .map((h) => `${f}: ${h}`),
    );
    expect(stray).toEqual([]);
  });
  it("keeps the legacy workers.dev host out of everything but README.md and docs/", () => {
    const outside = files
      .filter((f) => f !== "README.md" && !f.startsWith("docs/"))
      .flatMap((f) => workersHosts(read(f)).map((h) => `${f}: ${h}`));
    expect(outside).toEqual([]);
  });
  it("allows only the documented legacy host, and README documents it as the legacy address", () => {
    for (const f of files)
      for (const h of workersHosts(read(f))) expect(h.toLowerCase(), f).toBe(LEGACY_HOST);
    expect(read("README.md")).toMatch(
      new RegExp(
        `^- \\*\\*Legacy address:\\*\\* https://${LEGACY_HOST.replaceAll(".", "\\.")} `,
        "m",
      ),
    );
  });
  it("uses the canonical origin as the live URL in README and SECURITY", () => {
    expect(read("README.md")).toMatch(
      new RegExp(`^- \\*\\*Live URL:\\*\\* ${site.replaceAll(".", "\\.")}\\s*$`, "m"),
    );
    expect(read("SECURITY.md")).toContain(`<${site}>`);
  });
  it("points the sitemap and security.txt at the canonical origin", () => {
    expect(read("public/robots.txt")).toContain(`Sitemap: ${site}/sitemap.xml`);
    expect(read("public/.well-known/security.txt")).toContain(
      `Canonical: ${site}/.well-known/security.txt`,
    );
    expect(read("docs/slo.yml")).toContain(`url: ${site}`);
  });
  it("configures vercel.json for dist and noindex admin headers", () => {
    const v = JSON.parse(read("vercel.json"));
    expect(v.outputDirectory).toBe("dist");
    for (const source of ["/admin(.*)", "/_admin/(.*)"]) {
      const h = v.headers.find((x: { source: string }) => x.source === source)?.headers ?? [];
      const get = (k: string) => h.find((x: { key: string }) => x.key === k)?.value;
      expect(get("X-Robots-Tag")).toContain("noindex");
      expect(get("Cache-Control")).toBe("no-store");
    }
  });
});
