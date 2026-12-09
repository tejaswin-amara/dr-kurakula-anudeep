import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import worker from "../cloudflare/worker.mjs";

// ADR 0013 and ADR 0014: Cloudflare is a noindex development mirror. The production host is a recorded
// choice (ADR 0014); the canonical origin is `site` in astro.config.mjs, and the mirror never claims it.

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
  it("never names an origin of its own, so pages keep the canonical link built from `site`", () => {
    const src = readFileSync("cloudflare/worker.mjs", "utf8").replace(/^\s*\/\/.*$/gm, "");
    expect(src).not.toMatch(/https?:\/\//);
    expect(readFileSync("astro.config.mjs", "utf8")).toMatch(/site:\s*"https:\/\/[^"/]+"/);
  });
  it("keeps the mirror's header map in step with the production headers in vercel.json", async () => {
    const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
    const prod: Record<string, string> = Object.fromEntries(
      vercel.headers
        .find((r: { source: string }) => r.source === "/(.*)")
        .headers.map((h: { key: string; value: string }) => [h.key, h.value]),
    );
    const res = await get("/");
    const sent = new Map([...res.headers.entries()].map(([k, v]) => [k.toLowerCase(), v]));
    // Intentional differences, each with its reason. Any other difference is drift and fails.
    // - X-Robots-Tag: mirror only; keeps the mirror out of search.
    // - Content-Security-Policy header: production only; the mirror relies on the per-page meta CSP (ADR 0014).
    // - Strict-Transport-Security `preload`: production only; the mirror's host suffix is shared and must
    //   not be submitted to a browser preload list.
    const mirrorOnly = ["x-robots-tag"];
    const prodOnly = ["content-security-policy"];
    for (const [key, value] of Object.entries(prod)) {
      const k = key.toLowerCase();
      if (prodOnly.includes(k)) {
        expect(sent.has(k), key).toBe(false);
      } else if (k === "strict-transport-security") {
        expect(value).toMatch(/; preload$/);
        expect(sent.get(k), key).toBe(value.replace(/; preload$/, ""));
      } else expect(sent.get(k), key).toBe(value);
    }
    const prodKeys = Object.keys(prod).map((k) => k.toLowerCase());
    const extra = [...sent.keys()].filter(
      (k) => !prodKeys.includes(k) && !mirrorOnly.includes(k) && k !== "content-type",
    );
    expect(extra).toEqual([]);
    expect(sent.get("x-robots-tag")).toContain("noindex");
  });
});
