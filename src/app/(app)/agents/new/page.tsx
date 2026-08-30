'use client';

import { useRouter } from 'next/navigation';

import { AgentForm, type AgentFormValues } from '@/components/agents/AgentForm';

export default function NewAgentPage() {
  const router = useRouter();

  async function handleSubmit(values: AgentFormValues) {
    const response = await fetch('/api/agents', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? 'Failed to create bot.');
    }

    const { agent } = (await response.json()) as { agent: { id: string } };
    router.push(`/agents/${agent.id}`);
  }

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-2xl font-semibold">New bot</h1>
      <AgentForm submitLabel="Create bot" onSubmit={handleSubmit} />
    </div>
  );
}
