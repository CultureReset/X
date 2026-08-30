'use client';

import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from 'ai';
import { useChat } from '@ai-sdk/react';
import { useState, type FormEvent } from 'react';

import { MessageBubble } from '@/components/chat/MessageBubble';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';

export function Chat({ threadId, initialMessages }: { threadId: string; initialMessages: UIMessage[] }) {
  const [input, setInput] = useState('');

  const { messages, sendMessage, addToolApprovalResponse, status, error } = useChat({
    id: threadId,
    messages: initialMessages,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    transport: new DefaultChatTransport({
      api: '/api/chat',
      prepareSendMessagesRequest({ messages: allMessages, id }) {
        return { body: { threadId: id, message: allMessages[allMessages.length - 1] } };
      },
    }),
  });

  const isBusy = status === 'submitted' || status === 'streaming';

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!input.trim() || isBusy) return;
    sendMessage({ text: input });
    setInput('');
  }

  return (
    <div className="flex h-[calc(100vh-73px)] flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
        {messages.length === 0 && <p className="text-sm text-muted">Say hello to get started.</p>}
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onApprove={(approvalId, approved) => addToolApprovalResponse({ id: approvalId, approved })}
          />
        ))}
        {error && <p className="text-sm text-danger">{error.message}</p>}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-3 border-t border-border px-6 py-4">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message this bot…"
          disabled={isBusy}
          className="flex-1"
        />
        <Button type="submit" disabled={isBusy || !input.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}
