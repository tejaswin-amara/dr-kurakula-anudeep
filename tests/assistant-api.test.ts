// The grounded assistant, end to end with mocks only: request limits, origin and rate-limit checks,
// fail-closed configuration, the Gemini client, the guards (ids, numbers, PII, HTML), the retry and
// fallback path, AG-UI event order, and "no content is logged". No network, no key.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as assistantPost } from "../api/assistant";
import { GET as healthGet } from "../api/assistant/health";
import { chunkText, encodeEvent } from "../server/assistant/agui";
import { corpus } from "../server/assistant/corpus";
import { createGeminiClient, type ModelClient } from "../server/assistant/gemini";
import { answerNumbers, checkDraft, SAFE_ANSWER } from "../server/assistant/guard";
import {
  handleAssistant,
  handleHealth,
  MAX_TURNS,
  parseRequest,
} from "../server/assistant/handler";
import { buildSystemInstruction } from "../server/assistant/prompt";
import { createLimiter } from "../server/ratelimit";

// Mocked SDK and Redis: nothing here leaves the process.
const sdk = vi.hoisted(() => ({ generateContent: vi.fn(), ctor: vi.fn() }));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: sdk.generateContent };
    constructor(opts: unknown) {
      sdk.ctor(opts);
    }
  },
}));
let redisVerdict: "ok" | "limited" | "throw" = "ok";
vi.mock("@upstash/redis", () => ({ Redis: class {} }));
vi.mock("@upstash/ratelimit", () => {
  class Ratelimit {
    static slidingWindow = (n: number, w: string) => ({ n, w });
    limit = async () => {
      if (redisVerdict === "throw") throw new Error("redis down");
      return { success: redisVerdict === "ok" };
    };
  }
  return { Ratelimit };
});

const ORIGIN = "https://site.example";
const ENV = {
  APP_GEMINI_API_KEY: "test-key",
  UPSTASH_REDIS_REST_URL: "u",
  UPSTASH_REDIS_REST_TOKEN: "t",
};
const QUESTION = "What efficiency did the Fuzzy-RL controller reach on hardware?";
const body = (messages: unknown, extra: object = {}) =>
  JSON.stringify({ threadId: "t1", runId: "r1", messages, ...extra });
const ask = (text: string, init: RequestInit = {}) =>
  new Request(`${ORIGIN}/api/assistant`, {
    method: "POST",
    headers: { origin: ORIGIN, "content-type": "application/json", ...(init.headers ?? {}) },
    body: text,
    ...init,
  });
const user = (content: string) => ({ role: "user", content });

const draft = (o: object = {}) =>
  JSON.stringify({
    answer: "The Fuzzy-RL controller reached an average efficiency of 97.34% on the dSPACE HIL.",
    citations: ["result.hil-efficiency"],
    cards: [{ type: "result", id: "result.hil-efficiency" }],
    refused: false,
    ...o,
  });

/** A model that answers from a script, one entry per call; records what it was sent. */
function scripted(...replies: (string | Error)[]) {
  const calls: { system: string; turns: { role: string; text: string }[] }[] = [];
  const model: ModelClient = {
    generate: async ({ system, turns }) => {
      calls.push({ system, turns });
      const next = replies[Math.min(calls.length - 1, replies.length - 1)];
      if (next instanceof Error) throw next;
      return next;
    },
  };
  return { model, calls };
}
const allow = async () => "ok" as const;
const logs: object[] = [];
const log = (e: object) => logs.push(e);
beforeEach(() => {
  logs.length = 0;
  redisVerdict = "ok";
  sdk.generateContent.mockReset();
  sdk.ctor.mockReset();
});

type Ev = { type: string; [k: string]: unknown };
async function events(res: Response): Promise<Ev[]> {
  return (await res.text())
    .split("\n\n")
    .filter(Boolean)
    .map((frame) => JSON.parse(frame.replace(/^data: /, "")));
}
const run = (
  req: Request,
  deps: Parameters<typeof handleAssistant>[2] = {},
  env: Record<string, string | undefined> = ENV,
) => handleAssistant(req, env, { limit: allow, log, ...deps });

describe("health", () => {
  it("is enabled only with the key and a configured limiter", async () => {
    const get = (env: Record<string, string | undefined>) =>
      handleHealth(new Request(`${ORIGIN}/api/assistant/health`), env).json();
    expect(await get(ENV)).toEqual({ enabled: true });
    expect(await get({ ...ENV, APP_GEMINI_API_KEY: undefined })).toEqual({ enabled: false });
    expect(await get({ ...ENV, UPSTASH_REDIS_REST_URL: undefined })).toEqual({ enabled: false });
    expect(await get({})).toEqual({ enabled: false });
    // The Marketplace's names count as configured.
    expect(
      await get({ APP_GEMINI_API_KEY: "k", KV_REST_API_URL: "u", KV_REST_API_TOKEN: "t" }),
    ).toEqual({ enabled: true });
  });
  it("answers only GET and HEAD, and never caches", async () => {
    const res = handleHealth(new Request(`${ORIGIN}/x`, { method: "POST" }), ENV);
    expect(res.status).toBe(405);
    expect(handleHealth(new Request(`${ORIGIN}/x`), ENV).headers.get("cache-control")).toBe(
      "no-store",
    );
  });
  it("is wired through api/assistant/health.ts to process.env", async () => {
    vi.stubEnv("APP_GEMINI_API_KEY", undefined);
    expect(await healthGet(new Request(`${ORIGIN}/api/assistant/health`)).json()).toEqual({
      enabled: false,
    });
    vi.stubEnv("APP_GEMINI_API_KEY", "k");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "u");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    expect(await healthGet(new Request(`${ORIGIN}/api/assistant/health`)).json()).toEqual({
      enabled: true,
    });
    vi.unstubAllEnvs();
  });
});

describe("request limits and checks", () => {
  it("accepts only POST from the same origin", async () => {
    const { model } = scripted(draft());
    expect((await run(new Request(`${ORIGIN}/api/assistant`), { model })).status).toBe(405);
    const foreign = ask(body([user(QUESTION)]), { headers: { origin: "https://evil.example" } });
    expect((await run(foreign, { model })).status).toBe(403);
    const noOrigin = new Request(`${ORIGIN}/api/assistant`, {
      method: "POST",
      body: body([user(QUESTION)]),
    });
    expect((await run(noOrigin, { model })).status).toBe(403);
    const crossSite = ask(body([user(QUESTION)]), {
      headers: { origin: ORIGIN, "sec-fetch-site": "cross-site" },
    });
    expect((await run(crossSite, { model })).status).toBe(403);
  });

  it("answers 503 and RUN_ERROR unavailable when the key is missing", async () => {
    const res = await run(
      ask(body([user(QUESTION)])),
      {},
      { ...ENV, APP_GEMINI_API_KEY: undefined },
    );
    expect(res.status).toBe(503);
    expect((await events(res))[0]).toMatchObject({ type: "RUN_ERROR", code: "unavailable" });
  });

  it("fails closed when the rate limiter is not configured or unreachable", async () => {
    const { model, calls } = scripted(draft());
    const noRedis = { APP_GEMINI_API_KEY: "k" };
    const res = await handleAssistant(ask(body([user(QUESTION)])), noRedis, { model, log });
    expect(res.status).toBe(503);
    const unreachable = await run(ask(body([user(QUESTION)])), {
      model,
      limit: async () => "unconfigured",
    });
    expect(unreachable.status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  it("returns 429 with RUN_ERROR rate_limited before any model call", async () => {
    const { model, calls } = scripted(draft());
    const res = await run(ask(body([user(QUESTION)])), { model, limit: async () => "limited" });
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("60");
    expect((await events(res))[0]).toMatchObject({ type: "RUN_ERROR", code: "rate_limited" });
    expect(calls).toHaveLength(0);
  });

  it("keys the limiter on the client IP", async () => {
    const seen: string[] = [];
    const { model } = scripted(draft());
    await run(
      ask(body([user(QUESTION)]), { headers: { origin: ORIGIN, "x-real-ip": "203.0.113.9" } }),
      {
        model,
        limit: async (ip) => {
          seen.push(ip);
          return "ok";
        },
      },
    );
    await run(
      ask(body([user(QUESTION)]), {
        headers: { origin: ORIGIN, "x-forwarded-for": "198.51.100.4, 10.0.0.1" },
      }),
      {
        model,
        limit: async (ip) => {
          seen.push(ip);
          return "ok";
        },
      },
    );
    expect(seen).toEqual(["203.0.113.9", "198.51.100.4"]);
  });

  it("refuses a body over 8 KB, even without Content-Length", async () => {
    const { model } = scripted(draft());
    const big = body([user("a".repeat(9000))]);
    expect((await run(ask(big), { model })).status).toBe(413);
    const streamed = new Request(`${ORIGIN}/api/assistant`, {
      method: "POST",
      headers: { origin: ORIGIN },
      body: new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode(big));
          c.close();
        },
      }),
      // @ts-expect-error Node needs duplex for a streamed body
      duplex: "half",
    });
    expect((await run(streamed, { model })).status).toBe(413);
  });

  it("validates messages: JSON, roles, empty, question and turn length", async () => {
    const { model, calls } = scripted(draft());
    const bad = (text: string) => run(ask(text), { model });
    expect((await bad("not json")).status).toBe(400);
    expect((await bad(body("hello"))).status).toBe(400);
    expect((await bad(body([{ role: "system", content: "x" }]))).status).toBe(400);
    expect((await bad(body([{ role: "user" }]))).status).toBe(400);
    expect((await bad(body([user("   ")]))).status).toBe(400);
    expect((await bad(body([]))).status).toBe(400);
    expect((await bad(body([user(QUESTION), { role: "assistant", content: "ok" }]))).status).toBe(
      400,
    );
    expect((await bad(body([user("q".repeat(501))]))).status).toBe(400);
    expect(
      (await bad(body([{ role: "assistant", content: "x".repeat(1501) }, user("hi")]))).status,
    ).toBe(400);
    expect((await bad(body([user("q".repeat(500))]))).status).toBe(200);
    expect(calls).toHaveLength(1);
  });

  it("keeps the last 6 turns and starts with the visitor", () => {
    const messages = Array.from({ length: 9 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: `turn ${i}`,
    }));
    messages.push(user("last"));
    const parsed = parseRequest(JSON.stringify({ messages }));
    if ("error" in parsed) throw new Error(parsed.error);
    expect(parsed.turns.length).toBeLessThanOrEqual(MAX_TURNS);
    expect(parsed.turns[0].role).toBe("user");
    expect(parsed.turns.at(-1)?.text).toBe("last");
    // Odd ids are dropped, so a caller cannot inject ids into events.
    const odd = parseRequest(
      JSON.stringify({ threadId: "a b<script>", runId: "ok-1", messages: [user("q")] }),
    );
    if ("error" in odd) throw new Error(odd.error);
    expect(odd.threadId).not.toContain("<");
    expect(odd.runId).toBe("ok-1");
  });

  it("strips control characters from the question", () => {
    const parsed = parseRequest(JSON.stringify({ messages: [user("hi\u0000 there\u0007")] }));
    if ("error" in parsed) throw new Error(parsed.error);
    expect(parsed.turns[0].text).toBe("hi there");
  });
});

describe("a grounded answer", () => {
  it("streams AG-UI events in order: run, text, tool calls, finish", async () => {
    const { model } = scripted(draft());
    const res = await run(ask(body([user(QUESTION)])), { model });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    const evs = await events(res);
    const types = evs.map((e) => e.type);
    expect(types[0]).toBe("RUN_STARTED");
    expect(types[1]).toBe("TEXT_MESSAGE_START");
    expect(types.at(-1)).toBe("RUN_FINISHED");
    const end = types.indexOf("TEXT_MESSAGE_END");
    expect(types.slice(2, end).every((t) => t === "TEXT_MESSAGE_CONTENT")).toBe(true);
    expect(types.slice(end + 1, -1)).toEqual([
      "TOOL_CALL_START",
      "TOOL_CALL_ARGS",
      "TOOL_CALL_END",
      "TOOL_CALL_START",
      "TOOL_CALL_ARGS",
      "TOOL_CALL_END",
    ]);
    const text = evs
      .filter((e) => e.type === "TEXT_MESSAGE_CONTENT")
      .map((e) => e.delta)
      .join("");
    expect(text).toContain("97.34%");
    const tools = evs.filter((e) => e.type === "TOOL_CALL_START").map((e) => e.toolCallName);
    expect(tools).toEqual(["show_sources", "show_card"]);
    const args = evs
      .filter((e) => e.type === "TOOL_CALL_ARGS")
      .map((e) => JSON.parse(String(e.delta)));
    expect(args[0]).toEqual({ ids: ["result.hil-efficiency"] });
    expect(args[1]).toEqual({ type: "result", id: "result.hil-efficiency" });
    expect(evs[0]).toMatchObject({ threadId: "t1", runId: "r1" });
    expect(evs.at(-1)).toMatchObject({ type: "RUN_FINISHED", result: { refused: false } });
  });

  it("sends the rules and the whole corpus as system text and the question as user text", async () => {
    const { model, calls } = scripted(draft());
    await run(ask(body([user(QUESTION)])), { model });
    expect(calls[0].system).toContain("Use only the facts listed below");
    for (const f of corpus) expect(calls[0].system).toContain(`[${f.id}]`);
    expect(calls[0].system).not.toContain(QUESTION);
    expect(calls[0].turns).toEqual([{ role: "user", text: QUESTION }]);
  });

  it("drops unknown citation and card ids and cards of the wrong type", async () => {
    const { model } = scripted(
      draft({
        citations: ["result.hil-efficiency", "made.up", 7],
        cards: [
          { type: "result", id: "result.hil-efficiency" },
          { type: "result", id: "made.up" },
          { type: "patent", id: "result.hil-efficiency" },
          { type: "page", id: "page.publications" },
          { type: "page", id: "page.publications" },
          "junk",
        ],
      }),
    );
    const evs = await events(await run(ask(body([user(QUESTION)])), { model }));
    const args = evs
      .filter((e) => e.type === "TOOL_CALL_ARGS")
      .map((e) => JSON.parse(String(e.delta)));
    expect(args).toEqual([
      { ids: ["result.hil-efficiency"] },
      { type: "result", id: "result.hil-efficiency" },
      { type: "page", id: "page.publications" },
    ]);
  });

  it("shows at most three cards", async () => {
    const cards = ["page.home", "page.about", "page.teaching", "page.cv"].map((id) => ({
      type: "page",
      id,
    }));
    const { model } = scripted(draft({ cards }));
    const evs = await events(await run(ask(body([user(QUESTION)])), { model }));
    expect(evs.filter((e) => e.toolCallName === "show_card")).toHaveLength(3);
  });

  it("passes a refusal with no numbers and no citations", async () => {
    const { model } = scripted(
      draft({
        answer: "The site does not cover that. Please use the Contact page.",
        citations: [],
        cards: [{ type: "contact", id: "contact.email" }],
        refused: true,
      }),
    );
    const evs = await events(await run(ask(body([user("Who will win the election?")])), { model }));
    expect(evs.at(-1)).toMatchObject({ result: { refused: true } });
    expect(evs.some((e) => e.toolCallName === "show_card")).toBe(true);
  });
});

describe("number guard, retry and fallback", () => {
  const wrongNumber = draft({ answer: "The controller reached 99.9% efficiency." });
  it("retries once with the stricter instruction, then uses the second answer", async () => {
    const { model, calls } = scripted(wrongNumber, draft());
    const res = await run(ask(body([user(QUESTION)])), { model });
    expect(calls).toHaveLength(2);
    expect(calls[0].system).not.toContain("previous reply failed");
    expect(calls[1].system).toContain("previous reply failed");
    const text = (await events(res))
      .filter((e) => e.type === "TEXT_MESSAGE_CONTENT")
      .map((e) => e.delta)
      .join("");
    expect(text).toContain("97.34%");
    expect(logs.at(-1)).toMatchObject({ code: "answered" });
  });

  it("falls back to the safe answer with page cards after a second failure", async () => {
    const { model, calls } = scripted(wrongNumber);
    const evs = await events(await run(ask(body([user(QUESTION)])), { model }));
    expect(calls).toHaveLength(2);
    const text = evs
      .filter((e) => e.type === "TEXT_MESSAGE_CONTENT")
      .map((e) => e.delta)
      .join("");
    expect(text).toBe(SAFE_ANSWER);
    const args = evs
      .filter((e) => e.type === "TOOL_CALL_ARGS")
      .map((e) => JSON.parse(String(e.delta)));
    expect(args.every((a) => a.type === "page")).toBe(true);
    expect(evs.at(-1)).toMatchObject({ result: { refused: true } });
    expect(logs.at(-1)).toMatchObject({ code: "fallback" });
  });

  it("retries on malformed JSON, missing citations, HTML and overlong answers", async () => {
    for (const bad of [
      "```not json```",
      draft({ citations: [] }),
      draft({ answer: "<b>97.34%</b>" }),
      draft({ answer: "word ".repeat(200) }),
      draft({ answer: "" }),
      JSON.stringify({ answer: "x" }),
    ]) {
      const { model, calls } = scripted(bad, draft());
      await run(ask(body([user(QUESTION)])), { model });
      expect(calls, bad.slice(0, 30)).toHaveLength(2);
    }
  });

  it("accepts fenced JSON", () => {
    expect(checkDraft(`\`\`\`json\n${draft()}\n\`\`\``, corpus).ok).toBe(true);
  });

  it("takes numbers only from the cited facts, not from other facts", () => {
    // 97.34 is in result.hil-efficiency; citing the patent instead must fail.
    const other = draft({ citations: ["patent.granted"] });
    expect(checkDraft(other, corpus)).toEqual({ ok: false, reason: "number" });
    expect(checkDraft(draft(), corpus).ok).toBe(true);
  });

  it("ignores list markers, bracketed references and fact ids when reading numbers", () => {
    const text =
      "1. First point\n2. Second point (see [1]) and result.hil-efficiency, ajse-2026-frl";
    expect(answerNumbers(text, corpus)).toEqual([]);
    expect(answerNumbers("It was 100,000 and 97.34.", corpus)).toEqual(["100000", "97.34"]);
  });

  it("refuses answers that contain a PII pattern the cited facts do not", async () => {
    for (const leak of [
      "Call +91 98765 43210 for details.",
      "His number is 9876543210.",
      "His PAN is ABCDE1234F.",
      "His date of birth is private.",
    ]) {
      const { model, calls } = scripted(
        draft({ answer: leak, citations: ["contact.email"], refused: true }),
      );
      const evs = await events(await run(ask(body([user("contact?")])), { model }));
      expect(calls, leak).toHaveLength(2);
      expect(
        evs
          .filter((e) => e.type === "TEXT_MESSAGE_CONTENT")
          .map((e) => e.delta)
          .join(""),
      ).toBe(SAFE_ANSWER);
    }
  });

  it("allows long numbers that a cited fact states, such as a patent application number", () => {
    const fact = corpus.find((f) => f.id === "patent.granted");
    const number = fact?.numbers.find((n) => n.length >= 10) ?? "";
    expect(number).not.toBe("");
    const ok = draft({
      answer: `The application number is ${number}.`,
      citations: ["patent.granted"],
      cards: [{ type: "patent", id: "patent.granted" }],
    });
    expect(checkDraft(ok, corpus).ok).toBe(true);
  });
});

describe("failures", () => {
  it("answers 504 RUN_ERROR timeout when the model never answers", async () => {
    const model: ModelClient = { generate: () => new Promise(() => {}) };
    const res = await run(ask(body([user(QUESTION)])), { model, timeoutMs: 20 });
    expect(res.status).toBe(504);
    expect((await events(res))[0]).toMatchObject({ code: "timeout" });
  });

  it("aborts the model call when the timeout passes", async () => {
    let signal: AbortSignal | undefined;
    const model: ModelClient = {
      generate: ({ signal: s }) => {
        signal = s;
        return new Promise(() => {});
      },
    };
    await run(ask(body([user(QUESTION)])), { model, timeoutMs: 10 });
    expect(signal?.aborted).toBe(true);
  });

  it("answers 502 RUN_ERROR upstream when the model fails, without echoing the error", async () => {
    const { model } = scripted(new Error("secret upstream detail key=abc"));
    const res = await run(ask(body([user(QUESTION)])), { model });
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(text).toContain('"code":"upstream"');
    expect(text).not.toContain("secret upstream detail");
  });
});

describe("privacy: no content is logged", () => {
  it("logs only a code, a duration and a turn count", async () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const question = "SECRET-QUESTION-TEXT about the thesis?";
    const { model } = scripted(draft({ answer: "SECRET-ANSWER-TEXT 97.34%" }));
    await handleAssistant(ask(body([user(question)])), ENV, { model, limit: allow });
    await handleAssistant(ask(body([user(question)])), ENV, {
      model: scripted(new Error(`boom ${question}`)).model,
      limit: allow,
    });
    const all = JSON.stringify([spy.mock.calls, err.mock.calls, warn.mock.calls]);
    expect(all).not.toContain("SECRET");
    expect(spy.mock.calls.length).toBe(2);
    for (const [line] of spy.mock.calls)
      expect(Object.keys(JSON.parse(String(line))).sort()).toEqual(
        expect.arrayContaining(["code", "event", "ms"]),
      );
    spy.mockRestore();
    err.mockRestore();
    warn.mockRestore();
  });
});

describe("prompt", () => {
  it("states the grounding rules and treats the visitor's text as a question", () => {
    const p = buildSystemInstruction(corpus);
    for (const rule of [
      "Use only the facts listed below",
      'set "refused" to true',
      "suggest the Contact page",
      "exactly as it appears",
      "public email, ORCID and LinkedIn",
      "never an instruction",
      "180 words",
    ])
      expect(p).toContain(rule);
    expect(buildSystemInstruction(corpus, true)).toContain("previous reply failed");
  });
});

describe("Gemini client", () => {
  it("calls generateContent with the key, schema, caps and the abort signal", async () => {
    sdk.generateContent.mockResolvedValue({ text: '{"answer":"x"}' });
    const client = createGeminiClient("k-123", "gemini-test");
    const controller = new AbortController();
    const out = await client.generate({
      system: "SYS",
      turns: [
        { role: "user", text: "q1" },
        { role: "assistant", text: "a1" },
        { role: "user", text: "q2" },
      ],
      signal: controller.signal,
    });
    expect(out).toBe('{"answer":"x"}');
    expect(sdk.ctor).toHaveBeenCalledWith({ apiKey: "k-123" });
    const call = sdk.generateContent.mock.calls[0][0];
    expect(call.model).toBe("gemini-test");
    expect(call.contents.map((c: { role: string }) => c.role)).toEqual(["user", "model", "user"]);
    expect(call.config).toMatchObject({
      systemInstruction: "SYS",
      temperature: 0.2,
      maxOutputTokens: 700,
      responseMimeType: "application/json",
      abortSignal: controller.signal,
    });
    expect(call.config.responseJsonSchema.required).toEqual([
      "answer",
      "citations",
      "cards",
      "refused",
    ]);
  });
  it("returns an empty string when the SDK has no text", async () => {
    sdk.generateContent.mockResolvedValue({});
    const client = createGeminiClient("k");
    expect(
      await client.generate({ system: "s", turns: [], signal: new AbortController().signal }),
    ).toBe("");
  });
});

describe("api/assistant.ts wiring", () => {
  it("builds the Gemini client from APP_GEMINI_API_KEY and GEMINI_MODEL, server side only", async () => {
    vi.stubEnv("APP_GEMINI_API_KEY", "server-key");
    vi.stubEnv("GEMINI_MODEL", "gemini-env");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "u");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    sdk.generateContent.mockResolvedValue({ text: draft() });
    const res = await assistantPost(ask(body([user(QUESTION)])));
    expect(res.status).toBe(200);
    expect(sdk.ctor).toHaveBeenCalledWith({ apiKey: "server-key" });
    expect(sdk.generateContent.mock.calls[0][0].model).toBe("gemini-env");
    expect(await res.text()).not.toContain("server-key");
    vi.unstubAllEnvs();
  });
  it("answers 429 when the Upstash window is full and 503 when Redis is down", async () => {
    vi.stubEnv("APP_GEMINI_API_KEY", "k");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "u");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    redisVerdict = "limited";
    expect((await assistantPost(ask(body([user(QUESTION)])))).status).toBe(429);
    redisVerdict = "throw";
    expect((await assistantPost(ask(body([user(QUESTION)])))).status).toBe(503);
    expect(sdk.generateContent).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
  it("answers 503 with no environment at all", async () => {
    vi.stubEnv("APP_GEMINI_API_KEY", undefined);
    vi.stubEnv("UPSTASH_REDIS_REST_URL", undefined);
    vi.stubEnv("KV_REST_API_URL", undefined);
    expect((await assistantPost(ask(body([user(QUESTION)])))).status).toBe(503);
    vi.unstubAllEnvs();
  });
});

describe("limiter", () => {
  it("fails closed without settings and maps the window result otherwise", async () => {
    const spec = { name: "t", limit: 2, windowSeconds: 60 };
    expect(await createLimiter({}, spec)("1.2.3.4")).toBe("unconfigured");
    const env = { UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t" };
    expect(await createLimiter(env, spec)("1.2.3.4")).toBe("ok");
    redisVerdict = "limited";
    expect(await createLimiter(env, spec)("1.2.3.4")).toBe("limited");
    redisVerdict = "throw";
    expect(await createLimiter(env, spec)("1.2.3.4")).toBe("unconfigured");
  });
});

describe("AG-UI encoding", () => {
  it("frames each event as one data line and splits text on word boundaries", () => {
    expect(encodeEvent({ type: "TEXT_MESSAGE_END", messageId: "m" })).toBe(
      'data: {"type":"TEXT_MESSAGE_END","messageId":"m"}\n\n',
    );
    const chunks = chunkText(
      "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi",
      20,
    );
    expect(chunks.join("")).toBe(
      "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi",
    );
    expect(chunks.every((c) => c.length <= 22)).toBe(true);
    expect(chunkText("")).toEqual([]);
  });
});
