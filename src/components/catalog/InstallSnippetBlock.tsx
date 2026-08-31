'use client';

import { useState } from 'react';

import { RuntimeBadge } from '@/components/catalog/Badges';
import { buildInstallSnippet, type RuntimeTargetInput } from '@/lib/catalog/install-snippet';

export function InstallSnippetBlock({ target }: { target: RuntimeTargetInput }) {
  const [copied, setCopied] = useState(false);
  const snippet = buildInstallSnippet(target);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be denied by the browser; the code is still selectable.
    }
  }

  return (
    <div className="rounded-lg border border-border bg-surface-alt p-4">
      <div className="mb-2 flex items-center justify-between">
        <RuntimeBadge runtime={target.runtime} />
        <button onClick={handleCopy} className="text-xs text-muted hover:text-foreground">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-foreground">{snippet.code}</pre>
      {snippet.caveat && <p className="mt-2 text-xs text-muted">{snippet.caveat}</p>}
    </div>
  );
}
