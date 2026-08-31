'use client';

import { useRouter } from 'next/navigation';

import { CatalogForm, type CatalogFormValues } from '@/components/catalog/CatalogForm';

export default function SubmitCatalogEntryPage() {
  const router = useRouter();

  async function handleSubmit(values: CatalogFormValues) {
    const response = await fetch('/api/catalog', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...values,
        keywords: values.keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
        runtimeTargets: values.runtimeTargets.map((t) => ({ ...t, sourceRef: t.sourceRef || undefined })),
      }),
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? 'Failed to submit entry.');
    }

    const { entry } = (await response.json()) as { entry: { slug: string } };
    router.push(`/catalog/${entry.slug}`);
  }

  return (
    <div className="max-w-xl">
      <h1 className="mb-1 text-2xl font-semibold">Submit to the catalog</h1>
      <p className="mb-6 text-sm text-muted">
        List a real MCP server, grok-build plugin, or Claude Code plugin — with at least one working install target.
        Publishing is self-serve; it starts unverified.
      </p>
      <CatalogForm submitLabel="Submit" onSubmit={handleSubmit} />
    </div>
  );
}
