'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AgentForm, type AgentFormValues } from '@/components/agents/AgentForm';
import { Button } from '@/components/ui/Button';

export function EditAgentPanel({ agentId, initialValues }: { agentId: string; initialValues: AgentFormValues }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  async function handleSubmit(values: AgentFormValues) {
    const response = await fetch(`/api/agents/${agentId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? 'Failed to save changes.');
    }
    setEditing(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm('Delete this bot and all of its chat threads? This cannot be undone.')) return;
    const response = await fetch(`/api/agents/${agentId}`, { method: 'DELETE' });
    if (response.ok) router.push('/dashboard');
  }

  if (!editing) {
    return (
      <div className="flex gap-3">
        <Button variant="secondary" onClick={() => setEditing(true)}>
          Edit settings
        </Button>
        <Button variant="danger" onClick={handleDelete}>
          Delete bot
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <AgentForm initialValues={initialValues} submitLabel="Save changes" onSubmit={handleSubmit} />
      <button className="mt-3 text-sm text-muted hover:text-foreground" onClick={() => setEditing(false)}>
        Cancel
      </button>
    </div>
  );
}
