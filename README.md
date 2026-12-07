# X

**What it is.** A grab-bag repo from one August 2026 session on the ask "rebuild something like Grok Bot / Cursor". It holds three independent things: **BotForge** (a small chat-agent web app written from scratch at the repo root), a **fork of xAI's open-source `grok-build` coding-agent CLI** (Rust, `grok-build/`), and a **fork of xAI's Claude Code to Grok Build bridge plugin** (`grok-build-plugin-cc/`). **What it does.** BotForge lets a signed-in user create bots (a persona, a model from Anthropic, OpenAI or xAI, and a set of tools), chat with them in saved threads, approve sensitive tool calls, and browse a runtime-neutral plugin/MCP catalog. The two forks are unmodified imports. **Status: snapshot / experiment.** Nothing is deployed from here, BotForge has no tests, and the repo's own docs say the three parts are not integrated.

## Where it fits

Not part of the Ghost/NODE stack: no phone approvals, no Paperclip, no Jarvis. Its tool-approval idea (a sensitive tool pauses until a human approves, with an HMAC-bound request) is conceptually similar to the Ghost approval grants but is a separate implementation using the AI SDK's own mechanism. The `grok-build` fork is a Rust terminal coding agent; it is a reference or starting point, not something the A NEXT GENT services call.

## How it works (BotForge)

1. Sign-up or login (`src/app/api/auth/*`, `src/lib/auth/`): bcryptjs password hashing, a 30-day signed JWT in the HTTP-only cookie `botforge_session` (`jose`, key from `AUTH_SECRET`). `src/middleware.ts` only checks that the cookie exists; every route re-verifies it with `getSession()`.
2. A bot is a row in `agents` (name, instructions, provider, model, tool keys). The tool keys come from the fixed list `AVAILABLE_TOOLS` in `src/lib/db/schema.ts`: `webSearch`, `fetchUrl`, `remember`, `sendEmail`.
3. A thread (`threads`) stores the AI SDK `UIMessage[]` verbatim as JSONB. `POST /api/chat` (`src/app/api/chat/route.ts`) loads the thread and bot (owner-checked), builds a `ToolLoopAgent` (`src/lib/ai/agent.ts`, max 20 steps), validates the incoming message, streams the answer, and saves the full message list when the stream ends.
4. `src/lib/ai/models.ts` picks the model for the bot's provider and refuses if the matching `*_API_KEY` is not set (HTTP 409).
5. Tools (`src/lib/ai/tools/`): `fetchUrl` (GET only, http/https, blocks localhost and private IP ranges by hostname pattern, 8,000 character cap), `webSearch` (calls Tavily if `TAVILY_API_KEY` is set, otherwise says it is not configured), `remember` (upserts into `memories`, which are folded back into the system prompt every run), `sendEmail` (a stub that returns "no provider configured"; never sends).
6. Approvals: `SENSITIVE_TOOLS` in `tools/index.ts` lists only `sendEmail`. For those the agent is built with `toolApproval: 'user-approval'` and `experimental_toolApprovalSecret` from `TOOL_APPROVAL_SECRET`; the chat UI (`ToolPart.tsx`) shows Approve and Deny.
7. Catalog (`/catalog`, `src/app/api/catalog/*`, tables `catalog_entries` and `catalog_runtime_targets`): self-serve listings that can carry install targets for `mcp`, `claude-code`, `grok-build` and `opencode`. `src/lib/catalog/install-snippet.ts` turns a target into an install command or `.mcp.json` block. Everything is "unverified" by default and nothing sets `verified`. BotForge's own bots do not use the catalog yet.

## What's inside

| Path | Contents |
|---|---|
| `src/app/` | Next.js 16 App Router pages: `login`, `signup`, `(app)/dashboard`, `agents/new`, `agents/[id]`, `chat/[threadId]`, `catalog` (list, detail, edit, submit); API routes for auth, agents (+ memories, threads), chat, catalog |
| `src/components/` | `agents/`, `auth/`, `catalog/`, `chat/` (Chat, MessageBubble, ToolPart), `layout/`, `ui/` |
| `src/lib/` | `ai/` (agent, models, tools), `auth/` (password, session), `catalog/` (slug, install snippet), `db/` (Drizzle client, migrate script, schema) |
| `drizzle/`, `drizzle.config.ts` | two SQL migrations (core tables; catalog tables) and snapshots |
| `docs/` | `ARCHITECTURE.md`, `ROADMAP.md`, `CATALOG.md` |
| `grok-build/` | clean import of `xai-org/grok-build` at commit `d5a0335a47221e8c9519936cb693e9b6450227ec` (recorded in `SOURCE_REV` and `FORK_NOTICE.md`): Apache-2.0 Rust workspace, about 3,500 files and 1.7 million lines of Rust. `crates/codegen/` has 79 crates (TUI `xai-grok-pager`, entry package `xai-grok-pager-bin` that builds the `xai-grok-pager` binary shipped as `grok`, agent runtime `xai-grok-shell`, tools `xai-grok-tools`, workspace `xai-grok-workspace`, MCP, hooks, sandbox, auth, memory, voice, plugin marketplace, and more); `crates/common/` 12 shared crates; `crates/build/xai-proto-build`; `prod/mc/cli-chat-proxy-types`; `third_party/` (vendored Mermaid stack: `dagre_rust`, `graphlib_rust`, `mermaid-to-svg`, `ordered_hashmap`); user guide under `crates/codegen/xai-grok-pager/docs/`; `LICENSE`, `THIRD-PARTY-NOTICES`, `SECURITY.md`, `CONTRIBUTING.md` (upstream does not take outside contributions) |
| `grok-build-plugin-cc/` | clean import of `xai-org/grok-build-plugin-cc` at commit `92b76a670713335229644e94add15ab40c80e547` (version 0.2.1, Apache-2.0): a Claude Code marketplace plugin with slash commands `check`, `review`, `critique`, `delegate`, `import`, `runs`, `show`, `stop`, a `grok-delegate` agent, hooks, and Node scripts (`scripts/grok-bridge.mjs` plus `lib/`) that shell out to the `grok` CLI; 13 test files |
| Root config | `package.json` (name `botforge`), `tsconfig.json`, `next.config.mjs`, `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `AGENTS.md` and `CLAUDE.md` (a Next.js 16 warning to read the bundled docs) |

## Run / deploy

BotForge:
```bash
npm install
cp .env.example .env     # fill in values
npm run db:migrate       # applies drizzle/ to Postgres
npm run dev              # http://localhost:3000
npm run typecheck && npm run lint && npm run build
npm run db:generate      # after editing src/lib/db/schema.ts
npm run db:studio
```
Env var names: `DATABASE_URL`, `AUTH_SECRET`, `TOOL_APPROVAL_SECRET`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `XAI_API_KEY` (at least one model key), and used in code but not in `.env.example`: `TAVILY_API_KEY`, `EMAIL_PROVIDER_API_KEY`. Needs a Postgres database. No Dockerfile or hosting config.

`grok-build/`: needs the pinned Rust toolchain, DotSlash (for `bin/protoc`) and protoc; `cargo run -p xai-grok-pager-bin` builds and launches the TUI. Not built here (large).

`grok-build-plugin-cc/`: `npm test` (`node --test tests/*.test.mjs`). I ran it: 64 of 64 pass. Install in Claude Code with `/plugin marketplace add` from a clone, then `claude plugin install grok-build@xai-grok-build`; it needs the `grok` CLI on PATH (or `GROK_BINARY`) and a logged-in session.

I did not install or run BotForge (no Postgres or model keys here).

## Last month

No commits since 2026-11-07. The repo has 3 commits, all by Claude: 2026-08-30 "Scaffold BotForge" and "Import xai-org/grok-build and grok-build-plugin-cc as forks"; 2026-08-31 "Add a runtime-neutral plugin/MCP catalog to BotForge". A second branch, `claude/repo-code-analysis-y4n1k7`, exists (a later README pass); I did not diff it.

## Gaps and risks

- The three parts are not integrated (the old README says so). The catalog is not consumed by BotForge's bots.
- BotForge has no tests; the roadmap lists the approval flow and thread persistence as the first tests to write. The `/api/chat` route has two commented `as any` casts.
- `sendEmail` is a stub; `webSearch` needs a Tavily key; no real integrations exist.
- `fetchUrl` guards SSRF only by hostname patterns, follows redirects and does no DNS resolution check, so a public host that redirects or resolves to a private address would get through. I did not test this.
- Auth is minimal (no email verification, no rate limiting, one account is one workspace); `AUTH_SECRET` is required to start. The catalog is self-publish with no moderation.
- `.env.example` contains a local default Postgres URL with a placeholder-style password (file `.env.example`, not a real credential as far as I can tell); no real secrets found in what I read.
- The Rust fork is a large unmodified third-party tree (Apache-2.0, notices must be kept); its root `Cargo.toml` is generated and patches `async-openai` from a git fork. Staleness against upstream is unknown.
