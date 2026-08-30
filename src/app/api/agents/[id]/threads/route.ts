import { and, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { agents, threads } from '@/lib/db/schema';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const rows = await db
    .select()
    .from(threads)
    .where(and(eq(threads.agentId, id), eq(threads.ownerId, session.userId)))
    .orderBy(desc(threads.updatedAt));

  return NextResponse.json({ threads: rows });
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const [bot] = await db
    .select({ id: agents.id })
    .from(agents)
    .where(and(eq(agents.id, id), eq(agents.ownerId, session.userId)));
  if (!bot) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const [thread] = await db
    .insert(threads)
    .values({ agentId: id, ownerId: session.userId, messages: [] })
    .returning();

  return NextResponse.json({ thread }, { status: 201 });
}
