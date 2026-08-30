import { and, desc, eq } from 'drizzle-orm';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { EditAgentPanel } from '@/components/agents/EditAgentPanel';
import { MemoryList } from '@/components/agents/MemoryList';
import { NewThreadButton } from '@/components/agents/NewThreadButton';
import { PROVIDER_LABELS } from '@/lib/ai/models';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { agents, memories, threads } from '@/lib/db/schema';

export default async function AgentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) notFound();

  const { id } = await params;
  const [bot] = await db
    .select()
    .from(agents)
    .where(and(eq(agents.id, id), eq(agents.ownerId, session.userId)));
  if (!bot) notFound();

  const [threadRows, memoryRows] = await Promise.all([
    db.select().from(threads).where(and(eq(threads.agentId, id), eq(threads.ownerId, session.userId))).orderBy(desc(threads.updatedAt)),
    db.select().from(memories).where(eq(memories.agentId, id)),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{bot.name}</h1>
          <p className="mt-1 text-sm text-muted">{bot.description || 'No description.'}</p>
          <p className="mt-2 text-xs text-muted">
            {PROVIDER_LABELS[bot.provider]} · {bot.model} · tools: {bot.tools.length ? bot.tools.join(', ') : 'none'}
          </p>
        </div>
        <NewThreadButton agentId={bot.id} />
      </div>

      <EditAgentPanel agentId={bot.id} initialValues={bot} />

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Threads</h2>
        {threadRows.length === 0 ? (
          <p className="text-sm text-muted">No conversations yet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {threadRows.map((thread) => (
              <li key={thread.id}>
                <Link href={`/chat/${thread.id}`} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-surface-alt">
                  <span>{thread.title}</span>
                  <span className="text-xs text-muted">{new Date(thread.updatedAt).toLocaleString()}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Memory</h2>
        <MemoryList agentId={bot.id} memories={memoryRows} />
      </section>
    </div>
  );
}
