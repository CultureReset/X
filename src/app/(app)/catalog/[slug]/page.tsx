import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';

import { VerificationBadge } from '@/components/catalog/Badges';
import { EntryOwnerControls } from '@/components/catalog/EntryOwnerControls';
import { InstallSnippetBlock } from '@/components/catalog/InstallSnippetBlock';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { catalogEntries, catalogRuntimeTargets } from '@/lib/db/schema';

export default async function CatalogEntryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [entry] = await db.select().from(catalogEntries).where(eq(catalogEntries.slug, slug));
  if (!entry) notFound();

  const session = await getSession();
  const isOwner = entry.submittedBy === session?.userId;
  if (!entry.published && !isOwner) notFound();

  const targets = await db.select().from(catalogRuntimeTargets).where(eq(catalogRuntimeTargets.entryId, entry.id));

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold">{entry.name}</h1>
          <VerificationBadge status={entry.verificationStatus} />
          {!entry.published && (
            <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">Unpublished</span>
          )}
        </div>
        <p className="mt-2 text-sm text-foreground">{entry.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
          <span className="capitalize">{entry.category}</span>
          {entry.homepage && (
            <a href={entry.homepage} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              Homepage
            </a>
          )}
          {entry.keywords.length > 0 && <span>{entry.keywords.join(', ')}</span>}
        </div>
      </div>

      {entry.verificationStatus === 'unverified' && (
        <p className="rounded-lg border border-border bg-surface-alt px-3 py-2 text-xs text-muted">
          This listing hasn&apos;t been reviewed — it&apos;s self-published, same as anyone can do. Treat it like
          installing software from an unknown source until it carries a Verified badge.
        </p>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Install</h2>
        <div className="space-y-3">
          {targets.map((target) => (
            <InstallSnippetBlock key={target.id} target={target} />
          ))}
        </div>
      </section>

      {isOwner && <EntryOwnerControls slug={entry.slug} published={entry.published} />}
    </div>
  );
}
