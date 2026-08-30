import type { DynamicToolUIPart, ToolUIPart, UIMessage } from 'ai';

import { ToolPart } from '@/components/chat/ToolPart';

function isToolPart(part: UIMessage['parts'][number]): part is ToolUIPart | DynamicToolUIPart {
  return part.type === 'dynamic-tool' || part.type.startsWith('tool-');
}

export function MessageBubble({
  message,
  onApprove,
}: {
  message: UIMessage;
  onApprove: (approvalId: string, approved: boolean) => void;
}) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] space-y-2 ${isUser ? 'items-end' : 'items-start'}`}>
        {message.parts.map((part, index) => {
          if (part.type === 'text') {
            return (
              <div
                key={index}
                className={`whitespace-pre-wrap rounded-xl px-4 py-2.5 text-sm ${
                  isUser ? 'bg-accent text-accent-foreground' : 'bg-surface text-foreground'
                }`}
              >
                {part.text}
              </div>
            );
          }

          if (isToolPart(part)) {
            return <ToolPart key={index} part={part} onApprove={onApprove} />;
          }

          return null;
        })}
      </div>
    </div>
  );
}
