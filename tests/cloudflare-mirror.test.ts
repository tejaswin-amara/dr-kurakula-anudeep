import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import worker from "../cloudflare/worker.mjs";

// ADR 0013: Cloudflare is a development mirror. Vercel is the only production host and canonical origin.

const strip = (jsonc: string) => jsonc.replace(/^\s*\/\/.*$/gm, "");
const config = JSON.parse(strip(readFileSync("wrangler.jsonc", "utf8")));

describe("wrangler.jsonc (development mirror)", () => {
  it("serves dist/ as assets and has the previews block that `wrangler preview` needs", () => {
    expect(config.name).toBe("dr-kurakula-anudeep");
    expect(config.main).toBe("cloudflare/worker.mjs");
    expect(config.assets.directory).toBe("./dist");
    expect(config.assets.binding).toBe("ASSETS");
    expect(config.assets.html_handling).toBe("drop-trailing-slash");
    expect(config.previews).toEqual({});
  });
  it("holds no secrets, variables or extra bindings", () => {
    for (const key of [
      "vars",
      "kv_namespaces",
      "d1_databases",
      "r2_buckets",
      "services",
      "routes",
      "env",
    ])
      expect(config, key).not.toHaveProperty(key);
    expect(strip(readFileSync("wrangler.jsonc", "utf8"))).not.toMatch(
      /secret|token|password|hash/i,
    );
  });
  it("keeps the production pieces out: no _headers or _redirects in public, no wrangler dependency", () => {
    expect(existsSync("public/_headers")).toBe(false);
    expect(existsSync("public/_redirects")).toBe(false);
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })).not.toContain("wrangler");
  });
});

describe("cloudflare/worker.mjs", () => {
  const env = {
    ASSETS: {
      fetch: async () =>
        new Response("<h1>page</h1>", { headers: { "Content-Type": "text/html" } }),
    },
  };
  const get = (path: string) => worker.fetch(new Request(`https://mirror.example${path}`), env);

  it("marks every response noindex and adds the security headers", async () => {
    for (const path of ["/", "/about", "/missing"]) {
      const res = await get(path);
      expect(res.headers.get("X-Robots-Tag"), path).toBe("noindex, nofollow");
      expect(res.headers.get("X-Frame-Options"), path).toBe("DENY");
      expect(res.headers.get("X-Content-Type-Options"), path).toBe("nosniff");
      expect(res.headers.get("Strict-Transport-Security"), path).toContain("max-age=");
    }
  });
  it("passes assets through unchanged", async () => {
    const res = await get("/");
    expect(await res.text()).toBe("<h1>page</h1>");
    expect(res.headers.get("Content-Type")).toBe("text/html");
  });
  it("disallows crawling in robots.txt", async () => {
    const res = await get("/robots.txt");
    expect(await res.text()).toContain("Disallow: /");
  });
  it("does not serve the admin or the API", async () => {
    for (const path of ["/admin", "/admin/", "/_admin/app.js", "/api/admin/login"]) {
      expect((await get(path)).status, path).toBe(404);
    }
  });
  it("keeps the Vercel origin as the only canonical in the built pages", () => {
    const astro = readFileSync("astro.config.mjs", "utf8");
    expect(astro).toContain("https://dr-kurakula-anudeep.vercel.app");
  });
});
