import { desc, eq } from 'drizzle-orm';
import Link from 'next/link';

import { PROVIDER_LABELS } from '@/lib/ai/models';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { agents } from '@/lib/db/schema';

export default async function DashboardPage() {
  const session = await getSession();
  const bots = session
    ? await db.select().from(agents).where(eq(agents.ownerId, session.userId)).orderBy(desc(agents.createdAt))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Your bots</h1>
          <p className="mt-1 text-sm text-muted">Each bot is a persona with its own model, tools, and memory.</p>
        </div>
        <Link
          href="/agents/new"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
        >
          New bot
        </Link>
      </div>

      {bots.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted">
          You don&apos;t have any bots yet.{' '}
          <Link href="/agents/new" className="text-accent hover:underline">
            Create your first one
          </Link>
          .
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {bots.map((bot) => (
            <Link
              key={bot.id}
              href={`/agents/${bot.id}`}
              className="rounded-xl border border-border bg-surface p-5 transition hover:border-muted"
            >
              <h2 className="font-medium">{bot.name}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{bot.description || 'No description.'}</p>
              <p className="mt-3 text-xs text-muted">
                {PROVIDER_LABELS[bot.provider]} · {bot.model}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
