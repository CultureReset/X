# This repo

Two independent things live here, from two different approaches to the same
original ask ("rebuild something like Grok Bot / Cursor"):

- **This directory (repo root)** — **BotForge**, a hosted chat-agent SaaS
  built from scratch (Next.js + AI SDK). See below.
- **[`grok-build/`](grok-build/)** — a fork of xAI's actual open-source
  coding-agent CLI (`grok`, Apache-2.0), imported as a real starting point
  to build a Cursor-like terminal agent on top of, rather than an
  equivalent written from nothing. See
  [`grok-build/FORK_NOTICE.md`](grok-build/FORK_NOTICE.md).
- **[`grok-build-plugin-cc/`](grok-build-plugin-cc/)** — a fork of xAI's
  Claude Code ↔ Grok Build bridge plugin (Apache-2.0). See
  [`grok-build-plugin-cc/FORK_NOTICE.md`](grok-build-plugin-cc/FORK_NOTICE.md).

These are not integrated with each other yet — pick a direction (or keep
both) before investing further in either.

---

# BotForge

Your own bot platform, built from first principles instead of on top of Grok
Bot / Cursor. Each bot is a persona with its own model, tools, and long-term
memory; you chat with it in a persistent thread and it can call tools —
including tools that pause and wait for your explicit approval before they
run anything sensitive.

This is a working v1 slice, not a clone of the full product. See
[docs/ROADMAP.md](docs/ROADMAP.md) for what's deliberately left out and why,
and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit
together.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**, Tailwind v4 for styling
- **AI SDK v7** (`ai`, `@ai-sdk/react`) — `ToolLoopAgent`, tool-call approvals, UI message streaming
- **Postgres** via **Drizzle ORM**
- Provider-agnostic models: **Anthropic**, **OpenAI**, or **xAI** per bot, picked from whichever `*_API_KEY` is set

## Getting started

```bash
npm install
cp .env.example .env
# fill in DATABASE_URL, AUTH_SECRET, TOOL_APPROVAL_SECRET, and at least one *_API_KEY
npm run db:generate   # only needed if you change src/lib/db/schema.ts
npm run db:migrate
npm run dev
```

Generate `AUTH_SECRET` and `TOOL_APPROVAL_SECRET` with `openssl rand -base64 32`.

Open `http://localhost:3000`, sign up (this creates your account directly —
there's no separate admin step), and create your first bot.

## What's here

- **Auth** — email/password, sessions as signed HTTP-only JWT cookies (`src/lib/auth`)
- **Bots** (`agents` table) — name, system instructions, provider + model, and which tools it may use
- **Threads** — persistent conversations per bot, stored as the AI SDK's `UIMessage[]` shape directly in Postgres (`src/app/api/chat/route.ts`)
- **Tools** (`src/lib/ai/tools`) — `webSearch`, `fetchUrl`, `remember` (writes to the bot's long-term memory), `sendEmail` (a deliberately unimplemented integration point, gated behind human approval)
- **Approvals** — any tool marked sensitive pauses the run and renders an Approve/Deny UI in the chat before it executes ([AI SDK tool approvals](https://ai-sdk.dev/docs/agents/tool-approvals))
- **Memory** — a simple per-bot key/value store the `remember` tool writes to and that gets folded back into the system prompt on every run
- **Catalog** (`/catalog`) — a runtime-neutral plugin/MCP directory: one listing can offer install targets for MCP, grok-build, Claude Code, and opencode at once, so browsing isn't locked to one agent ecosystem. Self-serve publishing, honest "unverified by default" trust labeling. See [docs/CATALOG.md](docs/CATALOG.md). Not yet wired into BotForge's own bots — see the roadmap.

## Scripts

- `npm run dev` / `npm run build` / `npm run start`
- `npm run typecheck`, `npm run lint`
- `npm run db:generate` — generate a Drizzle migration from schema changes
- `npm run db:migrate` — apply migrations
- `npm run db:studio` — browse the database
