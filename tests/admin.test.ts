// The local admin dashboard: validation rules and the HTTP API (token, host, origin, writes, backups).
import { cpSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAdminServer } from "../scripts/admin/server.mjs";
import { fileNames, validate } from "../scripts/admin/validate.mjs";

const load = (f: string) => JSON.parse(readFileSync(join("src/data", f), "utf8"));

describe("validate", () => {
  it.each(fileNames as string[])("accepts the committed %s", (f) => {
    expect(validate(f, load(f))).toEqual([]);
  });

  it("reports wrong types, missing and unknown fields with their path", () => {
    const profile = load("profile.json");
    delete profile.headline;
    profile.email = 5;
    profile.surprise = 1;
    const errors: string[] = validate("profile.json", profile);
    expect(errors).toContain("profile.headline: required");
    expect(errors).toContain("profile.email: expected string, got number");
    expect(errors).toContain("profile.surprise: unknown field");
  });

  it("keeps the site rules: Dr. title, DOI shape, unique ids, a granted patent", () => {
    const profile = load("profile.json");
    profile.name = "Anudeep";
    expect(validate("profile.json", profile)).toContain('profile.name: keep the "Dr." title');

    const pubs = load("publications.json");
    pubs[0].doi = "not-a-doi";
    pubs[1].id = pubs[0].id;
    const pubErrors: string[] = validate("publications.json", pubs);
    expect(pubErrors.some((e) => e.includes("not a DOI"))).toBe(true);
    expect(pubErrors.some((e) => e.includes("duplicate"))).toBe(true);

    const patents = load("patents.json").map((p: { status: string }) => ({
      ...p,
      status: "filed",
    }));
    expect(
      validate("patents.json", patents).some((e: string) => e.includes("granted patent")),
    ).toBe(true);
  });

  it("refuses files that are not on the list", () => {
    expect(validate("../../package.json", {})).toEqual([
      "../../package.json: not an editable file",
    ]);
  });
});

describe("admin server", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "admin-data-"));
  const backupDir = mkdtempSync(join(tmpdir(), "admin-bak-"));
  const { server, token } = createAdminServer({ dataDir, backupDir, format: false });
  let base = "";
  const headers = (extra: Record<string, string> = {}) => ({
    "x-admin-token": token,
    "content-type": "application/json",
    origin: base,
    ...extra,
  });

  beforeAll(async () => {
    cpSync("src/data", dataDir, { recursive: true });
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => server.close());

  it("serves the page without a token but the API only with one", async () => {
    expect((await fetch(`${base}/`)).status).toBe(200);
    expect((await fetch(`${base}/api/files`)).status).toBe(401);
    expect(
      (await fetch(`${base}/api/files`, { headers: { "x-admin-token": "wrong" } })).status,
    ).toBe(401);
    expect((await fetch(`${base}/api/files`, { headers: headers() })).status).toBe(200);
  });

  it("rejects an unexpected Host header (DNS rebinding) and a foreign Origin on writes", async () => {
    const status = await new Promise<number>((ok) => {
      const { port } = new URL(base);
      const req = request(
        {
          host: "127.0.0.1",
          port,
          path: "/api/files",
          headers: { host: "evil.example", "x-admin-token": token },
        },
        (res) => {
          res.resume();
          ok(res.statusCode ?? 0);
        },
      );
      req.end();
    });
    expect(status).toBe(403);
    const r = await fetch(`${base}/api/data/profile.json`, {
      method: "PUT",
      headers: headers({ origin: "https://evil.example" }),
      body: JSON.stringify({ data: load("profile.json") }),
    });
    expect(r.status).toBe(403);
  });

  it("only opens listed files (no path traversal)", async () => {
    for (const name of ["..%2Fpackage.json", "package.json", "%2e%2e%2f%2e%2e%2fetc%2fpasswd"]) {
      const r = await fetch(`${base}/api/data/${name}`, { headers: headers() });
      expect(r.status).toBe(404);
    }
  });

  it("returns errors for bad data and leaves the file alone", async () => {
    const before = readFileSync(join(dataDir, "profile.json"), "utf8");
    const bad = { ...load("profile.json"), email: "nope" };
    const r = await fetch(`${base}/api/data/profile.json`, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify({ data: bad }),
    });
    expect(r.status).toBe(422);
    expect((await r.json()).errors).toContain("profile.email: not an email address");
    expect(readFileSync(join(dataDir, "profile.json"), "utf8")).toBe(before);
  });

  it("saves valid data, keeps a backup, and honours dryRun", async () => {
    const edited = { ...load("profile.json"), headline: "A new headline." };
    const dry = await fetch(`${base}/api/data/profile.json`, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify({ data: edited, dryRun: true }),
    });
    expect((await dry.json()).dryRun).toBe(true);
    expect(JSON.parse(readFileSync(join(dataDir, "profile.json"), "utf8")).headline).not.toBe(
      "A new headline.",
    );

    const r = await fetch(`${base}/api/data/profile.json`, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify({ data: edited }),
    });
    expect(r.status).toBe(200);
    expect(JSON.parse(readFileSync(join(dataDir, "profile.json"), "utf8")).headline).toBe(
      "A new headline.",
    );
    const backups = readdirSync(backupDir).filter((f) => f.startsWith("profile.json."));
    expect(backups).toHaveLength(1);
    expect(JSON.parse(readFileSync(join(backupDir, backups[0]), "utf8")).headline).toBe(
      load("profile.json").headline,
    );
  });
});
