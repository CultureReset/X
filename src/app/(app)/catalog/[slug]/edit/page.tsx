import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';

import { EditCatalogEntryForm } from '@/components/catalog/EditCatalogEntryForm';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { catalogEntries, catalogRuntimeTargets } from '@/lib/db/schema';

export default async function EditCatalogEntryPage({ params }: { params: Promise<{ slug: string }> }) {
  const session = await getSession();
  if (!session) notFound();

  const { slug } = await params;
  const [entry] = await db.select().from(catalogEntries).where(eq(catalogEntries.slug, slug));
  if (!entry || entry.submittedBy !== session.userId) notFound();

  const targets = await db.select().from(catalogRuntimeTargets).where(eq(catalogRuntimeTargets.entryId, entry.id));

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-2xl font-semibold">Edit {entry.name}</h1>
      <EditCatalogEntryForm
        slug={entry.slug}
        initialValues={{
          name: entry.name,
          description: entry.description,
          category: entry.category,
          keywords: entry.keywords.join(', '),
          homepage: entry.homepage ?? '',
          runtimeTargets: targets.map((t) => ({
            runtime: t.runtime,
            sourceType: t.sourceType,
            sourceUrl: t.sourceUrl,
            sourceRef: t.sourceRef ?? '',
            notes: t.notes,
          })),
        }}
      />
    </div>
  );
}
