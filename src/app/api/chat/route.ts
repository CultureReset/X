import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { createAgentUIStreamResponse, generateId, validateUIMessages, type UIMessage } from 'ai';
import { z } from 'zod';

import { getSession } from '@/lib/auth/session';
import { buildAgentForBot } from '@/lib/ai/agent';
import { isProviderConfigured } from '@/lib/ai/models';
import { buildToolSet } from '@/lib/ai/tools';
import { db } from '@/lib/db';
import { agents, threads } from '@/lib/db/schema';

const bodySchema = z.object({
  threadId: z.string().uuid(),
  message: z.custom<UIMessage>((value) => typeof value === 'object' && value !== null),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  const { threadId, message } = parsed.data;

  const [row] = await db
    .select({ thread: threads, bot: agents })
    .from(threads)
    .innerJoin(agents, eq(threads.agentId, agents.id))
    .where(and(eq(threads.id, threadId), eq(threads.ownerId, session.userId)));

  if (!row) return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
  const { thread, bot } = row;

  if (!isProviderConfigured(bot.provider)) {
    return NextResponse.json(
      { error: `This bot's provider ("${bot.provider}") has no API key configured on the server.` },
      { status: 409 },
    );
  }

  const agent = await buildAgentForBot(bot);

  // Tool sets are assembled per-bot at request time (see buildToolSet), so
  // their concrete key/schema shape isn't knowable at compile time the way
  // the AI SDK's generics expect for a statically-defined agent. The casts
  // below are a deliberate, narrow escape from that mismatch; correctness is
  // still enforced at runtime by validateUIMessages/zod on every request.
  const validatedMessages = await validateUIMessages({
    messages: [...thread.messages, message],
    tools: buildToolSet(bot.id, bot.tools) as any,
  });

  return createAgentUIStreamResponse({
    agent,
    uiMessages: validatedMessages,
    originalMessages: validatedMessages as any,
    generateMessageId: () => generateId(),
    onEnd: async ({ messages }) => {
      await db
        .update(threads)
        .set({
          messages,
          updatedAt: new Date(),
          title: thread.title === 'New thread' ? deriveTitle(message) : thread.title,
        })
        .where(eq(threads.id, threadId));
    },
  });
}

function deriveTitle(message: UIMessage): string {
  const text = message.parts
    .map((part) => (part.type === 'text' ? part.text : ''))
    .join(' ')
    .trim();
  if (!text) return 'New thread';
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
}
