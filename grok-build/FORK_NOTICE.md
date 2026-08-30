# Fork notice

This directory is a fork of [`xai-org/grok-build`](https://github.com/xai-org/grok-build)
("Grok Build" / the `grok` CLI), SpaceXAI's terminal-based AI coding agent.

- **Forked from commit:** see [`SOURCE_REV`](SOURCE_REV) — that file, as
  shipped by xAI, records the upstream monorepo commit this tree was synced
  from. This fork's import commit corresponds to
  `xai-org/grok-build@d5a0335a47221e8c9519936cb693e9b6450227ec`.
- **License:** Apache License, Version 2.0 — see [`LICENSE`](LICENSE) (first-party
  code) and [`THIRD-PARTY-NOTICES`](THIRD-PARTY-NOTICES) /
  [`crates/codegen/xai-grok-tools/THIRD_PARTY_NOTICES.md`](crates/codegen/xai-grok-tools/THIRD_PARTY_NOTICES.md)
  (vendored/third-party code, including in-tree ports of openai/codex and
  sst/opencode tool implementations). Nothing in this fork removes or alters
  those notices — do not delete them.
- **Changes from upstream:** none yet. This is a clean import at the commit
  above; no first-party source has been modified.
- **Upstream contribution policy:** upstream's `CONTRIBUTING.md` states
  external contributions are not accepted — this fork exists to be modified
  independently, not to send changes back.

## Why this exists

Pulled in per user request to build a personal/self-hosted coding-agent and
automation-plugin platform on top of a real, working implementation instead
of building an equivalent from scratch. Apache-2.0 permits this: modification,
rebranding, and redistribution are all allowed as long as the license text,
copyright notices, and a statement of changes are preserved (Apache-2.0 §4).

## Building

See the upstream [`README.md`](README.md) for build requirements (Rust
toolchain pinned by `rust-toolchain.toml`, [DotSlash](https://dotslash-cli.com)
for hermetic tools under `bin/`, `protoc`). Those requirements are unchanged
in this fork.
