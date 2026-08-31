# Roadmap

What v1 deliberately leaves out, roughly in the order it'd make sense to
build it — each of these is additive on top of the existing agent-loop /
approval / memory core, not a rearchitecture.

## Near-term

- **Real tool integrations.** `sendEmail` is a stub that explains it isn't
  wired up rather than pretending to send anything (see
  `src/lib/ai/tools/email.ts`). Wiring a real provider (Resend/Postmark/SES)
  is the natural next tool, followed by calendar, CRM, or Slack-style
  integrations — each one should default into `SENSITIVE_TOOLS` in
  `src/lib/ai/tools/index.ts` unless it's clearly read-only.
- **Code/shell execution tool**, via the AI SDK's `experimental_sandbox`
  support (see the "Tools That Use Experimental Sandboxes" section of the
  building-agents guide) rather than executing anything on the app server
  directly.
- **Streaming resilience** — the AI SDK has a resumable-streams pattern
  (`docs: chatbot-resume-streams`) for surviving a client reconnect
  mid-response; not implemented here.
- **Proper auth** — current auth is intentionally minimal (email/password,
  JWT cookie, no email verification, no OAuth, single account = single
  workspace). Fine for one person running their own bots; swap in
  Clerk/Auth.js/WorkOS (or add org/workspace membership to the schema)
  before letting other people sign up.

## Medium-term: the "always-on" behavior

Grok Bot's headline feature is that a bot has its own persistent cloud
environment and can sign into and drive other apps/websites even without
APIs. That's a fundamentally different execution model from "answers when
you message it": it needs a durable background worker (a queue + worker
process, not a Next.js request/response cycle), a browser automation
backend per bot session, and credential storage for whatever accounts the
bot is allowed to touch. Candidates: a durable workflow engine for the
scheduling/retry semantics, plus a hosted browser (Playwright behind a
queue, or a managed browser-agent service) for the "drive any app" part.
This is a separate service sitting behind the same approval model already
built here, not a rewrite of it.

## Medium-term: multi-agent coordination

Bots messaging each other / working in a shared group chat is a
coordination-layer feature on top of the per-bot agent loop that already
exists — e.g. a lightweight message bus between agent threads, with the
same tool-approval gate applying to inter-bot actions that have side
effects.

## Catalog (built)

A runtime-neutral plugin/MCP catalog now exists — `/catalog`, schema in
`src/lib/db/schema.ts` (`catalogEntries` / `catalogRuntimeTargets`), format
and rationale in [`docs/CATALOG.md`](CATALOG.md). Deliberately *not* another
vendor-locked store: one entry can list install targets for MCP, grok-build,
Claude Code, and opencode simultaneously, and browsing/searching doesn't
require picking a runtime first.

What's next for it, in order:

1. **BotForge bots should be able to consume the catalog directly.** Right
   now a bot's tools come from the hardcoded `AVAILABLE_TOOLS` array in
   `src/lib/db/schema.ts` (`webSearch`, `fetchUrl`, `remember`, `sendEmail`).
   Teaching `src/lib/ai/tools/index.ts` to also load an arbitrary MCP server
   at runtime (the AI SDK supports MCP clients as a tool source) and letting
   a bot's config reference a `catalogEntries` row instead of only a
   built-in tool key is what makes "attach any catalog plugin to any of your
   builds" concretely true for at least one build, not just a claim.
2. **Trust/verification.** `catalogEntries.verificationStatus` and
   `verificationNotes` exist in the schema but nothing sets them to
   `verified` yet — there's no reviewer role or scanning pipeline. This is
   the actual differentiator from a vendor's own store (see docs/CATALOG.md)
   and the highest-value next investment: static analysis of what an MCP
   server actually does (network destinations, filesystem/credential
   access) before a listing can carry a Verified badge, plus a real
   moderation path for `flagged`.
3. **Cross-ecosystem ingestion.** Submission is manual/self-serve today.
   Once the catalog has real users, indexing (linking to, not copying —
   see the licensing note in `grok-build/FORK_NOTICE.md` for why that
   distinction matters) entries from other public registries as they
   publish machine-readable listings would grow the catalog without
   waiting on individual submissions.

## Smaller items

- Memory is a flat key/value list today; retrieval over larger histories
  (embeddings + vector search) would help once threads get long.
- No usage/billing metering — needed before this could actually be a
  multi-tenant SaaS rather than a personal tool.
- No tests yet. The highest-value first tests would be the tool-approval
  flow (`toolApproval` gating + `experimental_toolApprovalSecret`
  verification) and the thread-persistence round trip in
  `src/app/api/chat/route.ts`, since those are the parts most likely to
  silently break across `ai` package upgrades.
