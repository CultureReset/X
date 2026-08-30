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
