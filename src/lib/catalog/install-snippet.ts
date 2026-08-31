import type { CatalogRuntime, CatalogSourceType } from '@/lib/db/schema';

export type RuntimeTargetInput = {
  runtime: CatalogRuntime;
  sourceType: CatalogSourceType;
  sourceUrl: string;
  sourceRef?: string | null;
};

export type InstallSnippet = {
  /** Short label for the snippet's language, for syntax display purposes. */
  language: 'bash' | 'json' | 'text';
  code: string;
  /** Set when the exact command syntax couldn't be generated with confidence. */
  caveat?: string;
};

function githubShorthand(url: string): string | null {
  const match = url.match(/^https?:\/\/github\.com\/([^/]+\/[^/]+?)(?:\.git)?\/?$/i);
  return match ? match[1] ?? null : null;
}

// Generates the install command/config for one runtime target. The MCP and
// grok-build patterns are transcribed directly from documentation read from
// the actual tools (the AI SDK's MCP config shape; grok-build's own
// `09-plugins.md` for `grok plugin install`). Claude Code's pattern mirrors
// grok-build-plugin-cc's own README. opencode's exact CLI syntax was not
// independently confirmed, so its snippet stays deliberately generic rather
// than guessing flags.
export function buildInstallSnippet(target: RuntimeTargetInput): InstallSnippet {
  const { runtime, sourceType, sourceUrl, sourceRef } = target;

  if (runtime === 'mcp') {
    if (sourceType === 'http') {
      return {
        language: 'json',
        code: JSON.stringify({ mcpServers: { example: { url: sourceUrl } } }, null, 2),
      };
    }
    if (sourceType === 'npm') {
      const pkg = sourceRef ? `${sourceUrl}@${sourceRef}` : sourceUrl;
      return {
        language: 'json',
        code: JSON.stringify(
          { mcpServers: { example: { command: 'npx', args: ['-y', pkg] } } },
          null,
          2,
        ),
      };
    }
    return {
      language: 'bash',
      code: `git clone ${sourceUrl}${sourceRef ? ` --branch ${sourceRef}` : ''}\n# then follow the repository's own instructions to run its MCP server`,
      caveat: 'Git-sourced MCP servers don’t have one universal run command — check the repo’s README.',
    };
  }

  if (runtime === 'grok-build') {
    if (sourceType === 'git') {
      const shorthand = githubShorthand(sourceUrl);
      const source = shorthand ?? sourceUrl;
      const withRef = sourceRef ? `${source}@${sourceRef}` : source;
      return { language: 'bash', code: `grok plugin install ${withRef} --trust` };
    }
    return {
      language: 'bash',
      code: `# grok plugin install expects a git source; this entry is sourced from ${sourceType}`,
      caveat: 'grok-build plugin installs are git-based — this target isn’t.',
    };
  }

  if (runtime === 'claude-code') {
    if (sourceType === 'git') {
      const shorthand = githubShorthand(sourceUrl);
      const source = shorthand ?? sourceUrl;
      return {
        language: 'bash',
        code: `/plugin marketplace add ${source}\n/plugin install <plugin-name>@<marketplace-name>`,
        caveat: 'Replace <plugin-name>/<marketplace-name> with the values from that marketplace’s catalog.',
      };
    }
    return {
      language: 'bash',
      code: `# Claude Code plugin marketplaces are git-based; this target isn’t.`,
      caveat: 'Claude Code plugin installs are git-based — this target isn’t.',
    };
  }

  // opencode
  return {
    language: 'text',
    code: `Source: ${sourceUrl}${sourceRef ? `@${sourceRef}` : ''}`,
    caveat: 'opencode’s exact install command wasn’t independently verified — check its own docs for the current syntax.',
  };
}
