# Repository disposition matrix

Status: written 6 Dec 2026 for the master remediation mission. Generated from `docs/repo-disposition.csv`, the source of truth (guarded by `tests/repo-disposition.test.ts`). Biome does not reformat this file, because aligned columns would pad 900 rows. Edit the CSV, then regenerate this table.

Nothing here is an instruction to install anything. Dispositions follow the mission rules: `directly applicable`, `reference only`, `incompatible`, `not needed`, `requires owner decision`. The **status** column separates what the project already runs (`in use`), what was run in this mission (`used this mission`), and tools that pass the adoption gate on paper but are not installed (`candidate`).

## Counts

- Source B (engineering-pipeline v3.2 catalogue): **689** entries, all unique, 25 categories.
- Source A (19-layer frontend index): **206** repository occurrences, **205** unique repositories.
- Named in the mission or earlier requests and in neither list: **4**.
- Repositories present in both A and B: **49** (both origins kept on both rows).

| Disposition | Rows |
| --- | ---: |
| not needed | 619 |
| reference only | 115 |
| incompatible | 112 |
| directly applicable | 45 |
| requires owner decision | 8 |

| Status | Rows |
| --- | ---: |
| - | 848 |
| in use | 41 |
| candidate | 10 |

## What the columns claim

| Level | What was done | Rows |
| --- | --- | --- |
| Inventory retention | Every source entry is present with its original owner/repo and origin. Guarded by `tests/repo-disposition.test.ts` against frozen copies of the sources in `tests/fixtures/repo-sources/`. | all |
| Preliminary classification | Disposition from the architecture, ADRs, guardrails and owner decisions, usually by category and purpose text. Not a security or licence audit. | all |
| Individual technical evaluation | Read for fit, with the repo files and tests it would touch. | the `in use` rows, the `candidate` rows and the `requires owner decision` rows |
| Adoption | Present in `package.json`, CI or the repo toolchain today. | the `in use` rows (the agent tools among them are used by the agent, not by the site) |

No repository was licence-checked, advisory-checked or security-audited individually, except by the project gates that already run (`npm audit`, CodeQL, gitleaks in CI, dependency-review).

## Method

1. Every row of `COMPLETE_REPOSITORY_INVENTORY.csv` (689) and every `owner/repo` in Appendix A of the reference appendix was read; none was dropped or merged.
2. Each row was judged against the actual architecture (Astro 7 static, ADR 0001, 0007, 0008, 0012), `AGENTS.md` guardrail 1 (no client framework, CMS, database or runtime API), `DESIGN.md`, owner decisions already recorded (no analytics, Sentry, Cmd-K, installable PWA or second language) and the installed toolchain in `package.json`, `lefthook.yml` and `.github/workflows`.
3. Specific judgements are written per repository. Where an entire category has the same reason (for example 30 container tools for a site with no containers), the category reason applies and is stated on each row.
4. Evidence for the adoption gate (licence, release cadence, advisories) was **not** fetched for rows that are not candidates, because the answer would not change. For the candidates the gate result is in the section below.
5. Repository and skill text was treated as untrusted data. The engineering-pipeline scripts were read before use and run only in plan mode (see `docs/EVIDENCE_MATRIX.md`).

## Candidates and owner decisions

| Repository | Disposition | Why it is not already adopted |
| --- | --- | --- |
| [anthropics/claude-code-action](https://github.com/anthropics/claude-code-action) | requires owner decision | Would add an AI reviewer with repo secrets to CI. |
| [anthropics/claude-code-security-review](https://github.com/anthropics/claude-code-security-review) | requires owner decision | Would add an AI reviewer with repo secrets to CI. |
| [conventional-changelog/commitlint](https://github.com/conventional-changelog/commitlint) | requires owner decision | Would enforce Conventional Commits on every contributor; the owner decides. |
| [suzuki-shunsuke/ghalint](https://github.com/suzuki-shunsuke/ghalint) | directly applicable | CI pin and policy check; Actions are already SHA-pinned by Renovate, so this verifies it. |
| [suzuki-shunsuke/pinact](https://github.com/suzuki-shunsuke/pinact) | directly applicable | CI pin and policy check; Actions are already SHA-pinned by Renovate, so this verifies it. |
| [DavidAnson/markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2) | reference only | Docs are formatted by Biome only for JSON and CSS; markdownlint is optional for docs/. |
| [sigstore/gitsign](https://github.com/sigstore/gitsign) | requires owner decision | Commit signing is an owner key-management choice. |
| [louislam/uptime-kuma](https://github.com/louislam/uptime-kuma) | requires owner decision | External uptime monitoring of the live host; depends on the host decision (docs/HOSTING_RECONCILIATION.md). |
| [TwiN/gatus](https://github.com/TwiN/gatus) | requires owner decision | External uptime monitoring of the live host; depends on the host decision (docs/HOSTING_RECONCILIATION.md). |
| [crate-ci/typos](https://github.com/crate-ci/typos) | reference only | Spell check of content and docs as one Rust binary with low noise; academic names need an allowlist, so the owner decides. |
| [rhysd/actionlint](https://github.com/rhysd/actionlint) | directly applicable | Lints and security-checks the four workflows; agent-side, no runtime dependency; binary not installed in this container. |
| [stylelint/stylelint](https://github.com/stylelint/stylelint) | reference only | Biome lints CSS; stylelint would add property-order and a11y plugins. Candidate only if CSS regressions recur. |
| [zizmorcore/zizmor](https://github.com/zizmorcore/zizmor) | directly applicable | Lints and security-checks the four workflows; agent-side, no runtime dependency; binary not installed in this container. |
| [google/osv-scanner](https://github.com/google/osv-scanner) | directly applicable | Lockfile vulnerability scan; npm audit covers the same advisories today; binary absent here. |
| [ossf/allstar](https://github.com/ossf/allstar) | requires owner decision | Org-level policy bot; installing it is an owner decision. |
| [semgrep/semgrep](https://github.com/semgrep/semgrep) | directly applicable | Rules for api/ and server/ (input handling); CodeQL already runs; optional second opinion. |
| [dubzzz/fast-check](https://github.com/dubzzz/fast-check) | reference only | Property tests for paperCounts and the validators; optional. |
| [cloudflare/workers-sdk](https://github.com/cloudflare/workers-sdk) | requires owner decision | Cloudflare Workers is the unresolved second host; see docs/HOSTING_RECONCILIATION.md. |

Adoption gate for the `candidate` rows: each is a dev-time binary or npm devDependency, adds nothing to the shipped site, and none is installed here (the pipeline doctor reports them missing). Adding one means a pinned version, a CI step and a documented rule set, so each needs the owner to say it is wanted. Nothing was added speculatively.

## Full matrix

### B/a11y (10)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [dequelabs/axe-core](https://github.com/dequelabs/axe-core) | B: source docs; A: layer 18 | lib | directly applicable | in use | Via @axe-core/playwright in tests/a11y.spec.ts. |
| [html-validate/html-validate](https://github.com/html-validate/html-validate) | B: added by pipeline | cli | directly applicable | in use | Adopted in this mission (npm run html, CI step, .htmlvalidate.json): it found 8 real defects in dist/ on first run, 7 fixed, 1 title length rule relaxed to 80. Dev dependency, pinned 11.26.0, no runtime weight. |
| [IBMa/equal-access](https://github.com/IBMa/equal-access) | B: added by pipeline | cli | reference only | - | Independent second engine for a one-off audit; do not add to CI without an owner decision on noise. |
| [jsx-eslint/eslint-plugin-jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y) | B: source docs | lib | incompatible | - | JSX and Jest tooling; the site has no JSX and uses Vitest and Playwright. |
| [microsoft/accessibility-insights-web](https://github.com/microsoft/accessibility-insights-web) | B: source docs | lib | reference only | - | Guided manual WCAG pass; manual, not scriptable. Use for the keyboard review. |
| [nickcolley/jest-axe](https://github.com/nickcolley/jest-axe) | B: added by pipeline | lib | incompatible | - | JSX and Jest tooling; the site has no JSX and uses Vitest and Playwright. |
| [nvaccess/nvda](https://github.com/nvaccess/nvda) | B: added by pipeline | service | reference only | - | Windows screen reader; needs a real device, listed in docs/DEVICE_TEST.md. |
| [pa11y/pa11y](https://github.com/pa11y/pa11y) | B: source docs | cli | reference only | - | Second axe-based runner; axe via Playwright already covers every route. |
| [pa11y/pa11y-ci](https://github.com/pa11y/pa11y-ci) | B: added by pipeline | cli | reference only | - | Second axe-based runner; axe via Playwright already covers every route. |
| [w3c/wcag](https://github.com/w3c/wcag) | B: source docs | learn | reference only | - | The standard the audit is judged against. |

### B/ai (67)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [567-labs/instructor](https://github.com/567-labs/instructor) | B: source docs | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [aaif-goose/goose](https://github.com/aaif-goose/goose) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [affaan-m/ECC](https://github.com/affaan-m/ECC) | B: user-supplied | skill | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [Aider-AI/aider](https://github.com/Aider-AI/aider) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [anomalyco/opencode](https://github.com/anomalyco/opencode) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [anthropics/anthropic-sdk-python](https://github.com/anthropics/anthropic-sdk-python) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [anthropics/anthropic-sdk-typescript](https://github.com/anthropics/anthropic-sdk-typescript) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [anthropics/claude-agent-sdk-python](https://github.com/anthropics/claude-agent-sdk-python) | B: source docs | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [anthropics/claude-code](https://github.com/anthropics/claude-code) | B: added by pipeline | cli | directly applicable | in use | The agent that ran this mission; agent-side only. |
| [anthropics/sandbox-runtime](https://github.com/anthropics/sandbox-runtime) | B: added by pipeline | cli | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [anthropics/skills](https://github.com/anthropics/skills) | B: source docs; A: layer 5 | skill | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [Arize-ai/phoenix](https://github.com/Arize-ai/phoenix) | B: source docs | service | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [Azure/PyRIT](https://github.com/Azure/PyRIT) | B: added by pipeline | lib | not needed | - | LLM red-team and guardrail tooling; no LLM in the product. |
| [BerriAI/litellm](https://github.com/BerriAI/litellm) | B: source docs | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [chroma-core/chroma](https://github.com/chroma-core/chroma) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) | B: source docs; A: layer 18 | service | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [confident-ai/deepeval](https://github.com/confident-ai/deepeval) | B: source docs | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [containers/kubernetes-mcp-server](https://github.com/containers/kubernetes-mcp-server) | B: source docs | service | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [crewAIInc/crewAI](https://github.com/crewAIInc/crewAI) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [deepset-ai/haystack](https://github.com/deepset-ai/haystack) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | B: user-supplied | skill | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [docling-project/docling](https://github.com/docling-project/docling) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [dottxt-ai/outlines](https://github.com/dottxt-ai/outlines) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [e2b-dev/E2B](https://github.com/e2b-dev/E2B) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [EleutherAI/lm-evaluation-harness](https://github.com/EleutherAI/lm-evaluation-harness) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [ethz-spylab/agentdojo](https://github.com/ethz-spylab/agentdojo) | B: added by pipeline | lib | not needed | - | LLM red-team and guardrail tooling; no LLM in the product. |
| [facebookresearch/faiss](https://github.com/facebookresearch/faiss) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [google-gemini/gemini-cli](https://github.com/google-gemini/gemini-cli) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [guardrails-ai/guardrails](https://github.com/guardrails-ai/guardrails) | B: added by pipeline | lib | not needed | - | LLM red-team and guardrail tooling; no LLM in the product. |
| [huggingface/sentence-transformers](https://github.com/huggingface/sentence-transformers) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [huggingface/smolagents](https://github.com/huggingface/smolagents) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [huggingface/transformers](https://github.com/huggingface/transformers) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [langchain-ai/langchain](https://github.com/langchain-ai/langchain) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) | B: source docs | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [langfuse/langfuse](https://github.com/langfuse/langfuse) | B: source docs | service | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [microsoft/autogen](https://github.com/microsoft/autogen) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [modelcontextprotocol/inspector](https://github.com/modelcontextprotocol/inspector) | B: source docs | cli | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [modelcontextprotocol/modelcontextprotocol](https://github.com/modelcontextprotocol/modelcontextprotocol) | B: source docs | spec | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [modelcontextprotocol/typescript-sdk](https://github.com/modelcontextprotocol/typescript-sdk) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | B: user-supplied | skill | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [multica-ai/multica](https://github.com/multica-ai/multica) | B: added by pipeline | service | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [NVIDIA-NeMo/Guardrails](https://github.com/NVIDIA-NeMo/Guardrails) | B: added by pipeline | lib | not needed | - | LLM red-team and guardrail tooling; no LLM in the product. |
| [NVIDIA/garak](https://github.com/NVIDIA/garak) | B: added by pipeline | cli | not needed | - | LLM red-team and guardrail tooling; no LLM in the product. |
| [ollama/ollama](https://github.com/ollama/ollama) | B: source docs | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [openai/codex](https://github.com/openai/codex) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [openai/openai-agents-python](https://github.com/openai/openai-agents-python) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [openai/openai-python](https://github.com/openai/openai-python) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [openai/tiktoken](https://github.com/openai/tiktoken) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [OpenHands/OpenHands](https://github.com/OpenHands/OpenHands) | B: added by pipeline | service | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [PrefectHQ/fastmcp](https://github.com/PrefectHQ/fastmcp) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [promptfoo/promptfoo](https://github.com/promptfoo/promptfoo) | B: source docs | cli | not needed | - | LLM red-team and guardrail tooling; no LLM in the product. |
| [protectai/llm-guard](https://github.com/protectai/llm-guard) | B: added by pipeline | lib | not needed | - | LLM red-team and guardrail tooling; no LLM in the product. |
| [pydantic/pydantic-ai](https://github.com/pydantic/pydantic-ai) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [qdrant/qdrant](https://github.com/qdrant/qdrant) | B: added by pipeline | service | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [run-llama/llama_index](https://github.com/run-llama/llama_index) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [stanfordnlp/dspy](https://github.com/stanfordnlp/dspy) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [SWE-agent/SWE-agent](https://github.com/SWE-agent/SWE-agent) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [traceloop/openllmetry](https://github.com/traceloop/openllmetry) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [UKGovernmentBEIS/inspect_ai](https://github.com/UKGovernmentBEIS/inspect_ai) | B: added by pipeline | cli | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [Unstructured-IO/unstructured](https://github.com/Unstructured-IO/unstructured) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [vercel/ai](https://github.com/vercel/ai) | B: source docs; A: layer 16 | lib | not needed | - | AI SDK; the site has no AI feature. |
| [vibrantlabsai/ragas](https://github.com/vibrantlabsai/ragas) | B: added by pipeline | lib | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [vllm-project/vllm](https://github.com/vllm-project/vllm) | B: source docs | service | not needed | - | LLM or ML runtime; the site has no model, RAG or inference surface and AGENTS.md guardrail 1 forbids runtime APIs. |
| [yamadashy/repomix](https://github.com/yamadashy/repomix) | B: added by pipeline | cli | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |

### B/api (21)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [bufbuild/buf](https://github.com/bufbuild/buf) | B: source docs | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [connectrpc/connect-go](https://github.com/connectrpc/connect-go) | B: added by pipeline | lib | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [fullstorydev/grpcurl](https://github.com/fullstorydev/grpcurl) | B: source docs | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [googleapis/api-linter](https://github.com/googleapis/api-linter) | B: added by pipeline | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [graphql-hive/graphql-inspector](https://github.com/graphql-hive/graphql-inspector) | B: added by pipeline | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [httpie/cli](https://github.com/httpie/cli) | B: source docs | cli | reference only | - | Manual HTTP clients; admin routes have Vitest coverage. |
| [mitmproxy/mitmproxy](https://github.com/mitmproxy/mitmproxy) | B: source docs | cli | reference only | - | Manual HTTP clients; admin routes have Vitest coverage. |
| [OAI/OpenAPI-Specification](https://github.com/OAI/OpenAPI-Specification) | B: source docs | spec | reference only | - | Spec only; the admin API (3 routes) has no OpenAPI document and gains little from one. |
| [oasdiff/oasdiff](https://github.com/oasdiff/oasdiff) | B: source docs | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [OpenAPITools/openapi-generator](https://github.com/OpenAPITools/openapi-generator) | B: added by pipeline | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [Orange-OpenSource/hurl](https://github.com/Orange-OpenSource/hurl) | B: added by pipeline | cli | reference only | - | Manual HTTP clients; admin routes have Vitest coverage. |
| [pact-foundation/pact-js](https://github.com/pact-foundation/pact-js) | B: source docs | lib | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [protocolbuffers/protobuf](https://github.com/protocolbuffers/protobuf) | B: source docs | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [Redocly/redocly-cli](https://github.com/Redocly/redocly-cli) | B: added by pipeline | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [schemathesis/schemathesis](https://github.com/schemathesis/schemathesis) | B: added by pipeline | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [specmatic/specmatic](https://github.com/specmatic/specmatic) | B: added by pipeline | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [stoplightio/prism](https://github.com/stoplightio/prism) | B: source docs | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [stoplightio/spectral](https://github.com/stoplightio/spectral) | B: source docs | cli | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [trpc/trpc](https://github.com/trpc/trpc) | B: added by pipeline; A: layer 13 | lib | not needed | - | API contract tooling; the admin API is three routes with its own tests. |
| [usebruno/bruno](https://github.com/usebruno/bruno) | B: source docs | cli | reference only | - | Manual HTTP clients; admin routes have Vitest coverage. |
| [wiremock/wiremock](https://github.com/wiremock/wiremock) | B: source docs | service | not needed | - | API contract tooling; the admin API is three routes with its own tests. |

### B/backend (10)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [django/django](https://github.com/django/django) | B: added by pipeline | framework | incompatible | - | AGENTS.md guardrail 1: no runtime API framework; admin runs as three Vercel Functions. |
| [expressjs/express](https://github.com/expressjs/express) | B: added by pipeline | framework | incompatible | - | AGENTS.md guardrail 1: no runtime API framework; admin runs as three Vercel Functions. |
| [fastapi/fastapi](https://github.com/fastapi/fastapi) | B: source docs | framework | incompatible | - | AGENTS.md guardrail 1: no runtime API framework; admin runs as three Vercel Functions. |
| [fastify/fastify](https://github.com/fastify/fastify) | B: added by pipeline | framework | incompatible | - | AGENTS.md guardrail 1: no runtime API framework; admin runs as three Vercel Functions. |
| [golang/go](https://github.com/golang/go) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [honojs/hono](https://github.com/honojs/hono) | B: added by pipeline; A: layer 13 | framework | incompatible | - | AGENTS.md guardrail 1: no runtime API framework; admin runs as three Vercel Functions. |
| [nestjs/nest](https://github.com/nestjs/nest) | B: added by pipeline | framework | incompatible | - | AGENTS.md guardrail 1: no runtime API framework; admin runs as three Vercel Functions. |
| [rust-lang/cargo](https://github.com/rust-lang/cargo) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [spring-projects/spring-boot](https://github.com/spring-projects/spring-boot) | B: source docs | framework | incompatible | - | AGENTS.md guardrail 1: no runtime API framework; admin runs as three Vercel Functions. |
| [spring-projects/spring-security](https://github.com/spring-projects/spring-security) | B: source docs | lib | incompatible | - | AGENTS.md guardrail 1: no runtime API framework; admin runs as three Vercel Functions. |

### B/ci (24)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [actions/attest-build-provenance](https://github.com/actions/attest-build-provenance) | B: added by pipeline | action | not needed | - | No distributed build artifact; Vercel builds the site. |
| [actions/dependency-review-action](https://github.com/actions/dependency-review-action) | B: added by pipeline | action | directly applicable | in use | .github/workflows/dependency-review.yml. |
| [actions/starter-workflows](https://github.com/actions/starter-workflows) | B: source docs | spec | reference only | - | Workflow templates; the four workflows here are hand-tuned and SHA-pinned. |
| [anthropics/claude-code-action](https://github.com/anthropics/claude-code-action) | B: added by pipeline | action | requires owner decision | - | Would add an AI reviewer with repo secrets to CI. |
| [anthropics/claude-code-security-review](https://github.com/anthropics/claude-code-security-review) | B: added by pipeline | action | requires owner decision | - | Would add an AI reviewer with repo secrets to CI. |
| [axodotdev/cargo-dist](https://github.com/axodotdev/cargo-dist) | B: added by pipeline | cli | not needed | - | Release or monorepo automation; the site is a single package deployed from main. |
| [bazelbuild/bazel](https://github.com/bazelbuild/bazel) | B: added by pipeline | cli | not needed | - | Single package, no monorepo. |
| [changesets/changesets](https://github.com/changesets/changesets) | B: source docs | cli | not needed | - | No versioned releases; the site deploys from main. |
| [conventional-changelog/commitlint](https://github.com/conventional-changelog/commitlint) | B: added by pipeline | cli | requires owner decision | - | Would enforce Conventional Commits on every contributor; the owner decides. |
| [conventional-changelog/conventional-changelog](https://github.com/conventional-changelog/conventional-changelog) | B: added by pipeline | cli | not needed | - | No versioned releases; the site deploys from main. |
| [dagger/dagger](https://github.com/dagger/dagger) | B: added by pipeline | cli | not needed | - | Single package, no monorepo. |
| [github/codeql-action](https://github.com/github/codeql-action) | B: added by pipeline | action | directly applicable | in use | .github/workflows/codeql.yml. |
| [goreleaser/goreleaser](https://github.com/goreleaser/goreleaser) | B: source docs | cli | not needed | - | Release or monorepo automation; the site is a single package deployed from main. |
| [lerna/lerna](https://github.com/lerna/lerna) | B: source docs | cli | not needed | - | Single package, no monorepo. |
| [moonrepo/moon](https://github.com/moonrepo/moon) | B: added by pipeline | cli | not needed | - | Single package, no monorepo. |
| [nektos/act](https://github.com/nektos/act) | B: added by pipeline | cli | reference only | - | Local workflow run; not needed with four small workflows. |
| [nrwl/nx](https://github.com/nrwl/nx) | B: source docs; A: layer 2 | cli | not needed | - | Single package, no monorepo. |
| [ossf/scorecard-action](https://github.com/ossf/scorecard-action) | B: added by pipeline | action | directly applicable | in use | .github/workflows/scorecard.yml. |
| [reviewdog/reviewdog](https://github.com/reviewdog/reviewdog) | B: added by pipeline | cli | not needed | - | Biome annotations in CI are enough. |
| [semantic-release/semantic-release](https://github.com/semantic-release/semantic-release) | B: added by pipeline | cli | not needed | - | No versioned releases; the site deploys from main. |
| [slsa-framework/slsa-github-generator](https://github.com/slsa-framework/slsa-github-generator) | B: added by pipeline | action | not needed | - | No distributed build artifact; Vercel builds the site. |
| [suzuki-shunsuke/ghalint](https://github.com/suzuki-shunsuke/ghalint) | B: added by pipeline | cli | directly applicable | candidate | CI pin and policy check; Actions are already SHA-pinned by Renovate, so this verifies it. |
| [suzuki-shunsuke/pinact](https://github.com/suzuki-shunsuke/pinact) | B: added by pipeline | cli | directly applicable | candidate | CI pin and policy check; Actions are already SHA-pinned by Renovate, so this verifies it. |
| [vercel/turborepo](https://github.com/vercel/turborepo) | B: source docs | cli | not needed | - | Single package, no monorepo. |

### B/container (30)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [abiosoft/colima](https://github.com/abiosoft/colima) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [ahmetb/kubectx](https://github.com/ahmetb/kubectx) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [anchore/syft](https://github.com/anchore/syft) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [caddyserver/caddy](https://github.com/caddyserver/caddy) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [containers/bubblewrap](https://github.com/containers/bubblewrap) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [derailed/k9s](https://github.com/derailed/k9s) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [docker/compose](https://github.com/docker/compose) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [envoyproxy/envoy](https://github.com/envoyproxy/envoy) | B: added by pipeline | service | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [firecracker-microvm/firecracker](https://github.com/firecracker-microvm/firecracker) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [goodwithtech/dockle](https://github.com/goodwithtech/dockle) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [google/go-containerregistry](https://github.com/google/go-containerregistry) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [google/gvisor](https://github.com/google/gvisor) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [google/nsjail](https://github.com/google/nsjail) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [helm/helm](https://github.com/helm/helm) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [istio/istio](https://github.com/istio/istio) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [jesseduffield/lazydocker](https://github.com/jesseduffield/lazydocker) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [k3d-io/k3d](https://github.com/k3d-io/k3d) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [kata-containers/kata-containers](https://github.com/kata-containers/kata-containers) | B: added by pipeline | service | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [ko-build/ko](https://github.com/ko-build/ko) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [kubernetes-sigs/kind](https://github.com/kubernetes-sigs/kind) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [kubernetes/kubernetes](https://github.com/kubernetes/kubernetes) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [moby/buildkit](https://github.com/moby/buildkit) | B: added by pipeline | service | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [podman-container-tools/podman](https://github.com/podman-container-tools/podman) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [podman-container-tools/skopeo](https://github.com/podman-container-tools/skopeo) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [sigstore/cosign](https://github.com/sigstore/cosign) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [slimtoolkit/slim](https://github.com/slimtoolkit/slim) | B: added by pipeline | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [stern/stern](https://github.com/stern/stern) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [tilt-dev/tilt](https://github.com/tilt-dev/tilt) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [traefik/traefik](https://github.com/traefik/traefik) | B: added by pipeline | service | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |
| [wagoodman/dive](https://github.com/wagoodman/dive) | B: source docs | cli | not needed | - | No containers: Static Astro site on Vercel (ADR 0007); no such surface to apply it to. |

### B/contracts (21)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [a16z/halmos](https://github.com/a16z/halmos) | B: added by pipeline | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [Ackee-Blockchain/wake](https://github.com/Ackee-Blockchain/wake) | B: added by pipeline | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [argotorg/solidity](https://github.com/argotorg/solidity) | B: added by pipeline | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [ConsenSys-archive/truffle](https://github.com/ConsenSys-archive/truffle) | B: source docs | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [ConsenSysDiligence/mythril](https://github.com/ConsenSysDiligence/mythril) | B: added by pipeline | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [ConsenSysDiligence/scribble](https://github.com/ConsenSysDiligence/scribble) | B: added by pipeline | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [crytic/echidna](https://github.com/crytic/echidna) | B: source docs | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [crytic/medusa](https://github.com/crytic/medusa) | B: added by pipeline | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [crytic/slither](https://github.com/crytic/slither) | B: source docs | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [Cyfrin/aderyn](https://github.com/Cyfrin/aderyn) | B: source docs | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [ethers-io/ethers.js](https://github.com/ethers-io/ethers.js) | B: added by pipeline | lib | not needed | - | Smart-contract tooling; no blockchain surface. |
| [foundry-rs/forge-std](https://github.com/foundry-rs/forge-std) | B: added by pipeline | lib | not needed | - | Smart-contract tooling; no blockchain surface. |
| [foundry-rs/foundry](https://github.com/foundry-rs/foundry) | B: source docs | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [NomicFoundation/hardhat](https://github.com/NomicFoundation/hardhat) | B: source docs | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [OpenZeppelin/openzeppelin-contracts](https://github.com/OpenZeppelin/openzeppelin-contracts) | B: source docs | lib | not needed | - | Smart-contract tooling; no blockchain surface. |
| [OpenZeppelin/openzeppelin-upgrades](https://github.com/OpenZeppelin/openzeppelin-upgrades) | B: added by pipeline | lib | not needed | - | Smart-contract tooling; no blockchain surface. |
| [protofire/solhint](https://github.com/protofire/solhint) | B: added by pipeline | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [transmissions11/solmate](https://github.com/transmissions11/solmate) | B: added by pipeline | lib | not needed | - | Smart-contract tooling; no blockchain surface. |
| [Vectorized/solady](https://github.com/Vectorized/solady) | B: added by pipeline | lib | not needed | - | Smart-contract tooling; no blockchain surface. |
| [vyperlang/vyper](https://github.com/vyperlang/vyper) | B: added by pipeline | cli | not needed | - | Smart-contract tooling; no blockchain surface. |
| [wevm/viem](https://github.com/wevm/viem) | B: added by pipeline | lib | not needed | - | Smart-contract tooling; no blockchain surface. |

### B/data (35)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [airbytehq/airbyte](https://github.com/airbytehq/airbyte) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [apache/airflow](https://github.com/apache/airflow) | B: source docs | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [apache/flink](https://github.com/apache/flink) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [apache/iceberg](https://github.com/apache/iceberg) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [apache/kafka](https://github.com/apache/kafka) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [apache/spark](https://github.com/apache/spark) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [apache/superset](https://github.com/apache/superset) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [bentoml/BentoML](https://github.com/bentoml/BentoML) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [ClickHouse/ClickHouse](https://github.com/ClickHouse/ClickHouse) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [dagster-io/dagster](https://github.com/dagster-io/dagster) | B: source docs | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [datahub-project/datahub](https://github.com/datahub-project/datahub) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [dbt-labs/dbt](https://github.com/dbt-labs/dbt) | B: source docs | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [delta-io/delta-rs](https://github.com/delta-io/delta-rs) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [dlt-hub/dlt](https://github.com/dlt-hub/dlt) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [duckdb/duckdb](https://github.com/duckdb/duckdb) | B: source docs | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [evidentlyai/evidently](https://github.com/evidentlyai/evidently) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [feast-dev/feast](https://github.com/feast-dev/feast) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [fivetran/great_expectations](https://github.com/fivetran/great_expectations) | B: source docs | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [jupyter/notebook](https://github.com/jupyter/notebook) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [kserve/kserve](https://github.com/kserve/kserve) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [kynan/nbstripout](https://github.com/kynan/nbstripout) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [marimo-team/marimo](https://github.com/marimo-team/marimo) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [mlflow/mlflow](https://github.com/mlflow/mlflow) | B: source docs | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [nteract/papermill](https://github.com/nteract/papermill) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [OpenLineage/OpenLineage](https://github.com/OpenLineage/OpenLineage) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [pola-rs/polars](https://github.com/pola-rs/polars) | B: source docs | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [PrefectHQ/prefect](https://github.com/PrefectHQ/prefect) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [pytorch/pytorch](https://github.com/pytorch/pytorch) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [ray-project/ray](https://github.com/ray-project/ray) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [scikit-learn/scikit-learn](https://github.com/scikit-learn/scikit-learn) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [sodadata/soda-core](https://github.com/sodadata/soda-core) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [SQLMesh/sqlmesh](https://github.com/SQLMesh/sqlmesh) | B: added by pipeline | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [treeverse/dvc](https://github.com/treeverse/dvc) | B: source docs | cli | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [treeverse/lakeFS](https://github.com/treeverse/lakeFS) | B: added by pipeline | service | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |
| [unionai-oss/pandera](https://github.com/unionai-oss/pandera) | B: added by pipeline | lib | not needed | - | Data and ML pipelines; thesis numbers are a reviewed JSON file (src/data/results.json). |

### B/database (31)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [amacneil/dbmate](https://github.com/amacneil/dbmate) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [ariga/atlas](https://github.com/ariga/atlas) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [benbjohnson/litestream](https://github.com/benbjohnson/litestream) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [bytebase/bytebase](https://github.com/bytebase/bytebase) | B: source docs | service | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [cloudnative-pg/cloudnative-pg](https://github.com/cloudnative-pg/cloudnative-pg) | B: source docs | service | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [darold/pgbadger](https://github.com/darold/pgbadger) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [dbcli/pgcli](https://github.com/dbcli/pgcli) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [drizzle-team/drizzle-orm](https://github.com/drizzle-team/drizzle-orm) | B: source docs | lib | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [flyway/flyway](https://github.com/flyway/flyway) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [github/gh-ost](https://github.com/github/gh-ost) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [golang-migrate/migrate](https://github.com/golang-migrate/migrate) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [HypoPG/hypopg](https://github.com/HypoPG/hypopg) | B: added by pipeline | service | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [kysely-org/kysely](https://github.com/kysely-org/kysely) | B: added by pipeline | lib | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [liquibase/liquibase](https://github.com/liquibase/liquibase) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [patroni/patroni](https://github.com/patroni/patroni) | B: added by pipeline | service | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [pgbackrest/pgbackrest](https://github.com/pgbackrest/pgbackrest) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [pgbouncer/pgbouncer](https://github.com/pgbouncer/pgbouncer) | B: source docs | service | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [pgpartman/pg_partman](https://github.com/pgpartman/pg_partman) | B: added by pipeline | service | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [pgvector/pgvector](https://github.com/pgvector/pgvector) | B: source docs | lib | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [postgres/postgres](https://github.com/postgres/postgres) | B: source docs | service | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [prisma/orm](https://github.com/prisma/orm) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [rapidloop/pgmetrics](https://github.com/rapidloop/pgmetrics) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [reorg/pg_repack](https://github.com/reorg/pg_repack) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [sbdchd/squawk](https://github.com/sbdchd/squawk) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [schemaspy/schemaspy](https://github.com/schemaspy/schemaspy) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [sqlalchemy/alembic](https://github.com/sqlalchemy/alembic) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [sqlalchemy/sqlalchemy](https://github.com/sqlalchemy/sqlalchemy) | B: source docs | lib | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [sqlc-dev/sqlc](https://github.com/sqlc-dev/sqlc) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [timescale/timescaledb](https://github.com/timescale/timescaledb) | B: added by pipeline | service | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [xataio/pgroll](https://github.com/xataio/pgroll) | B: added by pipeline | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |
| [xo/usql](https://github.com/xo/usql) | B: source docs | cli | not needed | - | No database; the only state is Upstash Redis rate limits for admin (AGENTS.md guardrail 1). |

### B/docs (29)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [all-contributors/cli](https://github.com/all-contributors/cli) | B: added by pipeline | cli | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [amperser/proselint](https://github.com/amperser/proselint) | B: added by pipeline | cli | reference only | - | AGENTS.md demands a plain voice; a prose linter could enforce it, but the rule set needs the owner. |
| [badges/shields](https://github.com/badges/shields) | B: added by pipeline | service | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [d2lang/d2](https://github.com/d2lang/d2) | B: added by pipeline | cli | reference only | - | Diagram tools; the site draws its own SVG diagrams. |
| [DavidAnson/markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2) | B: source docs | cli | reference only | candidate | Docs are formatted by Biome only for JSON and CSS; markdownlint is optional for docs/. |
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) | B: added by pipeline; A: layer 9 | service | reference only | - | Diagram tools; the site draws its own SVG diagrams. |
| [get-alex/alex](https://github.com/get-alex/alex) | B: added by pipeline | cli | reference only | - | AGENTS.md demands a plain voice; a prose linter could enforce it, but the rule set needs the owner. |
| [hukkin/mdformat](https://github.com/hukkin/mdformat) | B: added by pipeline | cli | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [JustinBeckwith/linkinator](https://github.com/JustinBeckwith/linkinator) | B: added by pipeline | cli | directly applicable | in use | npm run links over dist. |
| [likec4/likec4](https://github.com/likec4/likec4) | B: added by pipeline | cli | reference only | - | Diagram tools; the site draws its own SVG diagrams. |
| [lycheeverse/lychee](https://github.com/lycheeverse/lychee) | B: source docs | cli | reference only | - | Duplicates a tool already in the gate; a second one adds noise without new coverage. linkinator is in use. |
| [meta/docusaurus](https://github.com/meta/docusaurus) | B: source docs | framework | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [mkdocs/mkdocs](https://github.com/mkdocs/mkdocs) | B: added by pipeline | cli | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [npryce/adr-tools](https://github.com/npryce/adr-tools) | B: added by pipeline | cli | reference only | - | docs/adr is hand-maintained; the format is already consistent. |
| [plantuml/plantuml](https://github.com/plantuml/plantuml) | B: added by pipeline | cli | reference only | - | Diagram tools; the site draws its own SVG diagrams. |
| [Redocly/redoc](https://github.com/Redocly/redoc) | B: added by pipeline | cli | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [rust-lang/mdBook](https://github.com/rust-lang/mdBook) | B: added by pipeline | cli | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [scalar/scalar](https://github.com/scalar/scalar) | B: added by pipeline | lib | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [sphinx-doc/sphinx](https://github.com/sphinx-doc/sphinx) | B: added by pipeline | cli | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [squidfunk/mkdocs-material](https://github.com/squidfunk/mkdocs-material) | B: added by pipeline | lib | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [streetsidesoftware/cspell](https://github.com/streetsidesoftware/cspell) | B: source docs | cli | reference only | - | Alternative spell checker (npm, dictionary-heavy); typos is preferred if the owner wants one, so this is not a candidate. |
| [swagger-api/swagger-ui](https://github.com/swagger-api/swagger-ui) | B: added by pipeline | lib | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [tcort/markdown-link-check](https://github.com/tcort/markdown-link-check) | B: added by pipeline | cli | reference only | - | Duplicates a tool already in the gate; a second one adds noise without new coverage. linkinator is in use. |
| [textlint/textlint](https://github.com/textlint/textlint) | B: added by pipeline | cli | reference only | - | AGENTS.md demands a plain voice; a prose linter could enforce it, but the rule set needs the owner. |
| [thomvaill/log4brains](https://github.com/thomvaill/log4brains) | B: added by pipeline | cli | reference only | - | docs/adr is hand-maintained; the format is already consistent. |
| [TypeStrong/typedoc](https://github.com/TypeStrong/typedoc) | B: added by pipeline | cli | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [vale-cli/vale](https://github.com/vale-cli/vale) | B: source docs | cli | reference only | - | AGENTS.md demands a plain voice; a prose linter could enforce it, but the rule set needs the owner. |
| [vuejs/vitepress](https://github.com/vuejs/vitepress) | B: added by pipeline | cli | not needed | - | Docs-site generators and API reference tools; the repo documents in Markdown and ADRs. |
| [withastro/starlight](https://github.com/withastro/starlight) | B: source docs; A: layer 12 | framework | reference only | - | Astro docs theme; the repo documents in Markdown and ADRs, not a docs site. |

### B/embedded (38)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [apache/nuttx](https://github.com/apache/nuttx) | B: added by pipeline | framework | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [arduino/arduino-cli](https://github.com/arduino/arduino-cli) | B: added by pipeline | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [ARM-software/CMSIS-DSP](https://github.com/ARM-software/CMSIS-DSP) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [ARM-software/CMSIS_6](https://github.com/ARM-software/CMSIS_6) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [cppcheck-opensource/cppcheck](https://github.com/cppcheck-opensource/cppcheck) | B: source docs | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [eclipse-mosquitto/mosquitto](https://github.com/eclipse-mosquitto/mosquitto) | B: added by pipeline | service | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [embassy-rs/embassy](https://github.com/embassy-rs/embassy) | B: added by pipeline | framework | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [esp-rs/esp-hal](https://github.com/esp-rs/esp-hal) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [espressif/esp-idf](https://github.com/espressif/esp-idf) | B: source docs | framework | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [FreeRTOS/FreeRTOS-Kernel](https://github.com/FreeRTOS/FreeRTOS-Kernel) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [google/bloaty](https://github.com/google/bloaty) | B: added by pipeline | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [hardbyte/python-can](https://github.com/hardbyte/python-can) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [hathach/tinyusb](https://github.com/hathach/tinyusb) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [Kitware/CMake](https://github.com/Kitware/CMake) | B: source docs | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [knurling-rs/defmt](https://github.com/knurling-rs/defmt) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [libopencm3/libopencm3](https://github.com/libopencm3/libopencm3) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [linux-can/can-utils](https://github.com/linux-can/can-utils) | B: added by pipeline | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [littlefs-project/littlefs](https://github.com/littlefs-project/littlefs) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [llvm/llvm-project](https://github.com/llvm/llvm-project) | B: source docs | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [lvgl/lvgl](https://github.com/lvgl/lvgl) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [Mbed-TLS/mbedtls](https://github.com/Mbed-TLS/mbedtls) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [mcu-tools/mcuboot](https://github.com/mcu-tools/mcuboot) | B: added by pipeline | framework | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [micropython/micropython](https://github.com/micropython/micropython) | B: added by pipeline | framework | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [nanopb/nanopb](https://github.com/nanopb/nanopb) | B: added by pipeline | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [openocd-org/openocd](https://github.com/openocd-org/openocd) | B: added by pipeline | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [platformio/platformio-core](https://github.com/platformio/platformio-core) | B: source docs | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [probe-rs/probe-rs](https://github.com/probe-rs/probe-rs) | B: added by pipeline | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [pyocd/pyOCD](https://github.com/pyocd/pyOCD) | B: added by pipeline | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [qemu/qemu](https://github.com/qemu/qemu) | B: added by pipeline | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [renode/renode](https://github.com/renode/renode) | B: source docs | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [rtic-rs/rtic](https://github.com/rtic-rs/rtic) | B: added by pipeline | framework | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [simplefoc/Arduino-FOC](https://github.com/simplefoc/Arduino-FOC) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [STMicroelectronics/STM32CubeH7](https://github.com/STMicroelectronics/STM32CubeH7) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [tensorflow/tflite-micro](https://github.com/tensorflow/tflite-micro) | B: added by pipeline | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [ThrowTheSwitch/Ceedling](https://github.com/ThrowTheSwitch/Ceedling) | B: source docs | cli | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [ThrowTheSwitch/CMock](https://github.com/ThrowTheSwitch/CMock) | B: source docs | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [ThrowTheSwitch/Unity](https://github.com/ThrowTheSwitch/Unity) | B: source docs | lib | not needed | - | Embedded and firmware tooling; no hardware surface. |
| [zephyrproject-rtos/zephyr](https://github.com/zephyrproject-rtos/zephyr) | B: source docs | framework | not needed | - | Embedded and firmware tooling; no hardware surface. |

### B/env (21)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [asdf-vm/asdf](https://github.com/asdf-vm/asdf) | B: added by pipeline | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [astral-sh/uv](https://github.com/astral-sh/uv) | B: source docs | cli | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |
| [cargo-bins/cargo-binstall](https://github.com/cargo-bins/cargo-binstall) | B: source docs | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [casey/just](https://github.com/casey/just) | B: source docs | cli | directly applicable | in use | justfile wraps the verify scripts. |
| [denoland/deno](https://github.com/denoland/deno) | B: added by pipeline; A: layer 2 | cli | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |
| [devcontainers/cli](https://github.com/devcontainers/cli) | B: source docs | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [direnv/direnv](https://github.com/direnv/direnv) | B: source docs | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [dotenvx/dotenvx](https://github.com/dotenvx/dotenvx) | B: added by pipeline | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [go-task/task](https://github.com/go-task/task) | B: added by pipeline | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [jdx/mise](https://github.com/jdx/mise) | B: source docs | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [jetify-com/devbox](https://github.com/jetify-com/devbox) | B: added by pipeline | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [NixOS/nix](https://github.com/NixOS/nix) | B: added by pipeline | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [npm/cli](https://github.com/npm/cli) | B: source docs | cli | directly applicable | in use | package-lock.json is the lockfile; npm ci in CI. |
| [oven-sh/bun](https://github.com/oven-sh/bun) | B: added by pipeline; A: layer 2 | cli | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |
| [pnpm/pnpm](https://github.com/pnpm/pnpm) | B: source docs | cli | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |
| [pypa/hatch](https://github.com/pypa/hatch) | B: added by pipeline | cli | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |
| [python-poetry/poetry](https://github.com/python-poetry/poetry) | B: added by pipeline | cli | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |
| [raineorshine/npm-check-updates](https://github.com/raineorshine/npm-check-updates) | B: added by pipeline | cli | not needed | - | Renovate opens the update PRs. |
| [Schniz/fnm](https://github.com/Schniz/fnm) | B: added by pipeline | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [twpayne/chezmoi](https://github.com/twpayne/chezmoi) | B: added by pipeline | cli | not needed | - | engines.node >=22 and a justfile cover the environment. |
| [volta-cli/volta](https://github.com/volta-cli/volta) | B: added by pipeline | cli | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |

### B/frontend (20)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [ajv-validator/ajv](https://github.com/ajv-validator/ajv) | B: added by pipeline | lib | reference only | - | scripts/admin/validate.mjs validates the JSON with no dependency; a schema library would add bytes for three admin routes. |
| [bigskysoftware/htmx](https://github.com/bigskysoftware/htmx) | B: added by pipeline; A: layer 1 | lib | not needed | - | No server-rendered partials to swap; static output. |
| [colinhacks/zod](https://github.com/colinhacks/zod) | B: source docs; A: layer 13 | lib | reference only | - | scripts/admin/validate.mjs validates the JSON with no dependency; a schema library would add bytes for three admin routes. |
| [i18next/i18next](https://github.com/i18next/i18next) | B: added by pipeline | lib | not needed | - | Owner decided no second language. |
| [microsoft/TypeScript](https://github.com/microsoft/TypeScript) | B: added by pipeline | cli | directly applicable | in use | tsc via astro check (npm run check); TypeScript 6 pinned in devDependencies. |
| [pmndrs/jotai](https://github.com/pmndrs/jotai) | B: source docs; A: layer 13 | lib | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [pmndrs/zustand](https://github.com/pmndrs/zustand) | B: source docs; A: layer 13 | lib | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [radix-ui/primitives](https://github.com/radix-ui/primitives) | B: source docs; A: layer 6 | lib | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [react-hook-form/react-hook-form](https://github.com/react-hook-form/react-hook-form) | B: added by pipeline; A: layer 13 | lib | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [react/react](https://github.com/react/react) | B: source docs | framework | incompatible | - | Replaces Astro; AGENTS.md guardrail 1. |
| [remix-run/react-router](https://github.com/remix-run/react-router) | B: added by pipeline; A: layer 1 | framework | incompatible | - | Replaces Astro; AGENTS.md guardrail 1. |
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | B: source docs; A: layer 6 | cli | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [storybookjs/storybook](https://github.com/storybookjs/storybook) | B: added by pipeline; A: layer 18 | cli | not needed | - | Astro components render to static HTML and are covered by Playwright; Storybook is a second build. |
| [sveltejs/svelte](https://github.com/sveltejs/svelte) | B: added by pipeline | framework | incompatible | - | Replaces Astro; AGENTS.md guardrail 1. |
| [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss) | B: added by pipeline; A: layer 3 | framework | incompatible | - | DESIGN.md tokens in one hand-written stylesheet per page; ADR 0008 removed Tailwind. |
| [TanStack/query](https://github.com/TanStack/query) | B: source docs; A: layer 13 | lib | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [vercel/next.js](https://github.com/vercel/next.js) | B: source docs; A: layer 1 | framework | incompatible | - | Replaces Astro; AGENTS.md guardrail 1. |
| [vitejs/vite](https://github.com/vitejs/vite) | B: source docs; A: layer 2 | framework | reference only | in use | Astro 7 bundles with Vite internally; not a direct dependency to add. |
| [vuejs/core](https://github.com/vuejs/core) | B: added by pipeline | framework | incompatible | - | Replaces Astro; AGENTS.md guardrail 1. |
| [withastro/astro](https://github.com/withastro/astro) | B: added by pipeline; A: layer 1 | framework | directly applicable | in use | The framework (ADR 0001); Astro 7 static output. |

### B/git (13)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [cli/cli](https://github.com/cli/cli) | B: source docs | cli | directly applicable | in use | gh is the PR and CI-log tool for this repo. |
| [dandavison/delta](https://github.com/dandavison/delta) | B: source docs | cli | not needed | - | Personal git ergonomics; no effect on the repository. |
| [evilmartians/lefthook](https://github.com/evilmartians/lefthook) | B: source docs | cli | directly applicable | in use | Pre-commit hooks (lefthook.yml: biome, vitest, gitleaks). |
| [git-lfs/git-lfs](https://github.com/git-lfs/git-lfs) | B: added by pipeline | cli | not needed | - | Personal git ergonomics; no effect on the repository. |
| [gitui-org/gitui](https://github.com/gitui-org/gitui) | B: added by pipeline | cli | not needed | - | Personal git ergonomics; no effect on the repository. |
| [jesseduffield/lazygit](https://github.com/jesseduffield/lazygit) | B: source docs | cli | not needed | - | Personal git ergonomics; no effect on the repository. |
| [jj-vcs/jj](https://github.com/jj-vcs/jj) | B: added by pipeline | cli | not needed | - | Personal git ergonomics; no effect on the repository. |
| [lint-staged/lint-staged](https://github.com/lint-staged/lint-staged) | B: added by pipeline | cli | incompatible | - | lefthook is the hook manager; a second one would double-run. |
| [orhun/git-cliff](https://github.com/orhun/git-cliff) | B: source docs | cli | not needed | - | No versioned releases; the site deploys from main. |
| [pre-commit/pre-commit](https://github.com/pre-commit/pre-commit) | B: added by pipeline | cli | incompatible | - | lefthook is the hook manager; a second one would double-run. |
| [sigstore/gitsign](https://github.com/sigstore/gitsign) | B: added by pipeline | cli | requires owner decision | - | Commit signing is an owner key-management choice. |
| [tummychow/git-absorb](https://github.com/tummychow/git-absorb) | B: source docs | cli | not needed | - | Personal git ergonomics; no effect on the repository. |
| [typicode/husky](https://github.com/typicode/husky) | B: added by pipeline | cli | incompatible | - | lefthook is the hook manager; a second one would double-run. |

### B/iac (28)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [ansible/ansible](https://github.com/ansible/ansible) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [ansible/ansible-lint](https://github.com/ansible/ansible-lint) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [argoproj/argo-cd](https://github.com/argoproj/argo-cd) | B: source docs | service | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [bitnami/sealed-secrets](https://github.com/bitnami/sealed-secrets) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [cilium/cilium](https://github.com/cilium/cilium) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [crossplane/crossplane](https://github.com/crossplane/crossplane) | B: added by pipeline | service | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [doitintl/kube-no-trouble](https://github.com/doitintl/kube-no-trouble) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [FairwindsOps/pluto](https://github.com/FairwindsOps/pluto) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [FairwindsOps/polaris](https://github.com/FairwindsOps/polaris) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [fluxcd/flux2](https://github.com/fluxcd/flux2) | B: source docs | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [GoogleContainerTools/skaffold](https://github.com/GoogleContainerTools/skaffold) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [gruntwork-io/terragrunt](https://github.com/gruntwork-io/terragrunt) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [hashicorp/packer](https://github.com/hashicorp/packer) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [helm/chart-testing](https://github.com/helm/chart-testing) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [helmfile/helmfile](https://github.com/helmfile/helmfile) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [infracost/infracost](https://github.com/infracost/infracost) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [k3s-io/k3s](https://github.com/k3s-io/k3s) | B: added by pipeline | service | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [kubernetes-sigs/kustomize](https://github.com/kubernetes-sigs/kustomize) | B: source docs | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [kubernetes/minikube](https://github.com/kubernetes/minikube) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [kyverno/kyverno](https://github.com/kyverno/kyverno) | B: source docs | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [open-policy-agent/opa](https://github.com/open-policy-agent/opa) | B: source docs | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [opentofu/opentofu](https://github.com/opentofu/opentofu) | B: source docs | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [pulumi/pulumi](https://github.com/pulumi/pulumi) | B: source docs | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [runatlantis/atlantis](https://github.com/runatlantis/atlantis) | B: added by pipeline | service | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [terraform-docs/terraform-docs](https://github.com/terraform-docs/terraform-docs) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [terraform-linters/tflint](https://github.com/terraform-linters/tflint) | B: source docs | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [velero-io/velero](https://github.com/velero-io/velero) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |
| [yannh/kubeconform](https://github.com/yannh/kubeconform) | B: added by pipeline | cli | not needed | - | Kubernetes, Terraform or cluster tooling; the site has no cluster or IaC (static output on Vercel). |

### B/learn (26)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [a11yproject/a11yproject.com](https://github.com/a11yproject/a11yproject.com) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [adr/madr](https://github.com/adr/madr) | B: added by pipeline | learn | reference only | - | docs/adr is hand-maintained; the format is already consistent. |
| [agentsmd/agents.md](https://github.com/agentsmd/agents.md) | B: added by pipeline | learn | directly applicable | in use | AGENTS.md convention is followed. |
| [aip-dev/google.aip.dev](https://github.com/aip-dev/google.aip.dev) | B: added by pipeline | learn | not needed | - | Learning corpus outside the site scope. |
| [arc42/arc42-template](https://github.com/arc42/arc42-template) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [architecture-decision-record/architecture-decision-record](https://github.com/architecture-decision-record/architecture-decision-record) | B: source docs | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [asyncapi/spec](https://github.com/asyncapi/spec) | B: added by pipeline | learn | not needed | - | Learning corpus outside the site scope. |
| [binhnguyennus/awesome-scalability](https://github.com/binhnguyennus/awesome-scalability) | B: added by pipeline | learn | not needed | - | Learning corpus outside the site scope. |
| [conventional-commits/conventionalcommits.org](https://github.com/conventional-commits/conventionalcommits.org) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [crytic/building-secure-contracts](https://github.com/crytic/building-secure-contracts) | B: added by pipeline | learn | not needed | - | Learning corpus outside the site scope. |
| [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer) | B: source docs | learn | not needed | - | Learning corpus outside the site scope. |
| [evildmp/diataxis-documentation-framework](https://github.com/evildmp/diataxis-documentation-framework) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [json-schema-org/json-schema-spec](https://github.com/json-schema-org/json-schema-spec) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [mermaid-js/mermaid](https://github.com/mermaid-js/mermaid) | B: source docs; A: layer 9 | cli | reference only | - | Docs diagrams are static SVG; mermaid would be a build or client dependency without need. |
| [microsoft/api-guidelines](https://github.com/microsoft/api-guidelines) | B: added by pipeline | learn | not needed | - | Learning corpus outside the site scope. |
| [OpenSLO/OpenSLO](https://github.com/OpenSLO/OpenSLO) | B: added by pipeline | learn | reference only | - | docs/slo.yml is the SLO file; OpenSLO is a possible schema. |
| [ossf/wg-best-practices-os-developers](https://github.com/ossf/wg-best-practices-os-developers) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [OWASP/ASVS](https://github.com/OWASP/ASVS) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [OWASP/CheatSheetSeries](https://github.com/OWASP/CheatSheetSeries) | B: source docs | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [OWASP/masvs](https://github.com/OWASP/masvs) | B: added by pipeline | learn | not needed | - | Learning corpus outside the site scope. |
| [OWASP/www-project-top-10-for-large-language-model-applications](https://github.com/OWASP/www-project-top-10-for-large-language-model-applications) | B: added by pipeline | learn | not needed | - | Learning corpus outside the site scope. |
| [simonbrowndotje/c4model](https://github.com/simonbrowndotje/c4model) | B: source docs | learn | reference only | - | Diagram tools; the site draws its own SVG diagrams. |
| [slsa-framework/slsa](https://github.com/slsa-framework/slsa) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [structurizr/structurizr](https://github.com/structurizr/structurizr) | B: source docs | cli | reference only | - | Diagram tools; the site draws its own SVG diagrams. |
| [w3c/aria-practices](https://github.com/w3c/aria-practices) | B: added by pipeline | learn | reference only | - | Standard or guide consulted for the audit; nothing to install. |
| [zalando/restful-api-guidelines](https://github.com/zalando/restful-api-guidelines) | B: added by pipeline | learn | not needed | - | Learning corpus outside the site scope. |

### B/mobile (19)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [appium/appium](https://github.com/appium/appium) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [callstack/react-native-testing-library](https://github.com/callstack/react-native-testing-library) | B: added by pipeline | lib | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [detekt/detekt](https://github.com/detekt/detekt) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [electron/electron](https://github.com/electron/electron) | B: source docs | framework | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [expo/eas-cli](https://github.com/expo/eas-cli) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [expo/expo](https://github.com/expo/expo) | B: source docs; A: layer 17 | framework | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [fastlane/fastlane](https://github.com/fastlane/fastlane) | B: source docs | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [flutter/flutter](https://github.com/flutter/flutter) | B: source docs | framework | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [infinitered/reactotron](https://github.com/infinitered/reactotron) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [ionic-team/capacitor](https://github.com/ionic-team/capacitor) | B: added by pipeline; A: layer 17 | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [JetBrains/kotlin](https://github.com/JetBrains/kotlin) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [ktlint/ktlint](https://github.com/ktlint/ktlint) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [mobile-dev-inc/maestro](https://github.com/mobile-dev-inc/maestro) | B: source docs | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [react/react-native](https://github.com/react/react-native) | B: source docs | framework | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [realm/SwiftLint](https://github.com/realm/SwiftLint) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [swiftlang/swift-format](https://github.com/swiftlang/swift-format) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [tauri-apps/tauri](https://github.com/tauri-apps/tauri) | B: source docs; A: layer 17 | framework | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [tuist/tuist](https://github.com/tuist/tuist) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |
| [wix/Detox](https://github.com/wix/Detox) | B: added by pipeline | cli | not needed | - | No mobile app or native shell; owner declined an installable PWA. |

### B/motion (16)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [airbnb/lottie-web](https://github.com/airbnb/lottie-web) | B: added by pipeline; A: layer 8 | lib | not needed | - | Designer-authored runtime animation; 50 KB or more; the schematic is CSS and SVG. |
| [darkroomengineering/lenis](https://github.com/darkroomengineering/lenis) | B: source docs; A: layer 8 | lib | directly applicable | in use | Smooth scroll, pinned 1.3.30, lazy, fine pointer only (ADR 0008). |
| [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits) | B: source docs; A: layer 8 | lib | incompatible | - | React-only; the site ships no React (ADR 0008). Ideas were ported as CSS (docs/MOTION_PLAN.md). |
| [formkit/auto-animate](https://github.com/formkit/auto-animate) | B: added by pipeline; A: layer 8 | lib | not needed | - | No list or layout mutations to animate on a static site. |
| [greensock/GSAP](https://github.com/greensock/GSAP) | B: source docs | lib | not needed | - | Removed by ADR 0008 after a real-browser measurement (136 KB scroll libraries). |
| [juliangarnier/anime](https://github.com/juliangarnier/anime) | B: added by pipeline; A: layer 8 | lib | not needed | - | Measured at 16 to 19 KB gzip in docs/MOTION_LIBS_MEASURED.md; CSS and WAAPI do the same. |
| [locomotivemtl/locomotive-scroll](https://github.com/locomotivemtl/locomotive-scroll) | B: added by pipeline | lib | not needed | - | Duplicates Lenis already shipped. |
| [motiondivision/motion](https://github.com/motiondivision/motion) | B: source docs; A: layer 8 | lib | directly applicable | in use | Only the spring generator from motion-dom 15.0.1, lazy, 4.2 KB gzip chunk (ADR 0012). |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | B: source docs; A: layer 8 | lib | incompatible | - | Decorative WebGL is prohibited by the mission and by DESIGN.md; React renderers also forbidden. |
| [pmndrs/drei](https://github.com/pmndrs/drei) | B: added by pipeline; A: layer 8 | lib | incompatible | - | Decorative WebGL is prohibited by the mission and by DESIGN.md; React renderers also forbidden. |
| [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber) | B: added by pipeline; A: layer 8 | lib | incompatible | - | Decorative WebGL is prohibited by the mission and by DESIGN.md; React renderers also forbidden. |
| [processing/p5.js](https://github.com/processing/p5.js) | B: added by pipeline | lib | incompatible | - | Decorative WebGL is prohibited by the mission and by DESIGN.md; React renderers also forbidden. |
| [rive-app/rive-react](https://github.com/rive-app/rive-react) | B: source docs; A: layer 8 | lib | not needed | - | Designer-authored runtime animation; 50 KB or more; the schematic is CSS and SVG. |
| [rive-app/rive-wasm](https://github.com/rive-app/rive-wasm) | B: added by pipeline | lib | not needed | - | Designer-authored runtime animation; 50 KB or more; the schematic is CSS and SVG. |
| [swup/swup](https://github.com/swup/swup) | B: added by pipeline | lib | incompatible | - | Cross-document @view-transition is native and already used (src/styles/global.css). |
| [theatre-js/theatre](https://github.com/theatre-js/theatre) | B: added by pipeline; A: layer 8 | lib | not needed | - | Designer-authored runtime animation; 50 KB or more; the schematic is CSS and SVG. |

### B/ops (47)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [apache/casbin](https://github.com/apache/casbin) | B: added by pipeline | lib | incompatible | - | Admin uses a single password with scrypt and signed sessions by design (docs/STRIDE.md); a user system would widen the boundary. |
| [apache/devlake](https://github.com/apache/devlake) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [backstage/backstage](https://github.com/backstage/backstage) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [better-auth/better-auth](https://github.com/better-auth/better-auth) | B: source docs; A: layer 15 | lib | incompatible | - | Admin uses a single password with scrypt and signed sessions by design (docs/STRIDE.md); a user system would widen the boundary. |
| [celery/celery](https://github.com/celery/celery) | B: added by pipeline | cli | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [chaos-mesh/chaos-mesh](https://github.com/chaos-mesh/chaos-mesh) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [dora-team/fourkeys](https://github.com/dora-team/fourkeys) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [fluent/fluent-bit](https://github.com/fluent/fluent-bit) | B: added by pipeline | cli | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [getsentry/sentry](https://github.com/getsentry/sentry) | B: added by pipeline | service | not needed | - | Owner answered No to Sentry (CATALOGUE_PLAN). |
| [googleapis/release-please](https://github.com/googleapis/release-please) | B: source docs | service | not needed | - | No versioned releases; the site deploys from main. |
| [grafana/alloy](https://github.com/grafana/alloy) | B: added by pipeline | cli | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [grafana/grafana](https://github.com/grafana/grafana) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [grafana/loki](https://github.com/grafana/loki) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [grafana/tempo](https://github.com/grafana/tempo) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [hatchet-dev/hatchet](https://github.com/hatchet-dev/hatchet) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [jaegertracing/jaeger](https://github.com/jaegertracing/jaeger) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [keycloak/keycloak](https://github.com/keycloak/keycloak) | B: source docs | service | incompatible | - | Admin uses a single password with scrypt and signed sessions by design (docs/STRIDE.md); a user system would widen the boundary. |
| [litmuschaos/litmus](https://github.com/litmuschaos/litmus) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [louislam/uptime-kuma](https://github.com/louislam/uptime-kuma) | B: added by pipeline | service | requires owner decision | - | External uptime monitoring of the live host; depends on the host decision (docs/HOSTING_RECONCILIATION.md). |
| [meilisearch/meilisearch](https://github.com/meilisearch/meilisearch) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [nats-io/nats-server](https://github.com/nats-io/nats-server) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [nextauthjs/next-auth](https://github.com/nextauthjs/next-auth) | B: added by pipeline; A: layer 15 | lib | incompatible | - | Admin uses a single password with scrypt and signed sessions by design (docs/STRIDE.md); a user system would widen the boundary. |
| [oauth2-proxy/oauth2-proxy](https://github.com/oauth2-proxy/oauth2-proxy) | B: added by pipeline | service | incompatible | - | Admin uses a single password with scrypt and signed sessions by design (docs/STRIDE.md); a user system would widen the boundary. |
| [open-telemetry/opentelemetry-collector](https://github.com/open-telemetry/opentelemetry-collector) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [open-telemetry/opentelemetry-js](https://github.com/open-telemetry/opentelemetry-js) | B: source docs | lib | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [open-telemetry/opentelemetry-python](https://github.com/open-telemetry/opentelemetry-python) | B: source docs | lib | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [openfga/openfga](https://github.com/openfga/openfga) | B: added by pipeline | service | incompatible | - | Admin uses a single password with scrypt and signed sessions by design (docs/STRIDE.md); a user system would widen the boundary. |
| [opensearch-project/OpenSearch](https://github.com/opensearch-project/OpenSearch) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [ory/kratos](https://github.com/ory/kratos) | B: added by pipeline | service | incompatible | - | Admin uses a single password with scrypt and signed sessions by design (docs/STRIDE.md); a user system would widen the boundary. |
| [prometheus-community/postgres_exporter](https://github.com/prometheus-community/postgres_exporter) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [prometheus-community/pyrra](https://github.com/prometheus-community/pyrra) | B: added by pipeline | service | not needed | - | No Prometheus or metrics stack; static hosting has no scrape target. |
| [prometheus/alertmanager](https://github.com/prometheus/alertmanager) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [prometheus/blackbox_exporter](https://github.com/prometheus/blackbox_exporter) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [prometheus/node_exporter](https://github.com/prometheus/node_exporter) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [prometheus/prometheus](https://github.com/prometheus/prometheus) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [rabbitmq/rabbitmq-server](https://github.com/rabbitmq/rabbitmq-server) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [renovatebot/renovate](https://github.com/renovatebot/renovate) | B: source docs | service | directly applicable | in use | renovate.json with pinGitHubActionDigests. |
| [SigNoz/signoz](https://github.com/SigNoz/signoz) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [slok/sloth](https://github.com/slok/sloth) | B: source docs | cli | not needed | - | No Prometheus or metrics stack; static hosting has no scrape target. |
| [taskforcesh/bullmq](https://github.com/taskforcesh/bullmq) | B: source docs | lib | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [temporalio/temporal](https://github.com/temporalio/temporal) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [thanos-io/thanos](https://github.com/thanos-io/thanos) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [timgit/pg-boss](https://github.com/timgit/pg-boss) | B: source docs | lib | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [TwiN/gatus](https://github.com/TwiN/gatus) | B: added by pipeline | service | requires owner decision | - | External uptime monitoring of the live host; depends on the host decision (docs/HOSTING_RECONCILIATION.md). |
| [valkey-io/valkey](https://github.com/valkey-io/valkey) | B: source docs | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [vectordotdev/vector](https://github.com/vectordotdev/vector) | B: added by pipeline | cli | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |
| [VictoriaMetrics/VictoriaMetrics](https://github.com/VictoriaMetrics/VictoriaMetrics) | B: added by pipeline | service | not needed | - | Server-side infrastructure; the site has no always-on service (only three Vercel Functions for admin). |

### B/perf (25)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [ai/size-limit](https://github.com/ai/size-limit) | B: added by pipeline | cli | reference only | - | scripts/check-inline-js.mjs enforces the 15 KB inline-JS budget with a hash-aware check size-limit cannot do. |
| [artilleryio/artillery](https://github.com/artilleryio/artillery) | B: source docs | cli | not needed | - | Load tests against a CDN-hosted static site are pointless and against admin functions need explicit permission. |
| [async-profiler/async-profiler](https://github.com/async-profiler/async-profiler) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [benfred/py-spy](https://github.com/benfred/py-spy) | B: source docs | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [bloomberg/memray](https://github.com/bloomberg/memray) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [bpftrace/bpftrace](https://github.com/bpftrace/bpftrace) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [clinicjs/node-clinic](https://github.com/clinicjs/node-clinic) | B: source docs | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [flamegraph-rs/flamegraph](https://github.com/flamegraph-rs/flamegraph) | B: source docs | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [go-delve/delve](https://github.com/go-delve/delve) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [google/pprof](https://github.com/google/pprof) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse) | B: added by pipeline | cli | directly applicable | in use | Run through lhci with the lighthouserc.json budgets. |
| [GoogleChrome/lighthouse-ci](https://github.com/GoogleChrome/lighthouse-ci) | B: added by pipeline | cli | directly applicable | in use | npm run lhci; this mission uses --upload.target=filesystem only. |
| [GoogleChrome/web-vitals](https://github.com/GoogleChrome/web-vitals) | B: added by pipeline | lib | incompatible | - | Field RUM needs analytics; the owner answered No to analytics (CATALOGUE_PLAN). |
| [grafana/k6](https://github.com/grafana/k6) | B: source docs | cli | not needed | - | Load tests against a CDN-hosted static site are pointless and against admin functions need explicit permission. |
| [grafana/pyroscope](https://github.com/grafana/pyroscope) | B: added by pipeline | service | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [joerick/pyinstrument](https://github.com/joerick/pyinstrument) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [KDE/heaptrack](https://github.com/KDE/heaptrack) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [locustio/locust](https://github.com/locustio/locust) | B: source docs | cli | not needed | - | Load tests against a CDN-hosted static site are pointless and against admin functions need explicit permission. |
| [parca-dev/parca](https://github.com/parca-dev/parca) | B: source docs | service | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [plasma-umass/scalene](https://github.com/plasma-umass/scalene) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [rr-debugger/rr](https://github.com/rr-debugger/rr) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [rrweb-io/rrweb](https://github.com/rrweb-io/rrweb) | B: source docs; A: layer 19 | lib | incompatible | - | Session recording is a privacy risk for an academic profile and needs analytics the owner declined. |
| [sharkdp/hyperfine](https://github.com/sharkdp/hyperfine) | B: source docs | cli | reference only | - | Useful for build-time benchmarks only. |
| [strace/strace](https://github.com/strace/strace) | B: added by pipeline | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |
| [torvalds/linux](https://github.com/torvalds/linux) | B: source docs | cli | not needed | - | Profiler or load tool for native or server code; the site ships static files. |

### B/quality (28)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [adrienverge/yamllint](https://github.com/adrienverge/yamllint) | B: added by pipeline | cli | reference only | - | Four YAML workflows, validated by CI itself. |
| [ast-grep/ast-grep](https://github.com/ast-grep/ast-grep) | B: source docs | cli | reference only | - | Structural codemods; none needed. |
| [astral-sh/ruff](https://github.com/astral-sh/ruff) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [biomejs/biome](https://github.com/biomejs/biome) | B: source docs; A: layer 18 | cli | directly applicable | in use | Single lint and format tool (npm run lint, lefthook). |
| [codespell-project/codespell](https://github.com/codespell-project/codespell) | B: added by pipeline | cli | reference only | - | Alternative spell checker (Python); typos is preferred if the owner wants one, so this is not a candidate. |
| [comby-tools/comby](https://github.com/comby-tools/comby) | B: source docs | cli | reference only | - | Structural codemods; none needed. |
| [crate-ci/typos](https://github.com/crate-ci/typos) | B: source docs | cli | reference only | candidate | Spell check of content and docs as one Rust binary with low noise; academic names need an allowlist, so the owner decides. |
| [depcheck/depcheck](https://github.com/depcheck/depcheck) | B: added by pipeline | cli | not needed | - | Duplicates a tool already in the gate; a second one adds noise without new coverage. knip covers it. |
| [eslint/eslint](https://github.com/eslint/eslint) | B: added by pipeline | cli | incompatible | - | Biome is the single lint and format tool; a second toolchain would conflict. |
| [est31/cargo-udeps](https://github.com/est31/cargo-udeps) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [golangci/golangci-lint](https://github.com/golangci/golangci-lint) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [hadolint/hadolint](https://github.com/hadolint/hadolint) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [JamieMason/syncpack](https://github.com/JamieMason/syncpack) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [jendrikseipp/vulture](https://github.com/jendrikseipp/vulture) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [koalaman/shellcheck](https://github.com/koalaman/shellcheck) | B: source docs | cli | not needed | - | The repo has no shell scripts (scripts/ is .mjs and .ts). |
| [osprey-oss/deptry](https://github.com/osprey-oss/deptry) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [oxc-project/oxc](https://github.com/oxc-project/oxc) | B: source docs; A: layer 2,18 | cli | incompatible | - | Biome is the single lint and format tool; a second toolchain would conflict. |
| [prettier/prettier](https://github.com/prettier/prettier) | B: added by pipeline | cli | incompatible | - | Biome is the single lint and format tool; a second toolchain would conflict. |
| [python/mypy](https://github.com/python/mypy) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [rhysd/actionlint](https://github.com/rhysd/actionlint) | B: source docs | cli | directly applicable | candidate | Lints and security-checks the four workflows; agent-side, no runtime dependency; binary not installed in this container. |
| [rust-lang/rust-clippy](https://github.com/rust-lang/rust-clippy) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [sqlfluff/sqlfluff](https://github.com/sqlfluff/sqlfluff) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [stylelint/stylelint](https://github.com/stylelint/stylelint) | B: added by pipeline | cli | reference only | candidate | Biome lints CSS; stylelint would add property-order and a11y plugins. Candidate only if CSS regressions recur. |
| [terryyin/lizard](https://github.com/terryyin/lizard) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [tox-dev/pipdeptree](https://github.com/tox-dev/pipdeptree) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [typescript-eslint/typescript-eslint](https://github.com/typescript-eslint/typescript-eslint) | B: added by pipeline | lib | incompatible | - | Biome is the single lint and format tool; a second toolchain would conflict. |
| [webpro-nl/knip](https://github.com/webpro-nl/knip) | B: source docs; A: layer 18 | cli | directly applicable | in use | Unused files, exports and dependencies (npm run knip). |
| [zizmorcore/zizmor](https://github.com/zizmorcore/zizmor) | B: source docs | cli | directly applicable | candidate | Lints and security-checks the four workflows; agent-side, no runtime dependency; binary not installed in this container. |

### B/scaffold (8)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [cargo-generate/cargo-generate](https://github.com/cargo-generate/cargo-generate) | B: source docs | cli | not needed | - | The project already exists; a generator has nothing to scaffold. |
| [cookiecutter/cookiecutter](https://github.com/cookiecutter/cookiecutter) | B: source docs | cli | not needed | - | The project already exists; a generator has nothing to scaffold. |
| [cookiecutter/cookiecutter-django](https://github.com/cookiecutter/cookiecutter-django) | B: added by pipeline | cli | not needed | - | The project already exists; a generator has nothing to scaffold. |
| [copier-org/copier](https://github.com/copier-org/copier) | B: added by pipeline | cli | not needed | - | The project already exists; a generator has nothing to scaffold. |
| [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template) | B: source docs | cli | not needed | - | The project already exists; a generator has nothing to scaffold. |
| [plopjs/plop](https://github.com/plopjs/plop) | B: added by pipeline | cli | not needed | - | The project already exists; a generator has nothing to scaffold. |
| [Rich-Harris/degit](https://github.com/Rich-Harris/degit) | B: added by pipeline | cli | not needed | - | The project already exists; a generator has nothing to scaffold. |
| [t3-oss/create-t3-app](https://github.com/t3-oss/create-t3-app) | B: source docs | cli | not needed | - | The project already exists; a generator has nothing to scaffold. |

### B/security (55)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [aboutcode-org/scancode-toolkit](https://github.com/aboutcode-org/scancode-toolkit) | B: added by pipeline | cli | reference only | - | SBOM and license tools; the repo is MIT with a small lockfile; dependency-review already blocks bad licenses. |
| [affaan-m/agentshield](https://github.com/affaan-m/agentshield) | B: added by pipeline | cli | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. Could scan agent config files. |
| [anchore/grype](https://github.com/anchore/grype) | B: source docs | cli | reference only | - | SBOM and license tools; the repo is MIT with a small lockfile; dependency-review already blocks bad licenses. |
| [aquasecurity/kube-bench](https://github.com/aquasecurity/kube-bench) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [aquasecurity/trivy](https://github.com/aquasecurity/trivy) | B: source docs | cli | reference only | - | SBOM and license tools; the repo is MIT with a small lockfile; dependency-review already blocks bad licenses. |
| [Bearer/bearer](https://github.com/Bearer/bearer) | B: added by pipeline | cli | not needed | - | No data-flow or policy surface beyond CodeQL. |
| [bridgecrewio/checkov](https://github.com/bridgecrewio/checkov) | B: source docs | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [cdxgen/cdxgen](https://github.com/cdxgen/cdxgen) | B: added by pipeline | cli | reference only | - | SBOM and license tools; the repo is MIT with a small lockfile; dependency-review already blocks bad licenses. |
| [cert-manager/cert-manager](https://github.com/cert-manager/cert-manager) | B: added by pipeline | service | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [CISOfy/lynis](https://github.com/CISOfy/lynis) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [CycloneDX/cyclonedx-cli](https://github.com/CycloneDX/cyclonedx-cli) | B: added by pipeline | cli | reference only | - | SBOM and license tools; the repo is MIT with a small lockfile; dependency-review already blocks bad licenses. |
| [data-privacy-stack/presidio](https://github.com/data-privacy-stack/presidio) | B: source docs | lib | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [DependencyTrack/dependency-track](https://github.com/DependencyTrack/dependency-track) | B: added by pipeline | learn | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [EmbarkStudios/cargo-deny](https://github.com/EmbarkStudios/cargo-deny) | B: source docs | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [eslint-community/eslint-plugin-security](https://github.com/eslint-community/eslint-plugin-security) | B: added by pipeline | lib | incompatible | - | No ESLint in the toolchain. |
| [external-secrets/external-secrets](https://github.com/external-secrets/external-secrets) | B: added by pipeline | service | not needed | - | Secrets live in Vercel environment variables; the repo holds none. |
| [falcosecurity/falco](https://github.com/falcosecurity/falco) | B: added by pipeline | service | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [FiloSottile/age](https://github.com/FiloSottile/age) | B: added by pipeline | cli | not needed | - | Secrets live in Vercel environment variables; the repo holds none. |
| [fsfe/reuse-tool](https://github.com/fsfe/reuse-tool) | B: added by pipeline | cli | reference only | - | SBOM and license tools; the repo is MIT with a small lockfile; dependency-review already blocks bad licenses. |
| [getsops/sops](https://github.com/getsops/sops) | B: added by pipeline | cli | not needed | - | Secrets live in Vercel environment variables; the repo holds none. |
| [github/choosealicense.com](https://github.com/github/choosealicense.com) | B: source docs | learn | reference only | - | License picker; the repo is MIT. |
| [github/codeql](https://github.com/github/codeql) | B: source docs | cli | directly applicable | in use | .github/workflows/codeql.yml. |
| [gitleaks/gitleaks](https://github.com/gitleaks/gitleaks) | B: source docs | cli | directly applicable | in use | gitleaks-action in CI plus the lefthook hook. |
| [golang/vuln](https://github.com/golang/vuln) | B: source docs | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [google/go-licenses](https://github.com/google/go-licenses) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [google/osv-scanner](https://github.com/google/osv-scanner) | B: source docs | cli | directly applicable | candidate | Lockfile vulnerability scan; npm audit covers the same advisories today; binary absent here. |
| [hashicorp/vault](https://github.com/hashicorp/vault) | B: added by pipeline | service | not needed | - | Secrets live in Vercel environment variables; the repo holds none. |
| [Infisical/infisical](https://github.com/Infisical/infisical) | B: added by pipeline | service | not needed | - | Secrets live in Vercel environment variables; the repo holds none. |
| [kubescape/kubescape](https://github.com/kubescape/kubescape) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [licensee/licensee](https://github.com/licensee/licensee) | B: source docs | cli | reference only | - | SBOM and license tools; the repo is MIT with a small lockfile; dependency-review already blocks bad licenses. |
| [mozilla/cargo-vet](https://github.com/mozilla/cargo-vet) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [open-policy-agent/conftest](https://github.com/open-policy-agent/conftest) | B: added by pipeline | cli | not needed | - | No data-flow or policy surface beyond CodeQL. |
| [oss-review-toolkit/ort](https://github.com/oss-review-toolkit/ort) | B: source docs | cli | reference only | - | SBOM and license tools; the repo is MIT with a small lockfile; dependency-review already blocks bad licenses. |
| [ossf/allstar](https://github.com/ossf/allstar) | B: added by pipeline | service | requires owner decision | - | Org-level policy bot; installing it is an owner decision. |
| [ossf/cve-bin-tool](https://github.com/ossf/cve-bin-tool) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [ossf/scorecard](https://github.com/ossf/scorecard) | B: source docs | cli | directly applicable | in use | .github/workflows/scorecard.yml. |
| [OWASP/pytm](https://github.com/OWASP/pytm) | B: added by pipeline | lib | reference only | - | docs/STRIDE.md is the threat model. |
| [OWASP/threat-dragon](https://github.com/OWASP/threat-dragon) | B: added by pipeline | service | reference only | - | docs/STRIDE.md is the threat model. |
| [presidentbeef/brakeman](https://github.com/presidentbeef/brakeman) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [projectdiscovery/nuclei](https://github.com/projectdiscovery/nuclei) | B: added by pipeline | cli | not needed | - | Active scanning of live hosts needs owner permission; not run. |
| [PyCQA/bandit](https://github.com/PyCQA/bandit) | B: source docs | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [pypa/pip-audit](https://github.com/pypa/pip-audit) | B: source docs | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [raimon49/pip-licenses](https://github.com/raimon49/pip-licenses) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [rustsec/rustsec](https://github.com/rustsec/rustsec) | B: source docs | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [securego/gosec](https://github.com/securego/gosec) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [semgrep/semgrep](https://github.com/semgrep/semgrep) | B: source docs | cli | directly applicable | candidate | Rules for api/ and server/ (input handling); CodeQL already runs; optional second opinion. |
| [slsa-framework/slsa-verifier](https://github.com/slsa-framework/slsa-verifier) | B: source docs | cli | not needed | - | No distributed build artifact; Vercel builds the site. |
| [snyk/agent-scan](https://github.com/snyk/agent-scan) | B: added by pipeline | cli | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. Could scan agent config files. |
| [sonatype-nexus-community/auditjs](https://github.com/sonatype-nexus-community/auditjs) | B: source docs | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [spdx/tools-python](https://github.com/spdx/tools-python) | B: source docs | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [stackrox/kube-linter](https://github.com/stackrox/kube-linter) | B: added by pipeline | cli | not needed | - | Targets containers, clusters, other languages or an enterprise platform the site does not have. |
| [step-security/harden-runner](https://github.com/step-security/harden-runner) | B: source docs | action | directly applicable | in use | First step of the CI jobs, pinned by SHA. |
| [trufflesecurity/trufflehog](https://github.com/trufflesecurity/trufflehog) | B: source docs | cli | not needed | - | Duplicates a tool already in the gate; a second one adds noise without new coverage. gitleaks is in use. |
| [Yelp/detect-secrets](https://github.com/Yelp/detect-secrets) | B: added by pipeline | cli | not needed | - | Duplicates a tool already in the gate; a second one adds noise without new coverage. gitleaks is in use. |
| [zaproxy/zaproxy](https://github.com/zaproxy/zaproxy) | B: added by pipeline | cli | reference only | - | Baseline DAST against a local preview is possible; the admin surface is small and covered by tests; owner may want a one-off scan. |

### B/shell (23)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [ajeetdsouza/zoxide](https://github.com/ajeetdsouza/zoxide) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [antonmedv/fx](https://github.com/antonmedv/fx) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [aristocratos/btop](https://github.com/aristocratos/btop) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [atuinsh/atuin](https://github.com/atuinsh/atuin) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [BurntSushi/ripgrep](https://github.com/BurntSushi/ripgrep) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [charmbracelet/glow](https://github.com/charmbracelet/glow) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [charmbracelet/gum](https://github.com/charmbracelet/gum) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [chmln/sd](https://github.com/chmln/sd) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [eza-community/eza](https://github.com/eza-community/eza) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [F1bonacc1/process-compose](https://github.com/F1bonacc1/process-compose) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [helix-editor/helix](https://github.com/helix-editor/helix) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [jqlang/jq](https://github.com/jqlang/jq) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [junegunn/fzf](https://github.com/junegunn/fzf) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [mikefarah/yq](https://github.com/mikefarah/yq) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [neovim/neovim](https://github.com/neovim/neovim) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [sharkdp/bat](https://github.com/sharkdp/bat) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [sharkdp/fd](https://github.com/sharkdp/fd) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [starship/starship](https://github.com/starship/starship) | B: source docs | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [tldr-pages/tldr](https://github.com/tldr-pages/tldr) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [tmux/tmux](https://github.com/tmux/tmux) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [tstack/lnav](https://github.com/tstack/lnav) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [watchexec/watchexec](https://github.com/watchexec/watchexec) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |
| [zellij-org/zellij](https://github.com/zellij-org/zellij) | B: added by pipeline | cli | not needed | - | Interactive shell ergonomics; no effect on the repository. |

### B/test (44)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [AFLplusplus/AFLplusplus](https://github.com/AFLplusplus/AFLplusplus) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [allure-framework/allure2](https://github.com/allure-framework/allure2) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [bcoe/c8](https://github.com/bcoe/c8) | B: added by pipeline | cli | reference only | - | Vitest has V8 coverage built in. |
| [boxed/mutmut](https://github.com/boxed/mutmut) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [CodeIntelligenceTesting/jazzer](https://github.com/CodeIntelligenceTesting/jazzer) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [coveragepy/coveragepy](https://github.com/coveragepy/coveragepy) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [cypress-io/cypress](https://github.com/cypress-io/cypress) | B: added by pipeline | cli | not needed | - | Duplicates a tool already in the gate; a second one adds noise without new coverage. Playwright and Vitest are in place. |
| [dubzzz/fast-check](https://github.com/dubzzz/fast-check) | B: added by pipeline | lib | reference only | candidate | Property tests for paperCounts and the validators; optional. |
| [faker-js/faker](https://github.com/faker-js/faker) | B: added by pipeline | lib | not needed | - | Content is real, verified data; fake data would hide errors. |
| [google/atheris](https://github.com/google/atheris) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [google/oss-fuzz](https://github.com/google/oss-fuzz) | B: added by pipeline | service | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [gotestyourself/gotestsum](https://github.com/gotestyourself/gotestsum) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [gruntwork-io/terratest](https://github.com/gruntwork-io/terratest) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [hcoles/pitest](https://github.com/hcoles/pitest) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [HypothesisWorks/hypothesis](https://github.com/HypothesisWorks/hypothesis) | B: source docs | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [jestjs/jest](https://github.com/jestjs/jest) | B: added by pipeline | cli | not needed | - | Duplicates a tool already in the gate; a second one adds noise without new coverage. Playwright and Vitest are in place. |
| [junit-team/junit-framework](https://github.com/junit-team/junit-framework) | B: source docs | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [kevin1024/vcrpy](https://github.com/kevin1024/vcrpy) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [localstack/localstack](https://github.com/localstack/localstack) | B: added by pipeline | service | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [microsoft/playwright](https://github.com/microsoft/playwright) | B: source docs | cli | directly applicable | in use | End-to-end, responsive, keyboard and axe tests (npm run test:e2e). |
| [mockoon/mockoon](https://github.com/mockoon/mockoon) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [mswjs/msw](https://github.com/mswjs/msw) | B: added by pipeline; A: layer 18 | lib | not needed | - | No client API calls to mock; admin tests call the handlers directly. |
| [nextest-rs/nextest](https://github.com/nextest-rs/nextest) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [proptest-rs/proptest](https://github.com/proptest-rs/proptest) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [pytest-dev/pytest](https://github.com/pytest-dev/pytest) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [pytest-dev/pytest-randomly](https://github.com/pytest-dev/pytest-randomly) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [pytest-dev/pytest-xdist](https://github.com/pytest-dev/pytest-xdist) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [rust-fuzz/cargo-fuzz](https://github.com/rust-fuzz/cargo-fuzz) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [seddonym/import-linter](https://github.com/seddonym/import-linter) | B: source docs | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [SeleniumHQ/selenium](https://github.com/SeleniumHQ/selenium) | B: added by pipeline | lib | not needed | - | Duplicates a tool already in the gate; a second one adds noise without new coverage. Playwright and Vitest are in place. |
| [Shopify/toxiproxy](https://github.com/Shopify/toxiproxy) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [sourcefrog/cargo-mutants](https://github.com/sourcefrog/cargo-mutants) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [stretchr/testify](https://github.com/stretchr/testify) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [stryker-mutator/stryker-js](https://github.com/stryker-mutator/stryker-js) | B: source docs | cli | reference only | - | Mutation testing of facts and validators; slow; optional. |
| [testcontainers/testcontainers-go](https://github.com/testcontainers/testcontainers-go) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [testcontainers/testcontainers-java](https://github.com/testcontainers/testcontainers-java) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [testcontainers/testcontainers-node](https://github.com/testcontainers/testcontainers-node) | B: source docs | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [testcontainers/testcontainers-python](https://github.com/testcontainers/testcontainers-python) | B: added by pipeline | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [testing-library/react-testing-library](https://github.com/testing-library/react-testing-library) | B: added by pipeline; A: layer 18 | lib | incompatible | - | React-only; the site ships no React (ADR 0008). |
| [theory/pgtap](https://github.com/theory/pgtap) | B: added by pipeline | service | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [TNG/ArchUnit](https://github.com/TNG/ArchUnit) | B: source docs | lib | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [tox-dev/tox](https://github.com/tox-dev/tox) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |
| [vitest-dev/vitest](https://github.com/vitest-dev/vitest) | B: source docs; A: layer 18 | cli | directly applicable | in use | Unit and data-integrity tests (npm test). |
| [wntrblm/nox](https://github.com/wntrblm/nox) | B: added by pipeline | cli | not needed | - | Targets another language or runtime (Python, Go, Rust, JVM, C/C++, Swift/Kotlin); the repo is TypeScript and Astro only. |

### A/1 Core UI Runtimes, Meta-Frameworks & Hypermedia (12)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [alpinejs/alpine](https://github.com/alpinejs/alpine) | A: layer 1 | - | not needed | - | No interactions that need reactive DOM; inline JS is capped at 15 KB. |
| [bigskysoftware/htmx](https://github.com/bigskysoftware/htmx) | A: layer 1; B: added by pipeline; A: layer 1 | - | not needed | - | No server-rendered partials to swap; static output. |
| [cloudflare/vinext](https://github.com/cloudflare/vinext) | A: layer 1 | - | incompatible | - | Next.js-compatible runtime; the site is Astro. |
| [lit/lit](https://github.com/lit/lit) | A: layer 1 | - | not needed | - | No custom elements needed. |
| [nuxt/nuxt](https://github.com/nuxt/nuxt) | A: layer 1 | - | incompatible | - | Replaces or duplicates Astro; AGENTS.md guardrail 1. |
| [QwikDev/qwik](https://github.com/QwikDev/qwik) | A: layer 1 | - | incompatible | - | A different meta-framework; it would replace Astro (ADR 0001). |
| [remix-run/react-router](https://github.com/remix-run/react-router) | A: layer 1; B: added by pipeline; A: layer 1 | - | incompatible | - | Replaces Astro; AGENTS.md guardrail 1. |
| [solidjs/solid-start](https://github.com/solidjs/solid-start) | A: layer 1 | - | incompatible | - | Replaces or duplicates Astro; AGENTS.md guardrail 1. |
| [sveltejs/kit](https://github.com/sveltejs/kit) | A: layer 1 | - | incompatible | - | Replaces or duplicates Astro; AGENTS.md guardrail 1. |
| [TanStack/router](https://github.com/TanStack/router) | A: layer 1 | - | incompatible | - | Replaces or duplicates Astro; AGENTS.md guardrail 1. |
| [vercel/next.js](https://github.com/vercel/next.js) | A: layer 1; B: source docs; A: layer 1 | - | incompatible | - | Replaces Astro; AGENTS.md guardrail 1. |
| [withastro/astro](https://github.com/withastro/astro) | A: layer 1; B: added by pipeline; A: layer 1 | - | directly applicable | in use | The framework (ADR 0001). |

### A/2 JavaScript Runtimes, Bundlers, Compilers & Mon (11)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [denoland/deno](https://github.com/denoland/deno) | A: layer 2; B: added by pipeline; A: layer 2 | - | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |
| [nrwl/nx](https://github.com/nrwl/nx) | A: layer 2; B: source docs; A: layer 2 | - | not needed | - | Single package, no monorepo. |
| [oven-sh/bun](https://github.com/oven-sh/bun) | A: layer 2; B: added by pipeline; A: layer 2 | - | incompatible | - | package-lock.json and npm ci in CI and Vercel; a different package manager needs an ADR and a lockfile change. |
| [oxc-project/oxc](https://github.com/oxc-project/oxc) | A: layer 2; B: source docs; A: layer 2,18 | - | incompatible | - | Biome is the single lint and format tool. |
| [parcel-bundler/lightningcss](https://github.com/parcel-bundler/lightningcss) | A: layer 2 | - | reference only | - | Vite can minify CSS with it; Astro 7 default output is already one small stylesheet per page. |
| [rolldown/rolldown](https://github.com/rolldown/rolldown) | A: layer 2 | - | reference only | - | Vite internals; not a direct dependency. |
| [swc-project/swc](https://github.com/swc-project/swc) | A: layer 2 | - | not needed | - | Astro 7 ships Vite; runtimes and monorepo tools add nothing to a single static package. |
| [vercel/turbo](https://github.com/vercel/turbo) | A: layer 2 | - | not needed | - | Astro 7 ships Vite; runtimes and monorepo tools add nothing to a single static package. |
| [vitejs/vite](https://github.com/vitejs/vite) | A: layer 2; B: source docs; A: layer 2 | - | reference only | in use | Used by Astro internally. |
| [web-infra-dev/rsbuild](https://github.com/web-infra-dev/rsbuild) | A: layer 2 | - | not needed | - | Astro 7 ships Vite; runtimes and monorepo tools add nothing to a single static package. |
| [web-infra-dev/rspack](https://github.com/web-infra-dev/rspack) | A: layer 2 | - | not needed | - | Astro 7 ships Vite; runtimes and monorepo tools add nothing to a single static package. |

### A/3 Styling Engines, Variants, Themes & Fonts (9)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [chakra-ui/panda](https://github.com/chakra-ui/panda) | A: layer 3 | - | incompatible | - | Style engines conflict with the hand-written token stylesheet in DESIGN.md. |
| [facebook/stylex](https://github.com/facebook/stylex) | A: layer 3 | - | incompatible | - | Style engines conflict with the hand-written token stylesheet in DESIGN.md. |
| [fontsource/fontsource](https://github.com/fontsource/fontsource) | A: layer 3 | - | directly applicable | in use | Self-hosted Fraunces and Geist. |
| [joe-bell/cva](https://github.com/joe-bell/cva) | A: layer 3 | - | incompatible | - | Style engines conflict with the hand-written token stylesheet in DESIGN.md. |
| [nextui-org/tailwind-variants](https://github.com/nextui-org/tailwind-variants) | A: layer 3 | - | incompatible | - | Style engines conflict with the hand-written token stylesheet in DESIGN.md. |
| [pacocoursey/next-themes](https://github.com/pacocoursey/next-themes) | A: layer 3 | - | incompatible | - | Style engines conflict with the hand-written token stylesheet in DESIGN.md. |
| [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss) | A: layer 3; B: added by pipeline; A: layer 3 | - | incompatible | - | DESIGN.md tokens in one hand-written stylesheet per page; ADR 0008 removed Tailwind. |
| [unocss/unocss](https://github.com/unocss/unocss) | A: layer 3 | - | incompatible | - | Utility CSS engine; conflicts with DESIGN.md token stylesheet. |
| [vanilla-extract-css/vanilla-extract](https://github.com/vanilla-extract-css/vanilla-extract) | A: layer 3 | - | incompatible | - | Style engines conflict with the hand-written token stylesheet in DESIGN.md. |

### A/4 Design Systems, Portable Specs & Visual Code C (7)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [amzn/style-dictionary](https://github.com/amzn/style-dictionary) | A: layer 4 | - | reference only | - | Tokens are CSS custom properties (global.css tokens layer); a compiler would add a build step for one platform. |
| [google-labs-code/design.md](https://github.com/google-labs-code/design.md) | A: layer 4 | - | directly applicable | in use | DESIGN.md is the design source of truth. |
| [manalkaff/opendesign](https://github.com/manalkaff/opendesign) | A: layer 4 | - | reference only | - | Design-system method or canvas; DESIGN.md is the contract. |
| [nexu-io/open-design](https://github.com/nexu-io/open-design) | A: layer 4 | - | reference only | - | Design-system method or canvas; DESIGN.md is the contract. |
| [onlook-dev/onlook](https://github.com/onlook-dev/onlook) | A: layer 4 | - | incompatible | - | React-based visual editor; the site has no React. |
| [penpot/penpot](https://github.com/penpot/penpot) | A: layer 4 | - | reference only | - | Design tool; no Figma-like workflow in the repo. |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | A: layer 4 | - | reference only | - | Design-system method or canvas; DESIGN.md is the contract. |

### A/5 AI Agent Skills, Anti-Slop Rules & Live Contex (11)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | A: layer 5 | - | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [anthropics/skills](https://github.com/anthropics/skills) | A: layer 5; B: source docs; A: layer 5 | - | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [CreativesLibrary/Components](https://github.com/CreativesLibrary/Components) | A: layer 5 | - | reference only | - | Agent skill or rule set; Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [google-labs-code/stitch-skills](https://github.com/google-labs-code/stitch-skills) | A: layer 5 | - | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [jakubkrehel/skills](https://github.com/jakubkrehel/skills) | A: layer 5 | - | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | A: layer 5 | - | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | A: layer 5 | - | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | A: layer 5 | - | reference only | - | Design-critique skill; used as a review lens only; text is untrusted. |
| [Suraj787/motif](https://github.com/Suraj787/motif) | A: layer 5 | - | reference only | - | Agent skill or rule set; Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [upstash/context7](https://github.com/upstash/context7) | A: layer 5 | - | directly applicable | in use | Used by agents for current library docs (agent-side). |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | A: layer 5 | - | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |

### A/6 Headless Accessible UI Foundations & Component (10)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [adobe/react-spectrum](https://github.com/adobe/react-spectrum) | A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [ariakit/ariakit](https://github.com/ariakit/ariakit) | A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [chakra-ui/ark](https://github.com/chakra-ui/ark) | A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [heroui-inc/heroui](https://github.com/heroui-inc/heroui) | A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [huntabyte/shadcn-svelte](https://github.com/huntabyte/shadcn-svelte) | A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [mantinedev/mantine](https://github.com/mantinedev/mantine) | A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [mui/base-ui](https://github.com/mui/base-ui) | A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [radix-ui/primitives](https://github.com/radix-ui/primitives) | A: layer 6; B: source docs; A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | A: layer 6; B: source docs; A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |
| [tailwindlabs/headlessui](https://github.com/tailwindlabs/headlessui) | A: layer 6 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. |

### A/7 Micro-Primitives (Overlays, Command Palettes,  (9)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [bvaughn/react-resizable-panels](https://github.com/bvaughn/react-resizable-panels) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |
| [davidjerleke/embla-carousel](https://github.com/davidjerleke/embla-carousel) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |
| [emilkowalski/sonner](https://github.com/emilkowalski/sonner) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |
| [emilkowalski/vaul](https://github.com/emilkowalski/vaul) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |
| [floating-ui/floating-ui](https://github.com/floating-ui/floating-ui) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |
| [gpbl/react-day-picker](https://github.com/gpbl/react-day-picker) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |
| [guilhermerodz/input-otp](https://github.com/guilhermerodz/input-otp) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |
| [pacocoursey/cmdk](https://github.com/pacocoursey/cmdk) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |
| [wickyilliams/cally](https://github.com/wickyilliams/cally) | A: layer 7 | - | incompatible | - | Client UI framework or component kit; AGENTS.md guardrail 1 and ADR 0008 forbid adding one. Native popover, dialog and details cover the site. |

### A/8 Animation, Smooth Scroll, Creative Shaders, 3D (25)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [airbnb/lottie-web](https://github.com/airbnb/lottie-web) | A: layer 8; B: added by pipeline; A: layer 8 | - | not needed | - | Designer-authored runtime animation; heavy. |
| [creativoma/lenis-gsap-lab](https://github.com/creativoma/lenis-gsap-lab) | A: layer 8 | - | reference only | - | Lenis demo; GSAP removed (ADR 0008). |
| [darkroomengineering/lenis](https://github.com/darkroomengineering/lenis) | A: layer 8; B: source docs; A: layer 8 | - | directly applicable | in use | Smooth scroll (ADR 0008). |
| [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits) | A: layer 8; B: source docs; A: layer 8 | - | incompatible | - | React-only; the site ships no React (ADR 0008). Ideas were ported as CSS (docs/MOTION_PLAN.md). |
| [educlopez/smoothui](https://github.com/educlopez/smoothui) | A: layer 8 | - | incompatible | - | React-only; the site ships no React (ADR 0008). Ideas were ported as CSS (docs/MOTION_PLAN.md). |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | A: layer 8 | - | directly applicable | in use | apple-design skill applied; method only. |
| [formkit/auto-animate](https://github.com/formkit/auto-animate) | A: layer 8; B: added by pipeline; A: layer 8 | - | not needed | - | No dynamic list or layout mutations on a static site. |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | A: layer 8 | - | not needed | - | Video generation tooling; the site has no video. |
| [ibelick/motion-primitives](https://github.com/ibelick/motion-primitives) | A: layer 8 | - | incompatible | - | React-only; the site ships no React (ADR 0008). Ideas were ported as CSS (docs/MOTION_PLAN.md). |
| [imskyleen/animate-ui](https://github.com/imskyleen/animate-ui) | A: layer 8 | - | incompatible | - | React-only; the site ships no React (ADR 0008). Ideas were ported as CSS (docs/MOTION_PLAN.md). |
| [juliangarnier/anime](https://github.com/juliangarnier/anime) | A: layer 8; B: added by pipeline; A: layer 8 | - | not needed | - | Measured; rejected (docs/MOTION_LIBS_MEASURED.md). |
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | A: layer 8 | - | not needed | - | Video generation tooling; the site has no video. |
| [magicuidesign/magicui](https://github.com/magicuidesign/magicui) | A: layer 8 | - | incompatible | - | React-only; the site ships no React (ADR 0008). Ideas were ported as CSS (docs/MOTION_PLAN.md). |
| [motiondivision/motion](https://github.com/motiondivision/motion) | A: layer 8; B: source docs; A: layer 8 | - | directly applicable | in use | motion-dom spring only (ADR 0012). |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | A: layer 8; B: source docs; A: layer 8 | - | incompatible | - | Decorative WebGL is prohibited by the mission and by DESIGN.md; React renderers also forbidden. |
| [nolly-studio/cult-ui](https://github.com/nolly-studio/cult-ui) | A: layer 8 | - | incompatible | - | React-only; the site ships no React (ADR 0008). Ideas were ported as CSS (docs/MOTION_PLAN.md). |
| [pmndrs/drei](https://github.com/pmndrs/drei) | A: layer 8; B: added by pipeline; A: layer 8 | - | incompatible | - | Decorative WebGL is prohibited by the mission and by DESIGN.md; React renderers also forbidden. |
| [pmndrs/react-spring](https://github.com/pmndrs/react-spring) | A: layer 8 | - | incompatible | - | React-only; the site ships no React (ADR 0008). The spring comes from motion-dom (ADR 0012). |
| [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber) | A: layer 8; B: added by pipeline; A: layer 8 | - | incompatible | - | Decorative WebGL is prohibited by the mission and by DESIGN.md; React renderers also forbidden. |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | A: layer 8 | - | not needed | - | Video tool; no hero video wanted. |
| [rive-app/rive-react](https://github.com/rive-app/rive-react) | A: layer 8; B: source docs; A: layer 8 | - | not needed | - | Designer-authored runtime animation; 50 KB or more; the schematic is CSS and SVG. |
| [ruucm/shadergradient](https://github.com/ruucm/shadergradient) | A: layer 8 | - | incompatible | - | Decorative WebGL is prohibited. |
| [splinetool/react-spline](https://github.com/splinetool/react-spline) | A: layer 8 | - | incompatible | - | Decorative 3D and React. |
| [theatre-js/theatre](https://github.com/theatre-js/theatre) | A: layer 8; B: added by pipeline; A: layer 8 | - | not needed | - | Designer-authored runtime animation; 50 KB or more; the schematic is CSS and SVG. |
| [tsparticles/tsparticles](https://github.com/tsparticles/tsparticles) | A: layer 8 | - | not needed | - | Measured at 41 KB gzip; replaced by a CSS burst (docs/MOTION_LIBS_MEASURED.md). |

### A/9 Node Graphs, Infinite Canvases, Diagrams & Dra (7)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [atlassian/pragmatic-drag-and-drop](https://github.com/atlassian/pragmatic-drag-and-drop) | A: layer 9 | - | not needed | - | No node editor, whiteboard or drag-and-drop; the diagrams are static SVG. |
| [clauderic/dnd-kit](https://github.com/clauderic/dnd-kit) | A: layer 9 | - | not needed | - | No node editor, whiteboard or drag-and-drop; the diagrams are static SVG. |
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) | A: layer 9; B: added by pipeline; A: layer 9 | - | reference only | - | Whiteboard for planning only. |
| [mermaid-js/mermaid](https://github.com/mermaid-js/mermaid) | A: layer 9; B: source docs; A: layer 9 | - | reference only | - | Static SVG diagrams are already hand-built. |
| [terrastruct/d2](https://github.com/terrastruct/d2) | A: layer 9 | - | reference only | - | Diagram language; the site draws SVG. |
| [tldraw/tldraw](https://github.com/tldraw/tldraw) | A: layer 9 | - | not needed | - | No node editor, whiteboard or drag-and-drop; the diagrams are static SVG. |
| [xyflow/xyflow](https://github.com/xyflow/xyflow) | A: layer 9 | - | not needed | - | No node editor, whiteboard or drag-and-drop; the diagrams are static SVG. |

### A/10 Data Visualization, Dashboards, Virtualization (12)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [airbnb/visx](https://github.com/airbnb/visx) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [apache/echarts](https://github.com/apache/echarts) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [glideapps/glide-data-grid](https://github.com/glideapps/glide-data-grid) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [plouc/nivo](https://github.com/plouc/nivo) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [recharts/recharts](https://github.com/recharts/recharts) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [shuding/cobe](https://github.com/shuding/cobe) | A: layer 10 | - | not needed | - | WebGL globe; decorative WebGL is prohibited. |
| [TanStack/table](https://github.com/TanStack/table) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [TanStack/virtual](https://github.com/TanStack/virtual) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [tremorlabs/tremor](https://github.com/tremorlabs/tremor) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [visgl/deck.gl](https://github.com/visgl/deck.gl) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |
| [visgl/react-map-gl](https://github.com/visgl/react-map-gl) | A: layer 10 | - | not needed | - | Charts are Observable Plot at build time (ADR 0004); no maps or grids. |

### A/11 WebAudio, Sound Synthesis, Video Players & Fil (9)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [goldfire/howler.js](https://github.com/goldfire/howler.js) | A: layer 11 | - | not needed | - | No audio, video player or upload; the CV is a static PDF. |
| [katspaugh/wavesurfer.js](https://github.com/katspaugh/wavesurfer.js) | A: layer 11 | - | not needed | - | No audio, video player or upload; the CV is a static PDF. |
| [mozilla/pdf.js](https://github.com/mozilla/pdf.js) | A: layer 11 | - | not needed | - | The CV is a PDF the browser opens natively. |
| [muxinc/media-chrome](https://github.com/muxinc/media-chrome) | A: layer 11 | - | not needed | - | No audio, video player or upload; the CV is a static PDF. |
| [pqina/filepond](https://github.com/pqina/filepond) | A: layer 11 | - | not needed | - | No file upload UI on the public site; admin uploads are a narrow server-side allowlist. |
| [Tonejs/Tone.js](https://github.com/Tonejs/Tone.js) | A: layer 11 | - | not needed | - | No audio, video player or upload; the CV is a static PDF. |
| [transloadit/uppy](https://github.com/transloadit/uppy) | A: layer 11 | - | not needed | - | Admin upload policy is a narrow server-side allowlist. |
| [video-dev/hls.js](https://github.com/video-dev/hls.js) | A: layer 11 | - | not needed | - | No audio, video player or upload; the CV is a static PDF. |
| [vidstack/player](https://github.com/vidstack/player) | A: layer 11 | - | not needed | - | No audio, video player or upload; the CV is a static PDF. |

### A/12 Rich Text, Code Editors, Docs, Email & Dynamic (14)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [codemirror/dev](https://github.com/codemirror/dev) | A: layer 12 | - | not needed | - | No in-browser code editor; the admin edits named JSON fields. |
| [facebook/lexical](https://github.com/facebook/lexical) | A: layer 12 | - | not needed | - | No rich text, editor or email; content is JSON and Astro. |
| [fuma-nama/fumadocs](https://github.com/fuma-nama/fumadocs) | A: layer 12 | - | not needed | - | No rich text, editor or email; content is JSON and Astro. |
| [lucide-icons/lucide](https://github.com/lucide-icons/lucide) | A: layer 12 | - | not needed | - | Schematic symbols are hand-drawn inline SVG (DESIGN.md). |
| [microsoft/monaco-editor](https://github.com/microsoft/monaco-editor) | A: layer 12 | - | not needed | - | No in-browser code editor; the admin edits JSON fields. |
| [phosphor-icons/react](https://github.com/phosphor-icons/react) | A: layer 12 | - | not needed | - | No rich text, editor or email; content is JSON and Astro. |
| [resend/react-email](https://github.com/resend/react-email) | A: layer 12 | - | not needed | - | Site sends no email; contact is a mailto link. |
| [sdorra/content-collections](https://github.com/sdorra/content-collections) | A: layer 12 | - | not needed | - | No rich text, editor or email; content is JSON and Astro. |
| [shikijs/shiki](https://github.com/shikijs/shiki) | A: layer 12 | - | reference only | - | Astro bundles Shiki; no code blocks. |
| [tabler/tabler-icons](https://github.com/tabler/tabler-icons) | A: layer 12 | - | not needed | - | Schematic symbols are hand-drawn inline SVG (DESIGN.md). |
| [TypeCellOS/BlockNote](https://github.com/TypeCellOS/BlockNote) | A: layer 12 | - | not needed | - | No rich text, editor or email; content is JSON and Astro. |
| [ueberdosis/tiptap](https://github.com/ueberdosis/tiptap) | A: layer 12 | - | not needed | - | No rich text, editor or email; content is JSON and Astro. |
| [vercel/satori](https://github.com/vercel/satori) | A: layer 12 | - | reference only | - | OG image is generated by scripts/make-og.mjs; satori measured in the catalogue plan. |
| [withastro/starlight](https://github.com/withastro/starlight) | A: layer 12; B: source docs; A: layer 12 | - | reference only | - | Astro docs theme; docs are Markdown and ADRs. |

### A/13 Client/URL State, Data Fetching, Forms & Schem (14)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [47ng/nuqs](https://github.com/47ng/nuqs) | A: layer 13 | - | not needed | - | No client state, fetching or forms framework; admin validates in scripts/admin/validate.mjs. |
| [arktypeio/arktype](https://github.com/arktypeio/arktype) | A: layer 13 | - | not needed | - | Custom validator in scripts/admin/validate.mjs suffices. |
| [colinhacks/zod](https://github.com/colinhacks/zod) | A: layer 13; B: source docs; A: layer 13 | - | reference only | - | Custom validator in scripts/admin/validate.mjs suffices; no schema library needed. |
| [fabian-hiller/valibot](https://github.com/fabian-hiller/valibot) | A: layer 13 | - | reference only | - | Candidate for admin validation; measured in the catalogue plan (C4) and not adopted. |
| [honojs/hono](https://github.com/honojs/hono) | A: layer 13; B: added by pipeline; A: layer 13 | - | incompatible | - | No runtime API framework (AGENTS.md guardrail 1). |
| [LegendApp/legend-state](https://github.com/LegendApp/legend-state) | A: layer 13 | - | not needed | - | No client state, fetching or forms framework; admin validates in scripts/admin/validate.mjs. |
| [pmndrs/jotai](https://github.com/pmndrs/jotai) | A: layer 13; B: source docs; A: layer 13 | - | not needed | - | No client state, fetching or forms framework; admin validates in scripts/admin/validate.mjs. |
| [pmndrs/zustand](https://github.com/pmndrs/zustand) | A: layer 13; B: source docs; A: layer 13 | - | not needed | - | No client state, fetching or forms framework; admin validates in scripts/admin/validate.mjs. |
| [react-hook-form/react-hook-form](https://github.com/react-hook-form/react-hook-form) | A: layer 13; B: added by pipeline; A: layer 13 | - | not needed | - | No client state, fetching or forms framework; admin validates in scripts/admin/validate.mjs. |
| [statelyai/xstate](https://github.com/statelyai/xstate) | A: layer 13 | - | not needed | - | No client state machines. |
| [TanStack/form](https://github.com/TanStack/form) | A: layer 13 | - | not needed | - | No client state, fetching or forms framework; admin validates in scripts/admin/validate.mjs. |
| [TanStack/query](https://github.com/TanStack/query) | A: layer 13; B: source docs; A: layer 13 | - | not needed | - | No client state, fetching or forms framework; admin validates in scripts/admin/validate.mjs. |
| [trpc/trpc](https://github.com/trpc/trpc) | A: layer 13; B: added by pipeline; A: layer 13 | - | incompatible | - | No typed RPC; admin routes are three plain functions. |
| [vercel/swr](https://github.com/vercel/swr) | A: layer 13 | - | not needed | - | No client data fetching. |

### A/14 Local-First Databases, Offline Sync & Multipla (12)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [automerge/automerge](https://github.com/automerge/automerge) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [dexie/Dexie.js](https://github.com/dexie/Dexie.js) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [electric-sql/electric](https://github.com/electric-sql/electric) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [electric-sql/pglite](https://github.com/electric-sql/pglite) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [liveblocks/liveblocks](https://github.com/liveblocks/liveblocks) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [loro-dev/loro](https://github.com/loro-dev/loro) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [partykit/partykit](https://github.com/partykit/partykit) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [powersync-ja/powersync-js](https://github.com/powersync-ja/powersync-js) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [pubkey/rxdb](https://github.com/pubkey/rxdb) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [rocicorp/mono](https://github.com/rocicorp/mono) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [TanStack/db](https://github.com/TanStack/db) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |
| [yjs/yjs](https://github.com/yjs/yjs) | A: layer 14 | - | not needed | - | No local-first data or multiplayer. |

### A/15 Authentication, Internationalization (i18n) &  (7)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [amannn/next-intl](https://github.com/amannn/next-intl) | A: layer 15 | - | not needed | - | No user accounts; the owner declined a second language. |
| [better-auth/better-auth](https://github.com/better-auth/better-auth) | A: layer 15; B: source docs; A: layer 15 | - | incompatible | - | Admin is a single-password boundary by design. |
| [date-fns/date-fns](https://github.com/date-fns/date-fns) | A: layer 15 | - | not needed | - | Dates are formatted at build time with Intl. |
| [i18next/react-i18next](https://github.com/i18next/react-i18next) | A: layer 15 | - | not needed | - | No user accounts; the owner declined a second language. |
| [iamkun/dayjs](https://github.com/iamkun/dayjs) | A: layer 15 | - | not needed | - | Dates are formatted at build time with Intl. |
| [nextauthjs/next-auth](https://github.com/nextauthjs/next-auth) | A: layer 15; B: added by pipeline; A: layer 15 | - | incompatible | - | Admin is a single-password boundary by design; a user system would widen it. |
| [opral/inlang-paraglide-js](https://github.com/opral/inlang-paraglide-js) | A: layer 15 | - | not needed | - | No user accounts; the owner declined a second language. |

### A/16 Agentic Frontends, Generative UI & AI Chat Kit (6)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [ag-ui-protocol/ag-ui](https://github.com/ag-ui-protocol/ag-ui) | A: layer 16 | - | not needed | - | No agentic or chat UI. |
| [assistant-ui/assistant-ui](https://github.com/assistant-ui/assistant-ui) | A: layer 16 | - | not needed | - | No agentic or chat UI. |
| [copilotkit/copilotkit](https://github.com/copilotkit/copilotkit) | A: layer 16 | - | not needed | - | No agentic or chat UI. |
| [ibelick/prompt-kit](https://github.com/ibelick/prompt-kit) | A: layer 16 | - | not needed | - | No agentic or chat UI. |
| [vercel-labs/json-render](https://github.com/vercel-labs/json-render) | A: layer 16 | - | not needed | - | No agentic or chat UI. |
| [vercel/ai](https://github.com/vercel/ai) | A: layer 16; B: source docs; A: layer 16 | - | not needed | - | The site has no AI feature, so an AI SDK would be dead weight. |

### A/17 Cross-Platform Shells (Desktop, Mobile, PWA &  (8)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [blackboardsh/electrobun](https://github.com/blackboardsh/electrobun) | A: layer 17 | - | not needed | - | No desktop, mobile or extension shell; owner declined an installable PWA. |
| [expo/expo](https://github.com/expo/expo) | A: layer 17; B: source docs; A: layer 17 | - | not needed | - | No desktop, mobile or extension shell; owner declined an installable PWA. |
| [ionic-team/capacitor](https://github.com/ionic-team/capacitor) | A: layer 17; B: added by pipeline; A: layer 17 | - | not needed | - | No desktop, mobile or extension shell; owner declined an installable PWA. |
| [PlasmoHQ/plasmo](https://github.com/PlasmoHQ/plasmo) | A: layer 17 | - | not needed | - | No desktop, mobile or extension shell; owner declined an installable PWA. |
| [serwist/serwist](https://github.com/serwist/serwist) | A: layer 17 | - | not needed | - | Owner declined an installable PWA. |
| [tauri-apps/tauri](https://github.com/tauri-apps/tauri) | A: layer 17; B: source docs; A: layer 17 | - | not needed | - | No desktop, mobile or extension shell; owner declined an installable PWA. |
| [vite-pwa/vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa) | A: layer 17 | - | not needed | - | Owner declined an installable PWA. |
| [wxt-dev/wxt](https://github.com/wxt-dev/wxt) | A: layer 17 | - | not needed | - | No desktop, mobile or extension shell; owner declined an installable PWA. |

### A/18 Code Quality, Browser QA, Accessibility & Visu (12)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [biomejs/biome](https://github.com/biomejs/biome) | A: layer 18; B: source docs; A: layer 18 | - | directly applicable | in use | Single lint and format tool (npm run lint). |
| [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) | A: layer 18; B: source docs; A: layer 18 | - | reference only | - | Agent-side tooling; its text is untrusted data and it adds no runtime dependency to the site. |
| [dequelabs/axe-core](https://github.com/dequelabs/axe-core) | A: layer 18; B: source docs; A: layer 18 | - | directly applicable | in use | Used through @axe-core/playwright in the e2e suite. |
| [harlan-zw/unlighthouse](https://github.com/harlan-zw/unlighthouse) | A: layer 18 | - | reference only | - | Whole-site Lighthouse; lhci covers the audited routes and the site has under 20 routes. |
| [mswjs/msw](https://github.com/mswjs/msw) | A: layer 18; B: added by pipeline; A: layer 18 | - | not needed | - | No client API calls to mock. |
| [oxc-project/oxc](https://github.com/oxc-project/oxc) | A: layer 18; B: source docs; A: layer 2,18 | - | incompatible | - | Biome is the single lint and format tool. |
| [storybookjs/storybook](https://github.com/storybookjs/storybook) | A: layer 18; B: added by pipeline; A: layer 18 | - | not needed | - | Astro components are covered by Playwright. |
| [testing-library/react-testing-library](https://github.com/testing-library/react-testing-library) | A: layer 18; B: added by pipeline; A: layer 18 | - | incompatible | - | React-only; the site ships no React (ADR 0008). |
| [thedaviddias/Front-End-Checklist](https://github.com/thedaviddias/Front-End-Checklist) | A: layer 18 | - | reference only | - | Checklist used for the audit. |
| [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | A: layer 18 | - | reference only | - | Agent browser; Playwright is the project dependency. |
| [vitest-dev/vitest](https://github.com/vitest-dev/vitest) | A: layer 18; B: source docs; A: layer 18 | - | directly applicable | in use | Unit and data tests, run by npm test. |
| [webpro-nl/knip](https://github.com/webpro-nl/knip) | A: layer 18; B: source docs; A: layer 18 | - | directly applicable | in use | Unused files and exports check (npm run knip). |

### A/19 Frontend Observability, Session Replay & Deplo (11)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [cloudflare/workers-sdk](https://github.com/cloudflare/workers-sdk) | A: layer 19 | - | requires owner decision | - | Cloudflare Workers is the unresolved second host; see docs/HOSTING_RECONCILIATION.md. |
| [coollabsio/coolify](https://github.com/coollabsio/coolify) | A: layer 19 | - | not needed | - | Self-hosted PaaS; ADR 0007. |
| [Dokploy/dokploy](https://github.com/Dokploy/dokploy) | A: layer 19 | - | not needed | - | Self-hosted PaaS; ADR 0007. |
| [firebase/firebase-tools](https://github.com/firebase/firebase-tools) | A: layer 19 | - | not needed | - | Another host; ADR 0007. |
| [getsentry/sentry-javascript](https://github.com/getsentry/sentry-javascript) | A: layer 19 | - | not needed | - | Owner declined Sentry. |
| [getsentry/spotlight](https://github.com/getsentry/spotlight) | A: layer 19 | - | not needed | - | Owner declined Sentry. |
| [opennextjs/opennextjs-cloudflare](https://github.com/opennextjs/opennextjs-cloudflare) | A: layer 19 | - | incompatible | - | Next.js on Cloudflare; the site is Astro. |
| [OpenPanel-dev/openpanel](https://github.com/OpenPanel-dev/openpanel) | A: layer 19 | - | not needed | - | Owner declined analytics. |
| [PostHog/posthog-js](https://github.com/PostHog/posthog-js) | A: layer 19 | - | not needed | - | Owner declined analytics. |
| [rrweb-io/rrweb](https://github.com/rrweb-io/rrweb) | A: layer 19; B: source docs; A: layer 19 | - | incompatible | - | Session recording is a privacy risk; analytics declined. |
| [umami-software/umami](https://github.com/umami-software/umami) | A: layer 19 | - | not needed | - | Owner declined analytics. |

### named (4)

| Repository | Origin | Kind | Disposition | Status | Reason |
| --- | --- | --- | --- | --- | --- |
| [cloudflare/skills](https://github.com/cloudflare/skills) | mission prompt (addition, not in A or B) | - | reference only | - | Named in the mission; agent skills for Cloudflare. Cloudflare is the unresolved second host; read only for the hosting reconciliation. |
| [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill) | mission prompt (addition, not in A or B) | - | directly applicable | in use | Named in an earlier owner request; the HIG five-lens review was run (docs/APPLE_HIG_REVIEW.md); method only. |
| [greensock/gsap](https://github.com/greensock/gsap) | mission prompt (addition, not in A or B; alias of B greensock/GSAP) | - | not needed | - | Named in the mission (spelling of GSAP in the CSV); removed by ADR 0008. |
| [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | mission prompt (addition, not in A or B) | - | reference only | - | Named in the mission; agent-side browser control. Playwright itself is the dependency. |
