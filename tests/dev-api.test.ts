// The local function server (`npm run dev:api`) serves the api/ handlers without a Vercel login.
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDevServer } from "../scripts/dev-api.mjs";

let base = "";
let server: ReturnType<typeof createDevServer>;
beforeAll(async () => {
  server = createDevServer({});
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((r) => server.close(r)));

describe("dev api server", () => {
  it("reports the assistant as disabled when it is not configured", async () => {
    const res = await fetch(`${base}/api/assistant/health`);
    expect(res.status).toBe(200);
    expect((await res.json()).enabled).toBe(false);
  });
  it("answers unknown routes with 404 JSON", async () => {
    const res = await fetch(`${base}/api/nope`);
    expect(res.status).toBe(404);
  });
  it("rejects the wrong method on the assistant", async () => {
    const res = await fetch(`${base}/api/assistant`);
    expect(res.status).toBe(405);
  });
  it("routes /api/admin/* to the admin handler (503 when not configured)", async () => {
    const res = await fetch(`${base}/api/admin/tree`);
    expect([401, 503]).toContain(res.status);
  });
});
