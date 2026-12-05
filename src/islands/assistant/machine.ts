// The conversation state machine (docs/REBUILD_PLAN.md section 9.6), as a pure reducer so it is tested
// without a browser. ready -> sending -> (answered | refused | error) -> ready. The conversation lives
// in memory only; nothing is stored.
import type { AguiEvent } from "../../../server/assistant/agui";
import type { ErrorKind, WireMessage } from "./protocol";

export type Card = { type: string; id: string };
type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources: string[];
  cards: Card[];
  refused: boolean;
};
export type ChatState = {
  messages: ChatMessage[];
  phase: "ready" | "sending";
  error: ErrorKind | null;
  /** Tool calls being assembled from TOOL_CALL_* events. */
  tools: Record<string, { name: string; args: string }>;
};
export type Action =
  | { type: "ask"; question: string; id: string }
  | { type: "retry" }
  | { type: "event"; event: AguiEvent }
  | { type: "fail"; kind: ErrorKind }
  | { type: "stop" }
  | { type: "clear" };

const MAX_TURNS = 6;
export const initialState: ChatState = { messages: [], phase: "ready", error: null, tools: {} };

/** The conversation without an unfinished answer, which only exists while sending. */
const settled = (state: ChatState): ChatMessage[] =>
  state.phase === "sending" && state.messages.at(-1)?.role === "assistant"
    ? state.messages.slice(0, -1)
    : state.messages;

const patchLast = (state: ChatState, patch: (m: ChatMessage) => ChatMessage): ChatState => {
  const last = state.messages.at(-1);
  if (last?.role !== "assistant") return state;
  return { ...state, messages: [...state.messages.slice(0, -1), patch(last)] };
};

export function reduce(state: ChatState, action: Action): ChatState {
  switch (action.type) {
    case "ask": {
      const text = action.question.trim();
      if (!text || state.phase === "sending") return state;
      const message: ChatMessage = {
        id: action.id,
        role: "user",
        text,
        sources: [],
        cards: [],
        refused: false,
      };
      return { messages: [...state.messages, message], phase: "sending", error: null, tools: {} };
    }
    case "retry":
      if (state.phase === "sending" || state.messages.at(-1)?.role !== "user") return state;
      return { ...state, phase: "sending", error: null, tools: {} };
    case "stop":
      return state.phase === "sending"
        ? { ...state, messages: settled(state), phase: "ready", error: null, tools: {} }
        : state;
    case "fail":
      // A late failure after the run already ended (for example the stream closing) changes nothing.
      if (state.phase !== "sending") return state;
      return { ...state, messages: settled(state), phase: "ready", error: action.kind, tools: {} };
    case "clear":
      return initialState;
    case "event":
      return state.phase === "sending" ? onEvent(state, action.event) : state;
  }
}

function onEvent(state: ChatState, event: AguiEvent): ChatState {
  switch (event.type) {
    case "TEXT_MESSAGE_START":
      return {
        ...state,
        messages: [
          ...state.messages,
          {
            id: event.messageId,
            role: "assistant",
            text: "",
            sources: [],
            cards: [],
            refused: false,
          },
        ],
      };
    case "TEXT_MESSAGE_CONTENT":
      return patchLast(state, (m) => ({ ...m, text: m.text + event.delta }));
    case "TOOL_CALL_START":
      return {
        ...state,
        tools: { ...state.tools, [event.toolCallId]: { name: event.toolCallName, args: "" } },
      };
    case "TOOL_CALL_ARGS": {
      const tool = state.tools[event.toolCallId];
      return tool
        ? {
            ...state,
            tools: {
              ...state.tools,
              [event.toolCallId]: { ...tool, args: tool.args + event.delta },
            },
          }
        : state;
    }
    case "TOOL_CALL_END": {
      const tool = state.tools[event.toolCallId];
      if (!tool) return state;
      let args: unknown;
      try {
        args = JSON.parse(tool.args);
      } catch {
        return state;
      }
      return patchLast(state, (m) => {
        if (tool.name === "show_sources" && Array.isArray((args as { ids?: unknown }).ids))
          return { ...m, sources: (args as { ids: unknown[] }).ids.filter(isString) };
        const card = args as Partial<Card>;
        if (tool.name === "show_card" && isString(card.type) && isString(card.id))
          return { ...m, cards: [...m.cards, { type: card.type, id: card.id }] };
        return m;
      });
    }
    case "RUN_FINISHED": {
      const refused = (event.result as { refused?: unknown } | undefined)?.refused === true;
      return { ...patchLast(state, (m) => ({ ...m, refused })), phase: "ready", tools: {} };
    }
    case "RUN_ERROR":
      return { ...state, messages: settled(state), phase: "ready", error: event.code, tools: {} };
    default:
      return state;
  }
}

const isString = (v: unknown): v is string => typeof v === "string";

/** What goes to the server: the last turns, starting with a visitor message. */
export function requestMessages(state: ChatState): WireMessage[] {
  const turns = settled(state)
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.text }));
  while (turns[0]?.role === "assistant") turns.shift();
  return turns;
}
