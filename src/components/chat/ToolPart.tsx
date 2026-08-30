import type { DynamicToolUIPart, ToolUIPart } from 'ai';

import { Button } from '@/components/ui/Button';

type AnyToolPart = ToolUIPart | DynamicToolUIPart;

function toolNameOf(part: AnyToolPart): string {
  return part.type === 'dynamic-tool' ? part.toolName : part.type.replace(/^tool-/, '');
}

export function ToolPart({
  part,
  onApprove,
}: {
  part: AnyToolPart;
  onApprove: (approvalId: string, approved: boolean) => void;
}) {
  const name = toolNameOf(part);

  return (
    <div className="rounded-lg border border-border bg-surface-alt p-3 text-xs">
      <p className="font-mono font-semibold text-muted">{name}</p>

      {'input' in part && part.input !== undefined && (
        <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-muted">{JSON.stringify(part.input, null, 2)}</pre>
      )}

      {part.state === 'approval-requested' && !part.approval.isAutomatic && (
        <div className="mt-2 space-y-2 rounded-md border border-accent/40 bg-accent/10 p-2">
          <p className="text-foreground">
            {part.approval.requestReason ?? `${name} wants to run. Approve it?`}
          </p>
          <div className="flex gap-2">
            <Button className="px-3 py-1 text-xs" onClick={() => onApprove(part.approval.id, true)}>
              Approve
            </Button>
            <Button
              variant="secondary"
              className="px-3 py-1 text-xs"
              onClick={() => onApprove(part.approval.id, false)}
            >
              Deny
            </Button>
          </div>
        </div>
      )}

      {part.state === 'output-denied' && <p className="mt-1 text-danger">Denied by user.</p>}

      {part.state === 'output-available' && (
        <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-foreground">
          {JSON.stringify(part.output, null, 2)}
        </pre>
      )}

      {part.state === 'output-error' && <p className="mt-1 text-danger">{part.errorText}</p>}
    </div>
  );
}
