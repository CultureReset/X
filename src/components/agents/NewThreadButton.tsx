'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';

export function NewThreadButton({ agentId }: { agentId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    const response = await fetch(`/api/agents/${agentId}/threads`, { method: 'POST' });
    if (!response.ok) {
      setLoading(false);
      return;
    }
    const { thread } = (await response.json()) as { thread: { id: string } };
    router.push(`/chat/${thread.id}`);
  }

  return (
    <Button onClick={handleClick} disabled={loading}>
      {loading ? 'Starting…' : 'New chat'}
    </Button>
  );
}
