// vercel.json (ADR 0009, docs/REBUILD_PLAN.md section 18.1): build shape, rewrites, redirects, headers,
// function limits and "production deploys only from CI".
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Header = { key: string; value: string };
type Rule = { source: string; headers: Header[] };
const config = JSON.parse(readFileSync("vercel.json", "utf8"));
const rules: Rule[] = config.headers;
const rule = (source: string) => rules.find((r) => r.source === source);
const value = (source: string, key: string) =>
  rule(source)?.headers.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value;

describe("build shape", () => {
  it("builds static output into dist with the Vercel build command and no adapter", () => {
    expect(config.framework).toBe("astro");
    expect(config.buildCommand).toBe("npm run vercel-build");
    expect(config.outputDirectory).toBe("dist");
    expect(readFileSync("astro.config.mjs", "utf8")).not.toMatch(/adapter|@astrojs\/vercel/);
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    expect(pkg.scripts["vercel-build"]).toContain("npm run build");
    expect(pkg.scripts["vercel-build"]).toContain("INCLUDE_CV_PDF");
    expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })).not.toContain(
      "@astrojs/vercel",
    );
  });
  it("uses clean URLs without trailing slashes, in Mumbai", () => {
    expect(config.cleanUrls).toBe(true);
    expect(config.trailingSlash).toBe(false);
    expect(config.regions).toEqual(["bom1"]);
  });
});

describe("functions, rewrites and redirects", () => {
  it("gives every function 30 s and rewrites /admin to the UI function", () => {
    expect(config.functions["api/**/*.ts"].maxDuration).toBe(30);
    expect(config.rewrites).toContainEqual({ source: "/admin", destination: "/api/admin/ui" });
  });
  it("has one function file per route in the plan", () => {
    for (const f of [
      "api/assistant.ts",
      "api/assistant/health.ts",
      "api/admin/[...path].ts",
      "api/admin/ui.ts",
    ])
      expect(existsSync(f), f).toBe(true);
    const all = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? all(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
      );
    expect(all("api").sort()).toEqual([
      "api/admin/[...path].ts",
      "api/admin/ui.ts",
      "api/assistant.ts",
      "api/assistant/health.ts",
    ]);
  });
  it("keeps the old Cloudflare redirects as permanent 308s", () => {
    const legacy = readFileSync("public/_redirects", "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => l.split(/\s+/));
    for (const [from, to] of legacy) {
      const r = config.redirects.find((x: { source: string }) => x.source === from);
      expect(r, from).toMatchObject({ destination: to, statusCode: 308 });
    }
    expect(config.redirects.length).toBe(legacy.length);
  });
});

describe("security headers", () => {
  const all = "/(.*)";
  it("sets the header CSP to exactly the directives a meta tag cannot carry", () => {
    const csp = value(all, "Content-Security-Policy") ?? "";
    const directives = csp.split(";").map((d) => d.trim());
    expect(directives).toEqual([
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "upgrade-insecure-requests",
    ]);
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
    // Hashes live in each page's meta tag, so the header carries no script or style source.
    expect(csp).not.toMatch(/script-src|style-src|default-src/);
  });
  it("sends the other security headers on every route", () => {
    expect(value(all, "X-Content-Type-Options")).toBe("nosniff");
    expect(value(all, "X-Frame-Options")).toBe("DENY");
    expect(value(all, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(value(all, "Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=(), payment=()",
    );
    expect(value(all, "Strict-Transport-Security")).toMatch(/max-age=\d{8,}/);
    expect(value(all, "Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(value(all, "Cross-Origin-Resource-Policy")).toBe("same-origin");
  });
  it("caches built assets for a year and never caches admin or API responses", () => {
    expect(value("/_astro/(.*)", "Cache-Control")).toBe("public, max-age=31536000, immutable");
    for (const source of ["/admin(.*)", "/_admin/(.*)", "/api/(.*)"]) {
      expect(value(source, "Cache-Control"), source).toBe("no-store");
      expect(value(source, "X-Robots-Tag"), source).toContain("noindex");
    }
  });
  it("keeps the admin framing and referrer headers", () => {
    for (const source of ["/admin(.*)", "/_admin/(.*)"]) {
      expect(value(source, "X-Frame-Options")).toBe("DENY");
      expect(value(source, "X-Content-Type-Options")).toBe("nosniff");
    }
  });
});

describe("deploys come from CI only", () => {
  it("turns off Vercel's own production deploy from main", () => {
    expect(config.git.deploymentEnabled).toEqual({ main: false });
  });
});
