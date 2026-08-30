import { and, eq } from 'drizzle-orm';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Chat } from '@/components/chat/Chat';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { agents, threads } from '@/lib/db/schema';

export default async function ChatPage({ params }: { params: Promise<{ threadId: string }> }) {
  const session = await getSession();
  if (!session) notFound();

  const { threadId } = await params;
  const [row] = await db
    .select({ thread: threads, bot: agents })
    .from(threads)
    .innerJoin(agents, eq(threads.agentId, agents.id))
    .where(and(eq(threads.id, threadId), eq(threads.ownerId, session.userId)));

  if (!row) notFound();
  const { thread, bot } = row;

  return (
    <div className="-mx-6 -mt-8">
      <div className="flex items-center gap-3 border-b border-border px-6 py-3 text-sm">
        <Link href={`/agents/${bot.id}`} className="text-muted hover:text-foreground">
          ← {bot.name}
        </Link>
        <span className="text-muted">/</span>
        <span>{thread.title}</span>
      </div>
      <Chat threadId={thread.id} initialMessages={thread.messages} />
    </div>
  );
}
