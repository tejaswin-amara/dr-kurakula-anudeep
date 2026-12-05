// The browser side of the assistant that needs no DOM: the AG-UI stream reader, the request, the health
// check, and the conversation state machine. The UI itself is covered by tests/assistant.spec.ts.
import { describe, expect, it } from "vitest";
import { answerEvents, encodeEvent } from "../server/assistant/agui";
import { initialState, reduce, requestMessages } from "../src/islands/assistant/machine";
import {
  AssistantError,
  assistantEnabled,
  readEvents,
  runAssistant,
} from "../src/islands/assistant/protocol";

const streamOf = (text: string, split = 7) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      const bytes = new TextEncoder().encode(text);
      for (let i = 0; i < bytes.length; i += split) c.enqueue(bytes.slice(i, i + split));
      c.close();
    },
  });
const collect = async <T>(gen: AsyncIterable<T>) => {
  const out: T[] = [];
  for await (const x of gen) out.push(x);
  return out;
};
const sample = answerEvents({
  threadId: "t",
  runId: "r",
  messageId: "m",
  answer: "The controller reached an average efficiency of 97.34% on hardware.",
  citations: ["result.hil-efficiency"],
  cards: [{ type: "result", id: "result.hil-efficiency" }],
  refused: false,
});
const sse = sample.map(encodeEvent).join("");

describe("stream reader", () => {
  it("rebuilds events split across arbitrary chunk boundaries", async () => {
    for (const split of [1, 3, 7, 50, 10_000])
      expect(await collect(readEvents(streamOf(sse, split)))).toEqual(sample);
  });
  it("ignores comments, blank frames and non-JSON frames", async () => {
    const text = `: keep-alive\n\ndata: not json\n\n${encodeEvent(sample[0])}\n\n`;
    expect(await collect(readEvents(streamOf(text)))).toEqual([sample[0]]);
  });
  it("handles CRLF frames", async () => {
    const text = sample.map((e) => `data: ${JSON.stringify(e)}\r\n\r\n`).join("");
    expect(await collect(readEvents(streamOf(text)))).toEqual(sample);
  });
});

describe("request", () => {
  const messages = [{ role: "user" as const, content: "Hello?" }];
  it("posts JSON to /api/assistant and yields the events", async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(streamOf(sse), { status: 200 });
    }) as unknown as typeof fetch;
    const events = await collect(runAssistant(messages, new AbortController().signal, fetchImpl));
    expect(events).toEqual(sample);
    expect(seen?.url).toBe("/api/assistant");
    expect(seen?.init.method).toBe("POST");
    expect(seen?.init.credentials).toBe("omit");
    expect(JSON.parse(String(seen?.init.body)).messages).toEqual(messages);
  });
  it("turns an HTTP error with a RUN_ERROR body into that error", async () => {
    const body = encodeEvent({ type: "RUN_ERROR", code: "rate_limited", message: "slow down" });
    const fetchImpl = (async () => new Response(body, { status: 429 })) as unknown as typeof fetch;
    const err = await collect(
      runAssistant(messages, new AbortController().signal, fetchImpl),
    ).catch((e) => e);
    expect(err).toBeInstanceOf(AssistantError);
    expect(err.kind).toBe("rate_limited");
  });
  it("maps an unreadable error to unavailable (5xx) and a thrown fetch to network", async () => {
    const down = (async () => new Response("oops", { status: 503 })) as unknown as typeof fetch;
    expect(
      (await collect(runAssistant(messages, new AbortController().signal, down)).catch((e) => e))
        .kind,
    ).toBe("unavailable");
    const offline = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect(
      (await collect(runAssistant(messages, new AbortController().signal, offline)).catch((e) => e))
        .kind,
    ).toBe("network");
  });
  it("lets an abort through as an AbortError, not as a network error", async () => {
    const controller = new AbortController();
    const fetchImpl = (async (_u: string, init: RequestInit) => {
      controller.abort();
      init.signal?.throwIfAborted();
      return new Response("");
    }) as unknown as typeof fetch;
    const err = await collect(runAssistant(messages, controller.signal, fetchImpl)).catch((e) => e);
    expect(err.name).toBe("AbortError");
  });
});

describe("health check", () => {
  const reply = (body: unknown, ok = true) =>
    (async () =>
      new Response(JSON.stringify(body), { status: ok ? 200 : 503 })) as unknown as typeof fetch;
  const memory = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    };
  };
  it("is true only for {enabled:true}", async () => {
    expect(await assistantEnabled(reply({ enabled: true }), memory())).toBe(true);
    expect(await assistantEnabled(reply({ enabled: false }), memory())).toBe(false);
    expect(await assistantEnabled(reply({}), memory())).toBe(false);
    expect(await assistantEnabled(reply({ enabled: true }, false), memory())).toBe(false);
  });
  it("is false when the request fails, on a static host or offline", async () => {
    const down = (async () => {
      throw new TypeError("offline");
    }) as unknown as typeof fetch;
    expect(await assistantEnabled(down, memory())).toBe(false);
    const notJson = (async () =>
      new Response("<html>", { status: 200 })) as unknown as typeof fetch;
    expect(await assistantEnabled(notJson, memory())).toBe(false);
  });
  it("asks once per session and survives unavailable storage", async () => {
    let calls = 0;
    const counting = (async () => {
      calls++;
      return new Response(JSON.stringify({ enabled: true }));
    }) as unknown as typeof fetch;
    const store = memory();
    expect(await assistantEnabled(counting, store)).toBe(true);
    expect(await assistantEnabled(counting, store)).toBe(true);
    expect(calls).toBe(1);
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(await assistantEnabled(counting, broken)).toBe(true);
  });
});

describe("conversation state machine", () => {
  const send = (state = initialState, q = "What did the thesis find?", id = "u1") =>
    reduce(state, { type: "ask", question: q, id });
  const feed = (state: ReturnType<typeof send>, events = sample) =>
    events.reduce((s, event) => reduce(s, { type: "event", event }), state);

  it("starts empty and ready", () => {
    expect(initialState).toMatchObject({ phase: "ready", messages: [], error: null });
  });
  it("adds the question and moves to sending, ignoring blanks and double sends", () => {
    const s = send();
    expect(s.phase).toBe("sending");
    expect(s.messages).toEqual([
      expect.objectContaining({ role: "user", text: "What did the thesis find?" }),
    ]);
    expect(send(s, "again", "u2")).toBe(s);
    expect(send(initialState, "   ")).toBe(initialState);
  });
  it("builds the answer, its sources and its cards from the events", () => {
    const s = feed(send());
    expect(s.phase).toBe("ready");
    const a = s.messages.at(-1);
    expect(a).toMatchObject({
      role: "assistant",
      text: "The controller reached an average efficiency of 97.34% on hardware.",
      sources: ["result.hil-efficiency"],
      cards: [{ type: "result", id: "result.hil-efficiency" }],
      refused: false,
    });
  });
  it("marks a refusal from RUN_FINISHED", () => {
    const refused = answerEvents({
      threadId: "t",
      runId: "r",
      messageId: "m",
      answer: "Not covered.",
      citations: [],
      cards: [],
      refused: true,
    });
    expect(feed(send(), refused).messages.at(-1)?.refused).toBe(true);
  });
  it("shows an error and drops the half-written answer, keeping the question", () => {
    const partial = send();
    const mid = sample
      .slice(0, 3)
      .reduce((s, event) => reduce(s, { type: "event", event }), partial);
    expect(mid.messages.at(-1)?.role).toBe("assistant");
    const failed = reduce(mid, { type: "fail", kind: "timeout" });
    expect(failed.phase).toBe("ready");
    expect(failed.error).toBe("timeout");
    expect(failed.messages.map((m) => m.role)).toEqual(["user"]);
    // RUN_ERROR events do the same.
    const viaEvent = reduce(partial, {
      type: "event",
      event: { type: "RUN_ERROR", code: "upstream", message: "x" },
    });
    expect(viaEvent.error).toBe("upstream");
  });
  it("ignores a failure that arrives after the run finished", () => {
    const done = feed(send());
    expect(reduce(done, { type: "fail", kind: "upstream" })).toBe(done);
  });
  it("retries the same question without adding a second copy", () => {
    const failed = reduce(send(), { type: "fail", kind: "network" });
    const again = reduce(failed, { type: "retry" });
    expect(again.phase).toBe("sending");
    expect(again.error).toBeNull();
    expect(again.messages).toHaveLength(1);
    expect(reduce(initialState, { type: "retry" })).toBe(initialState);
  });
  it("stops back to ready and clears everything on request", () => {
    const stopped = reduce(send(), { type: "stop" });
    expect(stopped.phase).toBe("ready");
    expect(stopped.error).toBeNull();
    expect(reduce(feed(send()), { type: "clear" })).toEqual(initialState);
  });
  it("sends only the last six turns", () => {
    let s = initialState;
    for (let i = 0; i < 5; i++) s = feed(send(s, `question ${i}`, `u${i}`));
    const messages = requestMessages(send(s, "latest", "u9"));
    expect(messages.length).toBeLessThanOrEqual(6);
    expect(messages.at(-1)).toEqual({ role: "user", content: "latest" });
    expect(messages[0].role).toBe("user");
  });
  it("ignores stream events when nothing is being asked", () => {
    expect(reduce(initialState, { type: "event", event: sample[0] })).toBe(initialState);
  });
});
