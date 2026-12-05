// POST /api/assistant and GET /api/assistant/health as web-standard handlers (section 9.4).
// Order of checks: method, origin, key, body, rate limit, model, guards, stream. The question and the
// answer are never logged: only a result code and a duration leave this module.
import { boundedText, clientIp, jsonResponse, sameOrigin } from "../http.ts";
import { ASSISTANT_LIMIT, createLimiter, type Limiter, limiterConfigured } from "../ratelimit.ts";
import { answerEvents, type ErrorCode, encodeEvent, sseHeaders } from "./agui.ts";
import { corpus, type Fact } from "./corpus.ts";
import { createGeminiClient, DEFAULT_MODEL, type ModelClient, type Turn } from "./gemini.ts";
import { checkDraft, type Draft, fallbackDraft } from "./guard.ts";
import { buildSystemInstruction } from "./prompt.ts";

const MAX_BODY_BYTES = 8 * 1024;
const MAX_QUESTION_CHARS = 500;
const MAX_TURN_CHARS = 1500;
export const MAX_TURNS = 6;
const TIMEOUT_MS = 15_000;

export type AssistantEnv = Record<string, string | undefined>;
type LogEvent = { event: "assistant"; code: string; ms: number; turns?: number };
export type AssistantDeps = {
  /** Replaces the Gemini client (tests). */
  model?: ModelClient;
  /** Replaces the Upstash limiter (tests). */
  limit?: Limiter;
  facts?: Fact[];
  timeoutMs?: number;
  log?: (entry: LogEvent) => void;
};

const defaultLog = (entry: LogEvent) => console.info(JSON.stringify(entry));

const isEnabled = (env: AssistantEnv, deps: AssistantDeps) =>
  Boolean(env.APP_GEMINI_API_KEY || deps.model) && Boolean(deps.limit || limiterConfigured(env));

/** `{ enabled }`; false hides every Ask entry point on the site. */
export function handleHealth(request: Request, env: AssistantEnv, deps: AssistantDeps = {}) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return jsonResponse({ error: "Method not allowed" }, 405, { Allow: "GET, HEAD" });
  return jsonResponse({ enabled: isEnabled(env, deps) });
}

/** An AG-UI RUN_ERROR as the whole body, with the matching HTTP status. */
function errorResponse(status: number, code: ErrorCode, message: string, extra = {}) {
  return new Response(encodeEvent({ type: "RUN_ERROR", code, message }), {
    status,
    headers: { ...sseHeaders, "X-Content-Type-Options": "nosniff", ...extra },
  });
}

type Parsed = { turns: Turn[]; threadId: string; runId: string } | { error: string };

const clean = (s: string) => s.replace(/[^\P{Cc}\n\t]/gu, "").trim();
const safeId = (v: unknown, fallback: string) =>
  typeof v === "string" && /^[\w-]{1,64}$/.test(v) ? v : fallback;

/** Validates the AG-UI run input: a list of user and assistant messages ending in a user question. */
export function parseRequest(text: string): Parsed {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { error: "The request is not valid JSON." };
  }
  const input = body as { messages?: unknown; threadId?: unknown; runId?: unknown } | null;
  if (!input || typeof input !== "object" || !Array.isArray(input.messages))
    return { error: "Expected a list of messages." };
  const turns: Turn[] = [];
  for (const m of input.messages.slice(-MAX_TURNS)) {
    const msg = m as { role?: unknown; content?: unknown } | null;
    if (
      !msg ||
      (msg.role !== "user" && msg.role !== "assistant") ||
      typeof msg.content !== "string"
    )
      return { error: "Each message needs a role (user or assistant) and text." };
    const content = clean(msg.content);
    if (!content) return { error: "A message is empty." };
    if (content.length > MAX_TURN_CHARS) return { error: "A message is too long." };
    turns.push({ role: msg.role, text: content });
  }
  const last = turns.at(-1);
  if (last?.role !== "user") return { error: "The last message must be a question." };
  if (last.text.length > MAX_QUESTION_CHARS)
    return { error: `Questions are limited to ${MAX_QUESTION_CHARS} characters.` };
  // Gemini expects the conversation to begin with the visitor.
  while (turns[0]?.role === "assistant") turns.shift();
  return {
    turns,
    threadId: safeId(input.threadId, crypto.randomUUID()),
    runId: safeId(input.runId, crypto.randomUUID()),
  };
}

class Timeout extends Error {}

async function ask(
  model: ModelClient,
  system: string,
  turns: Turn[],
  timeoutMs: number,
): Promise<string> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Raced, so a client that ignores the abort signal still times out.
  const timedOut = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Timeout());
    }, timeoutMs);
  });
  try {
    return await Promise.race([
      model.generate({ system, turns, signal: controller.signal }),
      timedOut,
    ]);
  } catch (e) {
    if (e instanceof Timeout || controller.signal.aborted) throw new Timeout();
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export async function handleAssistant(
  request: Request,
  env: AssistantEnv,
  deps: AssistantDeps = {},
): Promise<Response> {
  const started = Date.now();
  const log = deps.log ?? defaultLog;
  const done = (code: string, response: Response, turns?: number) => {
    log({ event: "assistant", code, ms: Date.now() - started, ...(turns ? { turns } : {}) });
    return response;
  };

  if (request.method !== "POST")
    return done("method", errorResponse(405, "bad_request", "Use POST.", { Allow: "POST" }));
  if (!sameOrigin(request))
    return done("origin", errorResponse(403, "bad_request", "Requests must come from this site."));
  if (!isEnabled(env, deps))
    return done(
      "unavailable",
      errorResponse(503, "unavailable", "The assistant is not available."),
    );

  const text = await boundedText(request, MAX_BODY_BYTES);
  if (text === null)
    return done("too_large", errorResponse(413, "bad_request", "Request too large."));
  const parsed = parseRequest(text);
  if ("error" in parsed)
    return done("bad_request", errorResponse(400, "bad_request", parsed.error));

  const limit = deps.limit ?? createLimiter(env, ASSISTANT_LIMIT);
  const verdict = await limit(clientIp(request));
  if (verdict === "unconfigured")
    return done(
      "unavailable",
      errorResponse(503, "unavailable", "The assistant is not available."),
    );
  if (verdict === "limited")
    return done(
      "rate_limited",
      errorResponse(429, "rate_limited", "Too many questions. Try again in a minute.", {
        "Retry-After": "60",
      }),
    );

  const facts = deps.facts ?? corpus;
  const model =
    deps.model ??
    createGeminiClient(env.APP_GEMINI_API_KEY as string, env.GEMINI_MODEL || DEFAULT_MODEL);
  const timeoutMs = deps.timeoutMs ?? TIMEOUT_MS;

  // First attempt, then one stricter retry, then the safe fallback. Validation is finished before the
  // first byte is streamed, so a visitor never sees an answer that is later withdrawn.
  let draft: Draft | undefined;
  try {
    for (const strict of [false, true]) {
      const raw = await ask(model, buildSystemInstruction(facts, strict), parsed.turns, timeoutMs);
      const checked = checkDraft(raw, facts);
      if (checked.ok) {
        draft = checked.value;
        break;
      }
    }
  } catch (e) {
    return e instanceof Timeout
      ? done(
          "timeout",
          errorResponse(504, "timeout", "The answer took too long."),
          parsed.turns.length,
        )
      : done(
          "upstream",
          errorResponse(502, "upstream", "The language model is unavailable."),
          parsed.turns.length,
        );
  }
  const result = draft ?? fallbackDraft();

  const events = answerEvents({
    threadId: parsed.threadId,
    runId: parsed.runId,
    messageId: `${parsed.runId}-m`,
    ...result,
  });
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const event of events) controller.enqueue(encoder.encode(encodeEvent(event)));
      controller.close();
    },
  });
  return done(
    draft ? (result.refused ? "refused" : "answered") : "fallback",
    new Response(stream, {
      status: 200,
      headers: { ...sseHeaders, "X-Content-Type-Options": "nosniff" },
    }),
    parsed.turns.length,
  );
}
