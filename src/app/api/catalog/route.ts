import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { slugify } from '@/lib/catalog/slug';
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

const createSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(2000),
  category: z.enum(CATALOG_CATEGORIES).default('other'),
  keywords: z.array(z.string().min(1).max(40)).max(20).default([]),
  homepage: z.string().url().max(500).optional().or(z.literal('')),
  runtimeTargets: z.array(runtimeTargetSchema).min(1, 'Add at least one runtime target.'),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get('q')?.trim();
  const category = url.searchParams.get('category');
  const runtime = url.searchParams.get('runtime');
  const mine = url.searchParams.get('mine') === '1';

  const session = await getSession();

  const conditions = [];
  if (mine) {
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    conditions.push(eq(catalogEntries.submittedBy, session.userId));
  } else {
    conditions.push(eq(catalogEntries.published, true));
  }
  if (category) conditions.push(eq(catalogEntries.category, category as (typeof CATALOG_CATEGORIES)[number]));
  if (q) conditions.push(or(ilike(catalogEntries.name, `%${q}%`), ilike(catalogEntries.description, `%${q}%`)));

  const rows = await db
    .select()
    .from(catalogEntries)
    .where(and(...conditions))
    .orderBy(desc(catalogEntries.createdAt));

  const targets = await db.select().from(catalogRuntimeTargets);
  const targetsByEntry = new Map<string, typeof targets>();
  for (const target of targets) {
    const list = targetsByEntry.get(target.entryId) ?? [];
    list.push(target);
    targetsByEntry.set(target.entryId, list);
  }

  const entries = rows
    .map((row) => ({ ...row, runtimeTargets: targetsByEntry.get(row.id) ?? [] }))
    .filter((row) => !runtime || row.runtimeTargets.some((t) => t.runtime === runtime));

  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
  }
  const { runtimeTargets, homepage, ...values } = parsed.data;

  const base = slugify(values.name) || 'entry';
  let slug = base;
  for (let attempt = 0; attempt < 20; attempt++) {
    const [existing] = await db.select({ id: catalogEntries.id }).from(catalogEntries).where(eq(catalogEntries.slug, slug));
    if (!existing) break;
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const [entry] = await db
    .insert(catalogEntries)
    .values({ ...values, homepage: homepage || null, slug, submittedBy: session.userId })
    .returning();

  if (!entry) return NextResponse.json({ error: 'Failed to create entry.' }, { status: 500 });

  const insertedTargets = await db
    .insert(catalogRuntimeTargets)
    .values(runtimeTargets.map((t) => ({ ...t, entryId: entry.id })))
    .returning();

  return NextResponse.json({ entry: { ...entry, runtimeTargets: insertedTargets } }, { status: 201 });
}
