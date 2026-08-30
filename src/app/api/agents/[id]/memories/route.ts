import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { deleteMemory } from '@/lib/ai/tools';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { agents } from '@/lib/db/schema';

const deleteSchema = z.object({ key: z.string().min(1) });

async function assertOwnsBot(id: string, ownerId: string) {
  const [bot] = await db
    .select({ id: agents.id })
    .from(agents)
    .where(and(eq(agents.id, id), eq(agents.ownerId, ownerId)));
  return Boolean(bot);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  if (!(await assertOwnsBot(id, session.userId))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const parsed = deleteSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

  await deleteMemory(id, parsed.data.key);
  return NextResponse.json({ ok: true });
}
