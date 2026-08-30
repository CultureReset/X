import { tool } from 'ai';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/lib/db';
import { memories } from '@/lib/db/schema';

export function buildRememberTool(agentId: string) {
  return tool({
    description:
      'Save a fact, preference, or workflow detail so this bot remembers it in future conversations. ' +
      'Use this whenever the user states a preference or shows you how they want something done.',
    inputSchema: z.object({
      key: z.string().min(1).describe('Short label for the memory, e.g. "preferred-tone".'),
      value: z.string().min(1).describe('The fact or instruction to remember.'),
    }),
    execute: async ({ key, value }) => {
      await db
        .insert(memories)
        .values({ agentId, key, value })
        .onConflictDoUpdate({
          target: [memories.agentId, memories.key],
          set: { value, updatedAt: new Date() },
        });
      return { saved: true, key };
    },
  });
}

export async function loadMemorySnapshot(agentId: string): Promise<string> {
  const rows = await db.select().from(memories).where(eq(memories.agentId, agentId));
  if (rows.length === 0) return '';

  return [
    'Long-term memory (facts and preferences learned from prior conversations):',
    ...rows.map((row) => `- ${row.key}: ${row.value}`),
  ].join('\n');
}

export async function deleteMemory(agentId: string, key: string): Promise<void> {
  await db.delete(memories).where(and(eq(memories.agentId, agentId), eq(memories.key, key)));
}
