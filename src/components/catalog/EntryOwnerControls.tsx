'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';

export function EntryOwnerControls({ slug, published }: { slug: string; published: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function togglePublished() {
    setLoading(true);
    await fetch(`/api/catalog/${slug}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ published: !published }),
    });
    router.refresh();
    setLoading(false);
  }

  async function handleDelete() {
    if (!confirm('Delete this catalog entry? This cannot be undone.')) return;
    const response = await fetch(`/api/catalog/${slug}`, { method: 'DELETE' });
    if (response.ok) router.push('/catalog');
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Link href={`/catalog/${slug}/edit`}>
        <Button variant="secondary">Edit</Button>
      </Link>
      <Button variant="secondary" onClick={togglePublished} disabled={loading}>
        {published ? 'Unpublish' : 'Publish'}
      </Button>
      <Button variant="danger" onClick={handleDelete}>
        Delete
      </Button>
    </div>
  );
}
