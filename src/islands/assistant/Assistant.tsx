// The Ask panel: starter questions, the conversation log, answer cards, the question form and every
// state in docs/REBUILD_PLAN.md section 9.6. Rendered inside the sheet (<dialog>) and on /ask.
// No inline styles; all rules live in src/styles/assistant.css.
import { useEffect, useId, useReducer, useRef, useState } from "react";
import { type ClientFact, cardLabel, loadFacts, sourceLabel } from "./facts";
import { type Card, initialState, reduce, requestMessages } from "./machine";
import { AssistantError, type ErrorKind, runAssistant } from "./protocol";

const STARTERS = [
  "What did the Ph.D. thesis find?",
  "Which papers won best paper awards?",
  "What is the granted patent about?",
  "What does the research group at KL University work on?",
];
const MAX_QUESTION = 500;

const ERRORS: Record<ErrorKind, string> = {
  rate_limited: "You have asked several questions in a short time. Try again in a minute.",
  timeout: "Unable to answer right now. Try again, or read the research pages.",
  upstream: "Unable to answer right now. Try again, or read the research pages.",
  unavailable: "Unable to answer right now. Try again, or read the research pages.",
  bad_request: "That question could not be sent. Shorten it and try again.",
  network: "You appear to be offline. Check your connection and try again.",
};

function useFacts() {
  const [facts, setFacts] = useState<Map<string, ClientFact>>(new Map());
  useEffect(() => {
    let live = true;
    loadFacts().then((f) => live && setFacts(f));
    return () => {
      live = false;
    };
  }, []);
  return facts;
}

function Cards({ cards, facts }: { cards: Card[]; facts: Map<string, ClientFact> }) {
  const shown = cards.flatMap((c) => {
    const fact = facts.get(c.id);
    return fact ? [{ ...c, fact }] : [];
  });
  if (shown.length === 0) return null;
  return (
    <ul className="ask-cards">
      {shown.map(({ id, type, fact }) => (
        <li key={id}>
          <a className="ask-card" href={fact.url}>
            <span className="ask-card-kind">{cardLabel(type)}</span>
            <span className="ask-card-text">{fact.text}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Sources({ ids, facts }: { ids: string[]; facts: Map<string, ClientFact> }) {
  const seen = new Set<string>();
  const links = ids.flatMap((id) => {
    const fact = facts.get(id);
    if (!fact || seen.has(fact.url)) return [];
    seen.add(fact.url);
    return [{ url: fact.url, label: sourceLabel(fact) }];
  });
  if (links.length === 0) return null;
  return (
    <p className="ask-sources">
      From:{" "}
      {links.map((l, i) => (
        <span key={l.url}>
          {i > 0 && ", "}
          <a href={l.url}>{l.label}</a>
        </span>
      ))}
    </p>
  );
}

export default function Assistant({
  headingId,
  autoFocus = false,
}: {
  headingId?: string;
  autoFocus?: boolean;
}) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const facts = useFacts();
  const [draft, setDraft] = useState("");
  const inputId = useId();
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const counter = useRef(0);
  // Always holds the latest request so the effect below can read it without re-running.
  const pending = useRef(state);
  pending.current = state;

  useEffect(() => {
    if (state.phase !== "sending") return;
    const controller = new AbortController();
    (async () => {
      try {
        for await (const event of runAssistant(requestMessages(pending.current), controller.signal))
          dispatch({ type: "event", event });
        // The stream ended without RUN_FINISHED: treat as a failed answer.
        if (!controller.signal.aborted) dispatch({ type: "fail", kind: "upstream" });
      } catch (e) {
        if (controller.signal.aborted) return;
        dispatch({ type: "fail", kind: e instanceof AssistantError ? e.kind : "network" });
      }
    })();
    return () => controller.abort();
  }, [state.phase]);

  // The sheet moves focus to the question field when it opens (the visitor just asked for it).
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Keep the newest message in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever the log changes.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [state.messages, state.phase, state.error]);

  const send = (question: string) => {
    const text = question.trim().slice(0, MAX_QUESTION);
    if (!text || state.phase === "sending") return;
    counter.current += 1;
    dispatch({ type: "ask", question: text, id: `q${counter.current}` });
    setDraft("");
  };
  const sending = state.phase === "sending";
  const last = state.messages.at(-1);
  const waiting = sending && last?.role === "user";

  return (
    <div className="ask-panel">
      <div
        className="ask-log"
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-labelledby={headingId}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be keyboard reachable.
        tabIndex={0}
      >
        {state.messages.length === 0 && (
          <div className="ask-empty">
            <p>
              Ask about Dr. Anudeep&rsquo;s research, publications, patents or teaching. Answers
              come only from this site.
            </p>
            <ul className="ask-starters">
              {STARTERS.map((q) => (
                <li key={q}>
                  <button type="button" className="ask-starter" onClick={() => send(q)}>
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {state.messages.map((m) =>
          m.role === "user" ? (
            <p key={m.id} className="ask-user">
              <span className="ask-who">You asked</span> {m.text}
            </p>
          ) : (
            <div key={m.id} className="ask-answer" data-refused={m.refused || undefined}>
              <span className="ask-who">Answer</span>
              {m.text
                .split(/\n{2,}/)
                .filter(Boolean)
                .map((para) => (
                  <p key={para}>{para}</p>
                ))}
              {m.refused && (
                <p>
                  <a href="/contact">Email Dr. Anudeep</a>
                </p>
              )}
              <Sources ids={m.sources} facts={facts} />
              <Cards cards={m.cards} facts={facts} />
            </div>
          ),
        )}
        {state.error && (
          <div className="ask-error" role="alert">
            <p>{ERRORS[state.error]}</p>
            {state.error !== "rate_limited" && last?.role === "user" && (
              <button type="button" className="ask-btn" onClick={() => dispatch({ type: "retry" })}>
                Try again
              </button>
            )}
          </div>
        )}
      </div>

      <p className="ask-status" role="status">
        {waiting ? "Thinking…" : ""}
      </p>

      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label htmlFor={inputId} className="ask-label">
          Your question
        </label>
        <textarea
          id={inputId}
          ref={inputRef}
          className="ask-input"
          rows={3}
          maxLength={MAX_QUESTION}
          value={draft}
          autoComplete="off"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(draft);
            }
          }}
        />
        <div className="ask-actions">
          {sending ? (
            <button type="button" className="ask-btn" onClick={() => dispatch({ type: "stop" })}>
              Stop
            </button>
          ) : (
            <button type="submit" className="ask-btn ask-btn-primary" disabled={!draft.trim()}>
              Send
            </button>
          )}
          {state.messages.length > 0 && (
            <button
              type="button"
              className="ask-btn"
              onClick={() => {
                dispatch({ type: "clear" });
                inputRef.current?.focus();
              }}
            >
              Clear conversation
            </button>
          )}
        </div>
      </form>

      <p className="ask-note">
        Answers are generated by Google Gemini from this site&rsquo;s data and can be incomplete. Do
        not enter personal information.{" "}
        <a href="/accessibility#privacy">How questions are handled</a>.
      </p>
    </div>
  );
}
