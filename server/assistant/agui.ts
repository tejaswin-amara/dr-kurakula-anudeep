// AG-UI events (https://docs.ag-ui.com) as Server-Sent Events. Only the event types this endpoint
// emits are modelled; the wire format is `data: <json>\n\n`, one event per frame.
export type AguiEvent =
  | { type: "RUN_STARTED"; threadId: string; runId: string }
  | { type: "TEXT_MESSAGE_START"; messageId: string; role: "assistant" }
  | { type: "TEXT_MESSAGE_CONTENT"; messageId: string; delta: string }
  | { type: "TEXT_MESSAGE_END"; messageId: string }
  | { type: "TOOL_CALL_START"; toolCallId: string; toolCallName: string; parentMessageId?: string }
  | { type: "TOOL_CALL_ARGS"; toolCallId: string; delta: string }
  | { type: "TOOL_CALL_END"; toolCallId: string }
  | { type: "RUN_FINISHED"; threadId: string; runId: string; result?: unknown }
  | { type: "RUN_ERROR"; message: string; code: ErrorCode };

export type ErrorCode = "rate_limited" | "timeout" | "unavailable" | "bad_request" | "upstream";

export const encodeEvent = (event: AguiEvent) => `data: ${JSON.stringify(event)}\n\n`;

export const sseHeaders = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-store, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};

/** Splits text into small deltas on word boundaries, so the client can append as they arrive. */
export function chunkText(text: string, size = 48): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const word of text.split(/(?<=\s)/)) {
    if (current && current.length + word.length > size) {
      chunks.push(current);
      current = "";
    }
    current += word;
  }
  if (current) chunks.push(current);
  return chunks;
}

/** The events of one finished answer, in the order the client receives them. */
export function answerEvents(opts: {
  threadId: string;
  runId: string;
  messageId: string;
  answer: string;
  citations: string[];
  cards: { type: string; id: string }[];
  refused: boolean;
}): AguiEvent[] {
  const { threadId, runId, messageId } = opts;
  const events: AguiEvent[] = [
    { type: "RUN_STARTED", threadId, runId },
    { type: "TEXT_MESSAGE_START", messageId, role: "assistant" },
    ...chunkText(opts.answer).map(
      (delta): AguiEvent => ({ type: "TEXT_MESSAGE_CONTENT", messageId, delta }),
    ),
    { type: "TEXT_MESSAGE_END", messageId },
  ];
  // Frontend-rendered tools: the browser draws these from its own copy of the facts.
  const tools: [string, unknown][] = [
    ...(opts.citations.length
      ? [["show_sources", { ids: opts.citations }] as [string, unknown]]
      : []),
    ...opts.cards.map((c): [string, unknown] => ["show_card", c]),
  ];
  tools.forEach(([name, args], i) => {
    const toolCallId = `${runId}-tool-${i}`;
    events.push(
      { type: "TOOL_CALL_START", toolCallId, toolCallName: name, parentMessageId: messageId },
      { type: "TOOL_CALL_ARGS", toolCallId, delta: JSON.stringify(args) },
      { type: "TOOL_CALL_END", toolCallId },
    );
  });
  events.push({ type: "RUN_FINISHED", threadId, runId, result: { refused: opts.refused } });
  return events;
}
