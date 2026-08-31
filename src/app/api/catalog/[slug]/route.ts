import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import {
  CATALOG_CATEGORIES,
  CATALOG_RUNTIMES,
  CATALOG_SOURCE_TYPES,
  catalogEntries,
  catalogRuntimeTargets,
} from '@/lib/db/schema';

const runtimeTargetSchema = z.object({
  runtime: z.enum(CATALOG_RUNTIMES),
  sourceType: z.enum(CATALOG_SOURCE_TYPES),
  sourceUrl: z.string().min(1).max(2000),
  sourceRef: z.string().max(200).optional(),
  notes: z.string().max(500).default(''),
});

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().min(1).max(2000).optional(),
  category: z.enum(CATALOG_CATEGORIES).optional(),
  keywords: z.array(z.string().min(1).max(40)).max(20).optional(),
  homepage: z.string().url().max(500).optional().or(z.literal('')),
  published: z.boolean().optional(),
  runtimeTargets: z.array(runtimeTargetSchema).min(1).optional(),
});

async function loadEntry(slug: string) {
  const [entry] = await db.select().from(catalogEntries).where(eq(catalogEntries.slug, slug));
  if (!entry) return null;
  const targets = await db.select().from(catalogRuntimeTargets).where(eq(catalogRuntimeTargets.entryId, entry.id));
  return { entry, targets };
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await loadEntry(slug);
  if (!found) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const session = await getSession();
  if (!found.entry.published && found.entry.submittedBy !== session?.userId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json({
    entry: { ...found.entry, runtimeTargets: found.targets },
    isOwner: found.entry.submittedBy === session?.userId,
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { slug } = await params;
  const found = await loadEntry(slug);
  if (!found) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (found.entry.submittedBy !== session.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
  }
  const { runtimeTargets, homepage, ...values } = parsed.data;

  const [entry] = await db
    .update(catalogEntries)
    .set({ ...values, ...(homepage !== undefined ? { homepage: homepage || null } : {}), updatedAt: new Date() })
    .where(eq(catalogEntries.id, found.entry.id))
    .returning();

  let targets = found.targets;
  if (runtimeTargets) {
    await db.delete(catalogRuntimeTargets).where(eq(catalogRuntimeTargets.entryId, found.entry.id));
    targets = await db
      .insert(catalogRuntimeTargets)
      .values(runtimeTargets.map((t) => ({ ...t, entryId: found.entry.id })))
      .returning();
  }

  return NextResponse.json({ entry: { ...entry, runtimeTargets: targets } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { slug } = await params;
  const found = await loadEntry(slug);
  if (!found) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (found.entry.submittedBy !== session.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await db.delete(catalogEntries).where(eq(catalogEntries.id, found.entry.id));
  return NextResponse.json({ ok: true });
}
