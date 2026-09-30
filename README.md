# X

BotForge, a small hosted chat-bot builder (Next.js), sitting next to two unmodified forks of xAI's open-source Grok Build tools.

## What it is

Three unrelated things from one request ("rebuild something like Grok Bot / Cursor"):

- **BotForge** (repo root): the owner's own code. You create bots, each with its own model, instructions, tools and long-term memory, then chat with them in saved threads. Sensitive tools pause until you approve them.
- **`grok-build/`**: a copy of xAI's `grok` terminal coding agent (Rust, Apache-2.0). Its `FORK_NOTICE.md` records it as an unmodified import of `xai-org/grok-build`.
- **`grok-build-plugin-cc/`**: a copy of xAI's Claude Code to Grok Build bridge plugin (Apache-2.0), also unmodified per its `FORK_NOTICE.md`.

The three are not integrated with each other.

## How it works

- Next.js 16, React 19, Vercel AI SDK, Drizzle ORM on Postgres. Pages under `src/app` (`login`, `signup`, `(app)` and `/catalog`).
- Chat: `src/app/api/chat/route.ts` checks the session, loads the thread and bot, builds an agent with `src/lib/ai/agent.ts` and streams the reply. Other routes: `src/app/api/agents`, `auth`, `catalog`.
- Models: `src/lib/ai/models.ts` offers Anthropic, OpenAI or xAI, whichever has a key set.
- Tools: `src/lib/ai/tools/` has `web.ts` (web search, fetch URL), `memory.ts` (remember), `email.ts` (send email, a stub). `sendEmail` needs user approval.
- Database: `src/lib/db/schema.ts` (users, agents, threads, memories, catalog entries and runtime targets); migrations in `drizzle/`.
- Auth: email and password, cookie session (`src/lib/auth`, `src/middleware.ts`).
- Catalog of plugins and MCP servers: `/catalog` and `src/app/api/catalog/*`; described in `docs/CATALOG.md`, not yet wired into bots.
- More detail in `docs/ARCHITECTURE.md` and `docs/ROADMAP.md`.

## Run it

```bash
cp .env.example .env      # fill in the values
npm install
npm run db:migrate
npm run dev
```

Env var names (`.env.example`): `DATABASE_URL`, `AUTH_SECRET`, `TOOL_APPROVAL_SECRET`, and at least one of `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `XAI_API_KEY`.

Other scripts: `npm run build`, `lint`, `typecheck`, `db:generate`, `db:studio`. `grok-build/` is a large Rust workspace that needs its own toolchain and is not built by these commands. Not run as part of this review.

## Status

Stalled: one commit (Aug 2026), an early v1 slice of BotForge next to two vendor copies, with no direction chosen between them.

## Where it fits

```mermaid
flowchart LR
  user[Browser user] --> app[BotForge Next.js app]
  app --> db[(Postgres via DATABASE_URL)]
  app -->|chat and tools| models[Anthropic / OpenAI / xAI APIs]
  grok[grok-build/ Rust CLI] -.->|copy of| upstream1[xai-org/grok-build]
  plugin[grok-build-plugin-cc/] -.->|copy of| upstream2[xai-org/grok-build-plugin-cc]
```

## Related repos

None inside the CultureReset GCR / CyberCheck family. The forks come from `xai-org/grok-build` and `xai-org/grok-build-plugin-cc`. The repo name "X" does not describe its content.
