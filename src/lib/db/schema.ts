import type { UIMessage } from 'ai';
import {
  boolean,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const PROVIDERS = ['anthropic', 'openai', 'xai'] as const;
export type Provider = (typeof PROVIDERS)[number];

// Tool keys a bot can be granted access to. Kept as a plain string list
// (rather than a foreign-keyed table) so new tools can be registered in
// code without a migration.
export const AVAILABLE_TOOLS = [
  'webSearch',
  'fetchUrl',
  'remember',
  'sendEmail',
] as const;
export type ToolKey = (typeof AVAILABLE_TOOLS)[number];

export const agents = pgTable('agents', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: uuid('owner_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  instructions: text('instructions').notNull(),
  provider: text('provider').$type<Provider>().notNull().default('anthropic'),
  model: text('model').notNull(),
  tools: jsonb('tools').$type<ToolKey[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// UIMessage[] is stored verbatim as JSONB, mirroring the AI SDK's
// recommended persistence model (see docs/ARCHITECTURE.md). This keeps
// tool-call/approval state, message parts, and ordering exactly as the
// SDK produced them without a lossy relational re-encoding.
export const threads = pgTable('threads', {
  id: uuid('id').primaryKey().defaultRandom(),
  agentId: uuid('agent_id')
    .notNull()
    .references(() => agents.id, { onDelete: 'cascade' }),
  ownerId: uuid('owner_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull().default('New thread'),
  archived: boolean('archived').notNull().default(false),
  messages: jsonb('messages').$type<UIMessage[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Simple long-term key/value memory per bot, written by the `remember`
// tool and folded back into the system prompt on every run. This is the
// MVP stand-in for "demonstrate a workflow once, the bot learns it."
export const memories = pgTable(
  'memories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    agentId: uuid('agent_id')
      .notNull()
      .references(() => agents.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    value: text('value').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('memories_agent_key_idx').on(table.agentId, table.key)],
);

// --- Catalog: a runtime-neutral directory of tools/plugins -----------------
//
// The point of the catalog is to not be another vendor-locked plugin store:
// one entry can list install targets for several *different* agent runtimes
// (a raw MCP server, a grok-build plugin bundle, a Claude Code plugin, ...),
// so browsing here isn't tied to which agent you happen to run. See
// docs/CATALOG.md.

export const CATALOG_CATEGORIES = [
  'development',
  'deployment',
  'productivity',
  'data',
  'communication',
  'search',
  'monitoring',
  'finance',
  'other',
] as const;
export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number];

// The agent runtimes/ecosystems an entry can declare an install target for.
// 'mcp' is the baseline every entry should be able to offer, since it's the
// one format that already works across most of the others unmodified.
export const CATALOG_RUNTIMES = ['mcp', 'claude-code', 'grok-build', 'opencode'] as const;
export type CatalogRuntime = (typeof CATALOG_RUNTIMES)[number];

// How to fetch/run a given runtime target — drives which install snippet
// gets generated (see lib/catalog/install-snippet.ts).
export const CATALOG_SOURCE_TYPES = ['git', 'npm', 'http'] as const;
export type CatalogSourceType = (typeof CATALOG_SOURCE_TYPES)[number];

// No moderation queue exists yet (no reviewer role in this schema), so
// publishing is self-serve like npm: `published` is just owner-controlled
// visibility, not a claim of vetting. `verificationStatus` is the separate,
// deliberately-not-self-service field reserved for an actual trust/scanning
// pass later — see docs/ROADMAP.md. It defaults to 'unverified' and nothing
// in this codebase currently sets it to 'verified'.
export const CATALOG_VERIFICATION_STATUSES = ['unverified', 'verified', 'flagged'] as const;
export type CatalogVerificationStatus = (typeof CATALOG_VERIFICATION_STATUSES)[number];

export const catalogEntries = pgTable('catalog_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  category: text('category').$type<CatalogCategory>().notNull().default('other'),
  keywords: jsonb('keywords').$type<string[]>().notNull().default([]),
  homepage: text('homepage'),
  submittedBy: uuid('submitted_by')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  published: boolean('published').notNull().default(true),
  verificationStatus: text('verification_status')
    .$type<CatalogVerificationStatus>()
    .notNull()
    .default('unverified'),
  verificationNotes: text('verification_notes').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// One row per runtime an entry supports. Separate from catalogEntries (as
// opposed to a jsonb map) so "show me everything that works with grok-build"
// is a plain indexed query, not a jsonb scan.
export const catalogRuntimeTargets = pgTable(
  'catalog_runtime_targets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entryId: uuid('entry_id')
      .notNull()
      .references(() => catalogEntries.id, { onDelete: 'cascade' }),
    runtime: text('runtime').$type<CatalogRuntime>().notNull(),
    sourceType: text('source_type').$type<CatalogSourceType>().notNull(),
    // A git URL, an npm package name, or an http(s) MCP endpoint,
    // depending on sourceType.
    sourceUrl: text('source_url').notNull(),
    // Git ref/sha or npm version. Optional — omitted means "latest".
    sourceRef: text('source_ref'),
    notes: text('notes').notNull().default(''),
  },
  (table) => [uniqueIndex('catalog_runtime_targets_entry_runtime_idx').on(table.entryId, table.runtime)],
);
