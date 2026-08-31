# Catalog

`/catalog` is a runtime-neutral directory of tools/plugins. The point of
"neutral": every existing plugin store found in this repo's own forks
(xAI's `grok plugin marketplace`, Claude Code's plugin marketplace) is
locked to one product — their store only helps you if you're already
running their agent. This one isn't tied to any single runtime.

## Why that's actually buildable

Underneath, most agent tools (grok-build, Claude Code, Cursor, opencode)
already speak **MCP** for "a tool an agent can call" — an MCP server built
for one works, unmodified, in the others. So the catalog isn't fighting to
unify incompatible runtimes; it's a discovery/packaging layer on top of a
protocol that's already neutral. Lock-in mostly lives one level up, in each
ecosystem's bundle format and install command — which is exactly what an
entry's `runtimeTargets` translate away.

## Data model

- `catalogEntries` (`src/lib/db/schema.ts`) — name, description, category,
  keywords, homepage, `published` (owner-controlled visibility),
  `verificationStatus`.
- `catalogRuntimeTargets` — one row per runtime an entry supports
  (`mcp` | `claude-code` | `grok-build` | `opencode`), each with a
  `sourceType` (`git` | `npm` | `http`) and a source location. An entry can
  have several — that's the whole point, one listing, several runtimes.

`src/lib/catalog/install-snippet.ts` turns a runtime target into the actual
command/config a user needs:

- `mcp` + `http` → an `.mcp.json` server block
- `mcp` + `npm` → the same, via `npx -y <package>`
- `grok-build` + `git` → `grok plugin install owner/repo --trust` (syntax
  transcribed from `grok-build`'s own `09-plugins.md`)
- `claude-code` + `git` → `/plugin marketplace add owner/repo` (pattern
  mirrors `grok-build-plugin-cc`'s README)
- `opencode` → intentionally generic. Its exact plugin-install CLI syntax
  wasn't independently verified while building this, so the snippet says
  so rather than guessing flags. Fix this once confirmed against opencode's
  own docs.

## Trust model, honestly

There's no moderation queue or reviewer role in this schema. `published` is
just owner-controlled visibility — submitting is self-serve, like npm, not
a claim of review. `verificationStatus` is the separate field for that:
it defaults to `unverified` and nothing in this codebase sets it to
`verified` yet. The unpublished-by-default alternative (a review queue
before anything is visible) was considered and rejected for v1: it would
make the catalog look empty with no team to operate it. Every entry page
says exactly this — self-published, unverified, treat accordingly — rather
than implying vetting that isn't happening. See `docs/ROADMAP.md` for what
turning `verified` into a real signal looks like.

## Where this doesn't reach yet

Nothing in BotForge itself (the bot chat app one directory up) consumes
the catalog — a bot's available tools are still the hardcoded
`AVAILABLE_TOOLS` list. "Pick any catalog entry and attach it to your bot"
isn't true yet; it's the first roadmap item.
