import { and, desc, eq, ilike, or } from 'drizzle-orm';
import Link from 'next/link';

import { RuntimeBadge, VerificationBadge } from '@/components/catalog/Badges';
import { db } from '@/lib/db';
import {
  CATALOG_CATEGORIES,
  CATALOG_RUNTIMES,
  catalogEntries,
  catalogRuntimeTargets,
  type CatalogCategory,
  type CatalogRuntime,
} from '@/lib/db/schema';

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; runtime?: string }>;
}) {
  const { q, category, runtime } = await searchParams;

  const conditions = [eq(catalogEntries.published, true)];
  if (category) conditions.push(eq(catalogEntries.category, category as CatalogCategory));
  if (q) conditions.push(or(ilike(catalogEntries.name, `%${q}%`), ilike(catalogEntries.description, `%${q}%`))!);

  const rows = await db
    .select()
    .from(catalogEntries)
    .where(and(...conditions))
    .orderBy(desc(catalogEntries.createdAt));

  const targets = await db.select().from(catalogRuntimeTargets);
  const targetsByEntry = new Map<string, typeof targets>();
  for (const t of targets) targetsByEntry.set(t.entryId, [...(targetsByEntry.get(t.entryId) ?? []), t]);

  const entries = rows
    .map((row) => ({ ...row, runtimeTargets: targetsByEntry.get(row.id) ?? [] }))
    .filter((row) => !runtime || row.runtimeTargets.some((t) => t.runtime === runtime));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Catalog</h1>
          <p className="mt-1 text-sm text-muted">
            Tools and plugins, indexed once and installable into whichever runtime you actually use.
          </p>
        </div>
        <Link href="/catalog/submit" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90">
          Submit
        </Link>
      </div>

      <form className="flex flex-wrap items-center gap-3" action="/catalog">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search…"
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        />
        <select name="category" defaultValue={category ?? ''} className="rounded-lg border border-border bg-surface px-3 py-2 text-sm">
          <option value="">All categories</option>
          {CATALOG_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select name="runtime" defaultValue={runtime ?? ''} className="rounded-lg border border-border bg-surface px-3 py-2 text-sm">
          <option value="">Any runtime</option>
          {CATALOG_RUNTIMES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-lg border border-border px-3 py-2 text-sm hover:border-muted">
          Filter
        </button>
      </form>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted">
          Nothing here yet.{' '}
          <Link href="/catalog/submit" className="text-accent hover:underline">
            Submit the first entry
          </Link>
          .
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {entries.map((entry) => (
            <Link
              key={entry.id}
              href={`/catalog/${entry.slug}`}
              className="rounded-xl border border-border bg-surface p-5 transition hover:border-muted"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-medium">{entry.name}</h2>
                <VerificationBadge status={entry.verificationStatus} />
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{entry.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(Array.from(new Set(entry.runtimeTargets.map((t) => t.runtime))) as CatalogRuntime[]).map((r) => (
                  <RuntimeBadge key={r} runtime={r} />
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
