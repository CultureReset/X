'use client';

import { useRouter } from 'next/navigation';

export function MemoryList({
  agentId,
  memories,
}: {
  agentId: string;
  memories: { key: string; value: string }[];
}) {
  const router = useRouter();

  async function handleDelete(key: string) {
    await fetch(`/api/agents/${agentId}/memories`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key }),
    });
    router.refresh();
  }

  if (memories.length === 0) {
    return <p className="text-sm text-muted">Nothing learned yet — the &quot;remember&quot; tool writes here.</p>;
  }

  return (
    <ul className="space-y-2">
      {memories.map((memory) => (
        <li
          key={memory.key}
          className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 text-sm"
        >
          <div>
            <p className="font-medium">{memory.key}</p>
            <p className="text-muted">{memory.value}</p>
          </div>
          <button className="text-xs text-muted hover:text-danger" onClick={() => handleDelete(memory.key)}>
            Forget
          </button>
        </li>
      ))}
    </ul>
  );
}
