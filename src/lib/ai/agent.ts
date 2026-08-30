import { ToolLoopAgent, isStepCount } from 'ai';

import type { agents } from '@/lib/db/schema';

import { resolveModel } from './models';
import { buildToolApproval, buildToolSet, loadMemorySnapshot } from './tools';

type AgentRow = typeof agents.$inferSelect;

export async function buildAgentForBot(bot: AgentRow) {
  const memorySnapshot = await loadMemorySnapshot(bot.id);

  const instructions = [
    bot.instructions,
    memorySnapshot,
    'When a tool call is not approved, do not retry it — explain to the user why it did not happen instead.',
  ]
    .filter(Boolean)
    .join('\n\n');

  return new ToolLoopAgent({
    model: resolveModel(bot.provider, bot.model),
    instructions,
    tools: buildToolSet(bot.id, bot.tools),
    toolApproval: buildToolApproval(bot.tools),
    experimental_toolApprovalSecret: process.env.TOOL_APPROVAL_SECRET,
    stopWhen: isStepCount(20),
  });
}
