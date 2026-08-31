import type { CatalogRuntime, CatalogVerificationStatus } from '@/lib/db/schema';

const RUNTIME_LABELS: Record<CatalogRuntime, string> = {
  mcp: 'MCP',
  'claude-code': 'Claude Code',
  'grok-build': 'grok-build',
  opencode: 'opencode',
};

export function RuntimeBadge({ runtime }: { runtime: CatalogRuntime }) {
  return (
    <span className="rounded-full border border-border bg-surface-alt px-2.5 py-0.5 text-xs text-foreground">
      {RUNTIME_LABELS[runtime]}
    </span>
  );
}

const VERIFICATION_STYLES: Record<CatalogVerificationStatus, string> = {
  unverified: 'text-muted border-border',
  verified: 'text-accent border-accent/50',
  flagged: 'text-danger border-danger/50',
};

const VERIFICATION_LABELS: Record<CatalogVerificationStatus, string> = {
  unverified: 'Unverified',
  verified: 'Verified',
  flagged: 'Flagged',
};

export function VerificationBadge({ status }: { status: CatalogVerificationStatus }) {
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs ${VERIFICATION_STYLES[status]}`}>
      {VERIFICATION_LABELS[status]}
    </span>
  );
}
