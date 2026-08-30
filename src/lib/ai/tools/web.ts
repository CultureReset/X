import { tool } from 'ai';
import { z } from 'zod';

const BLOCKED_HOSTNAME_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
];

function assertPublicHttpUrl(rawUrl: string): URL {
  const url = new URL(rawUrl);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only http(s) URLs are allowed.');
  }
  if (BLOCKED_HOSTNAME_PATTERNS.some((pattern) => pattern.test(url.hostname))) {
    throw new Error('Requests to internal/private network addresses are not allowed.');
  }
  return url;
}

export const fetchUrl = tool({
  description: 'Fetch the text content of a public web page or API endpoint (GET only).',
  inputSchema: z.object({
    url: z.string().url().describe('A fully-qualified http(s) URL.'),
  }),
  execute: async ({ url }) => {
    const target = assertPublicHttpUrl(url);
    const response = await fetch(target, {
      redirect: 'follow',
      signal: AbortSignal.timeout(15_000),
    });
    const text = await response.text();
    return {
      status: response.status,
      contentType: response.headers.get('content-type') ?? 'unknown',
      // Keep tool output bounded so it doesn't blow past context limits.
      body: text.slice(0, 8_000),
      truncated: text.length > 8_000,
    };
  },
});

export const webSearch = tool({
  description: 'Search the public web and return a short list of results with titles, URLs, and snippets.',
  inputSchema: z.object({
    query: z.string().min(1),
  }),
  execute: async ({ query }) => {
    const apiKey = process.env.TAVILY_API_KEY;
    if (!apiKey) {
      return {
        configured: false,
        message:
          'Web search is not configured. Set TAVILY_API_KEY in the environment to enable it.',
      };
    }

    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey, query, max_results: 5 }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new Error(`Search request failed with status ${response.status}`);
    }

    const data = (await response.json()) as {
      results?: { title: string; url: string; content: string }[];
    };

    return {
      configured: true,
      results: (data.results ?? []).map((r) => ({
        title: r.title,
        url: r.url,
        snippet: r.content,
      })),
    };
  },
});
