import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { AVAILABLE_TOOLS, PROVIDERS, agents } from '@/lib/db/schema';

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  instructions: z.string().min(1).max(8_000).optional(),
  provider: z.enum(PROVIDERS).optional(),
  model: z.string().min(1).optional(),
  tools: z.array(z.enum(AVAILABLE_TOOLS)).optional(),
});

async function loadOwnedBot(id: string, ownerId: string) {
  const [bot] = await db
    .select()
    .from(agents)
    .where(and(eq(agents.id, id), eq(agents.ownerId, ownerId)));
  return bot;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const bot = await loadOwnedBot(id, session.userId);
  if (!bot) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({ agent: bot });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await loadOwnedBot(id, session.userId);
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
  }

  const [bot] = await db
    .update(agents)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(agents.id, id))
    .returning();

  return NextResponse.json({ agent: bot });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await loadOwnedBot(id, session.userId);
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await db.delete(agents).where(eq(agents.id, id));
  return NextResponse.json({ ok: true });
}
