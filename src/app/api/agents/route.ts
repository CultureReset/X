import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { AVAILABLE_TOOLS, PROVIDERS, agents } from '@/lib/db/schema';

const createSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).default(''),
  instructions: z.string().min(1).max(8_000),
  provider: z.enum(PROVIDERS),
  model: z.string().min(1),
  tools: z.array(z.enum(AVAILABLE_TOOLS)).default([]),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await db
    .select()
    .from(agents)
    .where(eq(agents.ownerId, session.userId))
    .orderBy(desc(agents.createdAt));

  return NextResponse.json({ agents: rows });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
  }

  const [bot] = await db
    .insert(agents)
    .values({ ...parsed.data, ownerId: session.userId })
    .returning();

  return NextResponse.json({ agent: bot }, { status: 201 });
}
