import type { ToolApprovalStatus, ToolSet } from 'ai';

import type { ToolKey } from '@/lib/db/schema';

import { sendEmail } from './email';
import { buildRememberTool } from './memory';
import { fetchUrl, webSearch } from './web';

export { loadMemorySnapshot, deleteMemory } from './memory';

// Tools that must not run without an explicit human approval, because they
// have a real external side effect (sending a message, spending money,
// touching another system). Everything not listed here executes
// automatically. This is the single place that decides what counts as
// "sensitive" for every bot.
const SENSITIVE_TOOLS: Partial<Record<ToolKey, true>> = {
  sendEmail: true,
};

export function buildToolSet(agentId: string, enabled: ToolKey[]): ToolSet {
  // Built as a loosely-typed lookup and cast at the boundary: each tool has
  // its own concrete zod input/output schema, and TypeScript can't unify
  // those heterogeneous `Tool<...>` instantiations into a single indexable
  // record. The runtime shapes are exactly `ToolSet` values regardless.
  const all = {
    webSearch,
    fetchUrl,
    remember: buildRememberTool(agentId),
    sendEmail,
  } as Record<ToolKey, ToolSet[string]>;

  const tools: ToolSet = {};
  for (const key of enabled) {
    tools[key] = all[key];
  }
  return tools;
}

export function buildToolApproval(enabled: ToolKey[]): Record<string, ToolApprovalStatus> {
  const approval: Record<string, ToolApprovalStatus> = {};
  for (const key of enabled) {
    if (SENSITIVE_TOOLS[key]) {
      approval[key] = 'user-approval';
    }
  }
  return approval;
}
