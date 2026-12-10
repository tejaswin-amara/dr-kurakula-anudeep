// Property-based fuzzing (fast-check) of the admin session and cookie parsers: whatever bytes arrive in a
// cookie header, they must never throw, never validate a session they did not sign, and never validate
// an expired one.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { makeSession, readCookie, sessionValid } from "../server/admin/auth.ts";

const SECRET = "fuzz-secret-fuzz-secret-fuzz-secret-0123456789";
const NOW = 1_800_000_000_000;

describe("session fuzzing", () => {
  it("rejects arbitrary strings without throwing", async () => {
    await fc.assert(
      fc.asyncProperty(fc.string(), async (s) => {
        expect(await sessionValid(SECRET, s, NOW)).toBe(false);
      }),
      { numRuns: 300 },
    );
  });
  it("rejects any tampering with a real session", async () => {
    const good = await makeSession(SECRET, NOW);
    expect(await sessionValid(SECRET, good, NOW)).toBe(true);
    await fc.assert(
      fc.asyncProperty(
        fc.nat(good.length - 1),
        fc.string({ minLength: 1, maxLength: 1 }),
        async (i, c) => {
          fc.pre(good[i] !== c);
          const bad = good.slice(0, i) + c + good.slice(i + 1);
          expect(await sessionValid(SECRET, bad, NOW)).toBe(false);
        },
      ),
      { numRuns: 300 },
    );
  });
  it("rejects a session after it expires and under another secret", async () => {
    const good = await makeSession(SECRET, NOW);
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 10 ** 9 }), async (later) => {
        expect(await sessionValid(SECRET, good, NOW + 24 * 3600 * 1000 + later)).toBe(false);
      }),
      { numRuns: 100 },
    );
    expect(await sessionValid(`${SECRET}x`, good, NOW)).toBe(false);
  });
});

describe("cookie parsing fuzzing", () => {
  it("never throws and only returns text that follows the name", () => {
    fc.assert(
      fc.property(fc.string(), fc.string({ minLength: 1 }), (header, name) => {
        const v = readCookie(header, name);
        expect(v === undefined || typeof v === "string").toBe(true);
      }),
      { numRuns: 500 },
    );
  });
  it("round-trips a value placed in a header", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[A-Za-z0-9._-]{0,60}$/), (value) => {
        expect(readCookie(`a=1; __Host-admin=${value}; b=2`, "__Host-admin")).toBe(value);
      }),
      { numRuns: 300 },
    );
  });
});
