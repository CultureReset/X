import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { xai } from '@ai-sdk/xai';
import type { LanguageModel } from 'ai';

import type { Provider } from '@/lib/db/schema';

export const PROVIDER_LABELS: Record<Provider, string> = {
  anthropic: 'Anthropic (Claude)',
  openai: 'OpenAI (GPT)',
  xai: 'xAI (Grok)',
};

// Curated defaults per provider. Bots can still store any model id string;
// these just seed the "new bot" form and let the UI offer sane presets
// without hardcoding a model catalog everywhere.
export const PROVIDER_MODELS: Record<Provider, [string, ...string[]]> = {
  anthropic: ['claude-opus-4-6', 'claude-sonnet-5'],
  openai: ['gpt-5.4', 'gpt-5.4-mini'],
  xai: ['grok-5', 'grok-5-mini'],
};

export function isProviderConfigured(provider: Provider): boolean {
  switch (provider) {
    case 'anthropic':
      return Boolean(process.env.ANTHROPIC_API_KEY);
    case 'openai':
      return Boolean(process.env.OPENAI_API_KEY);
    case 'xai':
      return Boolean(process.env.XAI_API_KEY);
  }
}

export function configuredProviders(): Provider[] {
  return (['anthropic', 'openai', 'xai'] as const).filter(isProviderConfigured);
}

export function resolveModel(provider: Provider, model: string): LanguageModel {
  if (!isProviderConfigured(provider)) {
    throw new Error(
      `No API key configured for provider "${provider}". Set the matching *_API_KEY environment variable.`,
    );
  }

  switch (provider) {
    case 'anthropic':
      return anthropic(model);
    case 'openai':
      return openai(model);
    case 'xai':
      return xai(model);
  }
}
