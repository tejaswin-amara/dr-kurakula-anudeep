// Plain AG-UI over fetch and Server-Sent Events (ADR 0008 fallback; no CopilotKit runtime needed).
// The endpoint answers with `data: <json>\n\n` frames; this file reads them and asks the questions.
import type { AguiEvent, ErrorCode } from "../../../server/assistant/agui";

export type ErrorKind = ErrorCode | "network";
export class AssistantError extends Error {
  constructor(readonly kind: ErrorKind) {
    super(kind);
  }
}
export type WireMessage = { role: "user" | "assistant"; content: string };

/** Yields each JSON event of an SSE body, however the bytes are split. Skips anything that is not an event. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<AguiEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const parse = (frame: string): AguiEvent | null => {
    const data = frame
      .split(/\r?\n/)
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).replace(/^ /, ""))
      .join("\n");
    if (!data) return null;
    try {
      const event = JSON.parse(data);
      return event && typeof event.type === "string" ? (event as AguiEvent) : null;
    } catch {
      return null;
    }
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        const event = parse(frame);
        if (event) yield event;
      }
      if (done) break;
    }
    const last = parse(buffer);
    if (last) yield last;
  } finally {
    reader.releaseLock();
  }
}

/** POSTs the conversation and yields the AG-UI events. Throws AssistantError for every failure but an abort. */
export async function* runAssistant(
  messages: WireMessage[],
  signal: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): AsyncGenerator<AguiEvent> {
  let response: Response;
  try {
    response = await fetchImpl("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      credentials: "omit",
      body: JSON.stringify({ messages }),
      signal,
    });
  } catch (e) {
    if (signal.aborted || (e as Error).name === "AbortError") throw e;
    throw new AssistantError("network");
  }
  if (!response.ok || !response.body) {
    let kind: ErrorKind = response.status >= 500 ? "unavailable" : "bad_request";
    try {
      for await (const event of readEvents(
        response.body ?? new Response(await response.text()).body ?? new ReadableStream(),
      ))
        if (event.type === "RUN_ERROR") kind = event.code;
    } catch {
      // keep the status-based kind
    }
    throw new AssistantError(kind);
  }
  try {
    yield* readEvents(response.body);
  } catch (e) {
    if (signal.aborted || (e as Error).name === "AbortError") throw e;
    throw new AssistantError("network");
  }
}

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;
const KEY = "assistant-health";

/** True when GET /api/assistant/health says `{enabled:true}`. Asked once per browser session; any failure
 * (static host, offline, 5xx) means "off", which hides every Ask entry point. */
export async function assistantEnabled(
  fetchImpl: typeof fetch = fetch,
  storage?: Storage,
): Promise<boolean> {
  const store = storage ?? safeSessionStorage();
  try {
    const cached = store?.getItem(KEY);
    if (cached === "1" || cached === "0") return cached === "1";
  } catch {
    // Storage blocked: ask again each time.
  }
  let enabled = false;
  try {
    const res = await fetchImpl("/api/assistant/health", { credentials: "omit" });
    enabled = res.ok && ((await res.json()) as { enabled?: unknown }).enabled === true;
  } catch {
    enabled = false;
  }
  try {
    store?.setItem(KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
  return enabled;
}

function safeSessionStorage(): Storage | undefined {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
}
