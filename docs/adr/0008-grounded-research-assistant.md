# ADR 0008: Grounded research assistant (CopilotKit, AG-UI, Gemini)

- **Status:** Accepted (owner decision); implemented with plain AG-UI over `fetch` (the plan's fallback), tested with mocks only
- **Date:** 2026-12-05
- **Amends:** AGENTS.md rule 1 and ADR 0006 (React on the site)

## Context

The owner wants visitors to be able to ask questions about the research. A chatbot can state things that are not in the thesis, which conflicts with AGENTS.md rule 3 (verified facts only), and it needs a server, a model key and rate limits.

## Decision

- Front end: a client-only React island, mounted on intent (Ask button or `/ask`), using CopilotKit headless hooks over the AG-UI protocol. Fallback if the spike fails: `@ag-ui/client` with the same UI.
- Server: a Vercel Function (`api/assistant.ts`, see ADR 0009) calling Google Gemini with `APP_GEMINI_API_KEY` (server-side only; `GEMINI_API_KEY` is a reserved sandbox name).
- Grounding: the whole verified corpus (`facts.json`, generated from `src/data/*.json` at build time) in the system instruction. Structured output with fact-id citations and card ids; unknown ids are dropped; every number in an answer must appear in a cited fact, otherwise one stricter retry, then a safe fallback. Cards render verified data, never model text.
- Abuse and cost: per-IP rate limit (fails closed when unconfigured), input and output caps, no server-side tools, no logging of questions or answers.

## Consequences

- The site has a server-side dependency on Google's API for this one feature; every other page stays static. Removing `APP_GEMINI_API_KEY` turns the assistant off (the health check hides every entry point).
- A privacy section explains that questions go to Google Gemini through the site's function and are not stored by the site.

## Versions

Recorded at implementation (Context7 was unavailable, so APIs were read from the installed typings): `@google/genai` 3.7.0 (`ai.models.generateContent` with `responseJsonSchema`, `abortSignal`, `thinkingConfig`), `@upstash/ratelimit` 2.2.4, `@upstash/redis` 1.41.1.

Spike outcome: the front end uses plain AG-UI over `fetch` and Server-Sent Events, with its own small reader (`src/islands/assistant/protocol.ts`) and state machine, instead of CopilotKit or `@ag-ui/client`. The wire format is the AG-UI event protocol (`RUN_STARTED`, `TEXT_MESSAGE_*`, `TOOL_CALL_*`, `RUN_FINISHED`, `RUN_ERROR`), so either library can replace the reader later. The assistant chunk is about 75 KB gzip (React and its DOM runtime included), under the 150 KB budget.
