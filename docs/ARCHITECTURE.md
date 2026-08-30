# Architecture

## Why this shape

Grok Bot is, at its core, three things: (1) a persistent conversation with an
agent that (2) can call tools autonomously and (3) pauses for your approval
before anything with a real side effect. This app builds exactly that loop,
end to end, and leaves the "marketplace of pre-built bots/plugins" and "the
agent has its own always-on cloud computer that can drive arbitrary apps"
parts as roadmap (see [ROADMAP.md](ROADMAP.md)) — they're additive on top of
this loop, not a different architecture.

## Request flow

1. A bot (`agents` row) is a persona: system instructions, a `provider` +
   `model` pair, and a list of tool keys it's allowed to use.
2. A thread (`threads` row) is one persistent conversation with a bot. Its
   `messages` column stores the AI SDK's `UIMessage[]` array **verbatim** as
   JSONB — the same recommended pattern as the
   [chatbot message persistence guide](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-message-persistence),
   just backed by Postgres instead of the filesystem. This keeps tool-call
   state, approval state, and part ordering exactly as the SDK produced them
   instead of re-encoding it into a relational schema that would have to be
   kept in lockstep with every SDK version.
3. `POST /api/chat` (`src/app/api/chat/route.ts`) loads the thread + bot,
   builds a `ToolLoopAgent` for that bot (`src/lib/ai/agent.ts`), validates
   the incoming message against the bot's tool schemas
   (`validateUIMessages`), and streams the response back with
   `createAgentUIStreamResponse`. `onEnd` persists the full updated message
   array back to the thread row — so a page refresh mid-stream, or the
   client disconnecting, doesn't lose state.
4. The client (`src/components/chat/Chat.tsx`) uses `useChat` with
   `DefaultChatTransport`, sending only the latest message plus the thread
   id on each turn (the server re-loads history from Postgres).

## Tool approvals

`src/lib/ai/tools/index.ts` maintains one map, `SENSITIVE_TOOLS`, of which
tool keys require `'user-approval'` before they run — currently just
`sendEmail`, standing in for "any tool with a real external effect." The
agent is built with `toolApproval` set from that map and
`experimental_toolApprovalSecret` set from `TOOL_APPROVAL_SECRET`, which
HMAC-signs approval requests so a client can't forge an "approved" response
for a tool call the server never issued (see
[Tool Approvals → Security Considerations](https://ai-sdk.dev/docs/agents/tool-approvals#security-considerations)).
When the model calls a gated tool, the stream emits a `tool-approval-request`
part instead of running it; `ToolPart.tsx` renders Approve/Deny buttons, and
`addToolApprovalResponse` sends the decision back on the next turn.

## Memory

`memories` is a flat per-bot key/value table. The `remember` tool
(`src/lib/ai/tools/memory.ts`) writes to it; `buildAgentForBot` reads the
whole table and folds it into the system instructions on every run. This is
intentionally the simplest possible version of "demonstrate a workflow once,
the bot learns it" — no embeddings, no retrieval, no decay. It's enough to
prove the shape; a real memory system is a roadmap item.

## Why some things are typed loosely

`src/app/api/chat/route.ts` has two narrow, commented `as any` casts where a
per-bot tool set (assembled dynamically from `agents.tools`, a DB-driven
array) meets the AI SDK's generics, which are designed around a single
statically-known agent per route. Every other file in this project is typed
strictly (`strict: true`, `noUncheckedIndexedAccess: true` in
`tsconfig.json`); this is a deliberate, localized exception, not a shortcut
taken under time pressure elsewhere. Runtime correctness at that boundary is
still enforced by `validateUIMessages` and each tool's zod schema on every
request.
