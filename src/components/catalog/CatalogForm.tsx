'use client';

import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import {
  CATALOG_CATEGORIES,
  CATALOG_RUNTIMES,
  CATALOG_SOURCE_TYPES,
  type CatalogCategory,
  type CatalogRuntime,
  type CatalogSourceType,
} from '@/lib/db/schema';

export type RuntimeTargetFormValue = {
  runtime: CatalogRuntime;
  sourceType: CatalogSourceType;
  sourceUrl: string;
  sourceRef: string;
  notes: string;
};

export type CatalogFormValues = {
  name: string;
  description: string;
  category: CatalogCategory;
  keywords: string;
  homepage: string;
  runtimeTargets: RuntimeTargetFormValue[];
};

const emptyTarget: RuntimeTargetFormValue = {
  runtime: 'mcp',
  sourceType: 'npm',
  sourceUrl: '',
  sourceRef: '',
  notes: '',
};

export function CatalogForm({
  initialValues,
  submitLabel,
  onSubmit,
}: {
  initialValues?: Partial<CatalogFormValues>;
  submitLabel: string;
  onSubmit: (values: CatalogFormValues) => Promise<void>;
}) {
  const [values, setValues] = useState<CatalogFormValues>({
    name: initialValues?.name ?? '',
    description: initialValues?.description ?? '',
    category: initialValues?.category ?? 'other',
    keywords: initialValues?.keywords ?? '',
    homepage: initialValues?.homepage ?? '',
    runtimeTargets: initialValues?.runtimeTargets?.length ? initialValues.runtimeTargets : [{ ...emptyTarget }],
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function updateTarget(index: number, patch: Partial<RuntimeTargetFormValue>) {
    setValues((v) => ({
      ...v,
      runtimeTargets: v.runtimeTargets.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    }));
  }

  function addTarget() {
    setValues((v) => ({ ...v, runtimeTargets: [...v.runtimeTargets, { ...emptyTarget }] }));
  }

  function removeTarget(index: number) {
    setValues((v) => ({ ...v, runtimeTargets: v.runtimeTargets.filter((_, i) => i !== index) }));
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
        <Input required value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} />
      </Field>

      <Field label="Description">
        <Textarea
          required
          rows={3}
          value={values.description}
          onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Category">
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            value={values.category}
            onChange={(e) => setValues((v) => ({ ...v, category: e.target.value as CatalogCategory }))}
          >
            {CATALOG_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Homepage (optional)">
          <Input
            type="url"
            value={values.homepage}
            onChange={(e) => setValues((v) => ({ ...v, homepage: e.target.value }))}
            placeholder="https://..."
          />
        </Field>
      </div>

      <Field label="Keywords (comma-separated)">
        <Input
          value={values.keywords}
          onChange={(e) => setValues((v) => ({ ...v, keywords: e.target.value }))}
          placeholder="deploy, vercel, hosting"
        />
      </Field>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-medium">Runtime targets</p>
          <button type="button" onClick={addTarget} className="text-xs text-accent hover:underline">
            + Add another runtime
          </button>
        </div>
        <div className="space-y-3">
          {values.runtimeTargets.map((target, index) => (
            <div key={index} className="space-y-3 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <div className="grid flex-1 grid-cols-2 gap-3">
                  <select
                    className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                    value={target.runtime}
                    onChange={(e) => updateTarget(index, { runtime: e.target.value as CatalogRuntime })}
                  >
                    {CATALOG_RUNTIMES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <select
                    className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                    value={target.sourceType}
                    onChange={(e) => updateTarget(index, { sourceType: e.target.value as CatalogSourceType })}
                  >
                    {CATALOG_SOURCE_TYPES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                {values.runtimeTargets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTarget(index)}
                    className="ml-3 text-xs text-muted hover:text-danger"
                  >
                    Remove
                  </button>
                )}
              </div>
              <Input
                required
                value={target.sourceUrl}
                onChange={(e) => updateTarget(index, { sourceUrl: e.target.value })}
                placeholder={
                  target.sourceType === 'npm'
                    ? '@scope/package-name'
                    : target.sourceType === 'git'
                      ? 'https://github.com/owner/repo'
                      : 'https://example.com/mcp'
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  value={target.sourceRef}
                  onChange={(e) => updateTarget(index, { sourceRef: e.target.value })}
                  placeholder="ref / version (optional)"
                />
                <Input
                  value={target.notes}
                  onChange={(e) => updateTarget(index, { notes: e.target.value })}
                  placeholder="Notes (optional)"
                />
              </div>
            </div>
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
