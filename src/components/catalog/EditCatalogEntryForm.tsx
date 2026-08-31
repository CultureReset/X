'use client';

import { useRouter } from 'next/navigation';

import { CatalogForm, type CatalogFormValues } from '@/components/catalog/CatalogForm';

export function EditCatalogEntryForm({ slug, initialValues }: { slug: string; initialValues: CatalogFormValues }) {
  const router = useRouter();

  async function handleSubmit(values: CatalogFormValues) {
    const response = await fetch(`/api/catalog/${slug}`, {
      method: 'PATCH',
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
      throw new Error(data.error ?? 'Failed to save changes.');
    }

    router.push(`/catalog/${slug}`);
    router.refresh();
  }

  return <CatalogForm initialValues={initialValues} submitLabel="Save changes" onSubmit={handleSubmit} />;
}
