'use client';

import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { PROVIDER_LABELS, PROVIDER_MODELS } from '@/lib/ai/models';
import { AVAILABLE_TOOLS, PROVIDERS, type Provider, type ToolKey } from '@/lib/db/schema';

const TOOL_DESCRIPTIONS: Record<ToolKey, string> = {
  webSearch: 'Search the web for current information.',
  fetchUrl: 'Fetch and read a specific web page or API.',
  remember: 'Save facts and preferences for future conversations.',
  sendEmail: 'Send an email (always requires your approval before sending).',
};

export type AgentFormValues = {
  name: string;
  description: string;
  instructions: string;
  provider: Provider;
  model: string;
  tools: ToolKey[];
};

export function AgentForm({
  initialValues,
  submitLabel,
  onSubmit,
}: {
  initialValues?: Partial<AgentFormValues>;
  submitLabel: string;
  onSubmit: (values: AgentFormValues) => Promise<void>;
}) {
  const [values, setValues] = useState<AgentFormValues>({
    name: initialValues?.name ?? '',
    description: initialValues?.description ?? '',
    instructions: initialValues?.instructions ?? '',
    provider: initialValues?.provider ?? 'anthropic',
    model: initialValues?.model ?? PROVIDER_MODELS.anthropic[0],
    tools: initialValues?.tools ?? [],
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggleTool(tool: ToolKey) {
    setValues((prev) => ({
      ...prev,
      tools: prev.tools.includes(tool) ? prev.tools.filter((t) => t !== tool) : [...prev.tools, tool],
    }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Name">
        <Input
          required
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
          placeholder="Sales Research Bot"
        />
      </Field>

      <Field label="Description">
        <Input
          value={values.description}
          onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
          placeholder="What this bot is for"
        />
      </Field>

      <Field label="Instructions (system prompt)">
        <Textarea
          required
          rows={6}
          value={values.instructions}
          onChange={(e) => setValues((v) => ({ ...v, instructions: e.target.value }))}
          placeholder="You are a research assistant that..."
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Provider">
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            value={values.provider}
            onChange={(e) => {
              const provider = e.target.value as Provider;
              setValues((v) => ({ ...v, provider, model: PROVIDER_MODELS[provider][0] }));
            }}
          >
            {PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {PROVIDER_LABELS[p]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Model">
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            value={values.model}
            onChange={(e) => setValues((v) => ({ ...v, model: e.target.value }))}
          >
            {PROVIDER_MODELS[values.provider].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Tools</p>
        <div className="space-y-2">
          {AVAILABLE_TOOLS.map((tool) => (
            <label key={tool} className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={values.tools.includes(tool)}
                onChange={() => toggleTool(tool)}
              />
              <span>
                <span className="font-medium">{tool}</span>
                <span className="block text-muted">{TOOL_DESCRIPTIONS[tool]}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <Button type="submit" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </Button>
    </form>
  );
}
