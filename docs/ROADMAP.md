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

## Long-term: marketplace / plugins

The "x.ai/marketplace and plugins" half of the request. Once there's more
than one real tool integration, the natural shape is: a tool becomes a
package with a manifest (name, description, input schema, which provider(s)
it needs credentials for, whether it's sensitive-by-default), bots pick
tools from an installed set rather than a hardcoded `AVAILABLE_TOOLS` array
(`src/lib/db/schema.ts`), and a registry (could start as just a curated
JSON file, later a real submission/review flow) lets third parties publish
new ones. This is explicitly last because it's the least valuable thing to
build before there are tools worth putting in a marketplace.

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
