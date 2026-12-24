if ('window' in globalThis) {
  throw new Error('server/ai/provider.ts must never be imported in browser code.');
}

export type AiProviderKind = 'disabled' | 'openai-compatible' | 'gemini' | 'anthropic';

export interface AiProviderConfig {
  provider: AiProviderKind;
  apiKey: string;
  model: string;
  baseUrl: string;
  timeoutMs: number;
  maxTokens: number;
}

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiCompletionRequest {
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

export interface AiCompletionResult {
  ok: true;
  text: string;
}

export interface AiCompletionError {
  ok: false;
  code: 'disabled' | 'timeout' | 'http_error' | 'malformed' | 'network';
}

export function loadAiConfig(env: NodeJS.ProcessEnv = process.env): AiProviderConfig {
  const rawProvider = (env.AI_PROVIDER ?? 'disabled').trim().toLowerCase();
  const apiKey = (env.AI_API_KEY ?? '').trim();
  const model = (env.AI_MODEL ?? '').trim();
  const baseUrl = (env.AI_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const timeoutMs = clampInt(env.AI_TIMEOUT_MS, 10_000, 1_500, 30_000);
  const maxTokens = clampInt(env.AI_MAX_TOKENS, 500, 64, 1_200);

  let provider: AiProviderKind = 'disabled';
  if (rawProvider === 'openai-compatible' || rawProvider === 'openai') {
    provider = 'openai-compatible';
  } else if (rawProvider === 'gemini') {
    provider = 'gemini';
  } else if (rawProvider === 'anthropic') {
    provider = 'anthropic';
  }

  // Only activate external provider if both provider, model, and apiKey are explicitly configured
  // (Local Ollama-compatible servers may set AI_ALLOW_NO_KEY=true explicitly.)
  const allowNoKey = provider === 'openai-compatible' && env.AI_ALLOW_NO_KEY === 'true' && isLocalUrl(baseUrl);
  if (provider !== 'disabled' && (!model || (!apiKey && !allowNoKey))) {
    provider = 'disabled';
  }

  return {
    provider,
    apiKey,
    model,
    baseUrl: baseUrl || defaultBaseUrl(provider),
    timeoutMs,
    maxTokens,
  };
}

export function isAiProviderActive(config: AiProviderConfig): boolean {
  return config.provider !== 'disabled';
}

function defaultBaseUrl(provider: AiProviderKind): string {
  switch (provider) {
    case 'openai-compatible':
      return 'https://api.openai.com/v1';
    case 'gemini':
      return 'https://generativelanguage.googleapis.com/v1beta';
    case 'anthropic':
      return 'https://api.anthropic.com/v1';
    default:
      return '';
  }
}

function isLocalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  } catch {
    return false;
  }
}

function clampInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const n = Number.parseInt(raw ?? '', 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

/**
 * Provider-agnostic LLM call with explicit request timeout, NO tool calling,
 * NO web search/browsing, and zero leakage of raw upstream error payloads.
 */
export async function completeWithAi(
  config: AiProviderConfig,
  request: AiCompletionRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<AiCompletionResult | AiCompletionError> {
  if (config.provider === 'disabled') {
    return { ok: false, code: 'disabled' };
  }

  const maxTokens = request.maxTokens ?? config.maxTokens;
  const temperature = request.temperature ?? 0.2;
  const signal = AbortSignal.timeout(config.timeoutMs);

  try {
    if (config.provider === 'openai-compatible') {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (config.apiKey) {
        headers.Authorization = `Bearer ${config.apiKey}`;
      }

      const body: Record<string, unknown> = {
        model: config.model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: request.systemPrompt },
          ...request.messages,
        ],
      };
      if (request.jsonMode) {
        body.response_format = { type: 'json_object' };
      }

      const res = await fetchImpl(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal,
      });
      if (!res.ok) return { ok: false, code: 'http_error' };
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: unknown } }>;
      };
      const text = data.choices?.[0]?.message?.content;
      if (typeof text !== 'string' || !text.trim()) {
        return { ok: false, code: 'malformed' };
      }
      return { ok: true, text: text.trim() };
    }

    if (config.provider === 'gemini') {
      const url = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent`;
      const contents = request.messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
      const generationConfig: Record<string, unknown> = {
        temperature,
        maxOutputTokens: maxTokens,
      };
      if (request.jsonMode) {
        generationConfig.responseMimeType = 'application/json';
      }

      const res = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.systemPrompt }] },
          contents,
          generationConfig,
        }),
        signal,
      });
      if (!res.ok) return { ok: false, code: 'http_error' };
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: unknown }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text !== 'string' || !text.trim()) {
        return { ok: false, code: 'malformed' };
      }
      return { ok: true, text: text.trim() };
    }

    if (config.provider === 'anthropic') {
      const res = await fetchImpl(`${config.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: maxTokens,
          temperature,
          system: request.systemPrompt,
          messages: request.messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
        signal,
      });
      if (!res.ok) return { ok: false, code: 'http_error' };
      const data = (await res.json()) as {
        content?: Array<{ type?: string; text?: unknown }>;
      };
      const firstText = data.content?.find((c) => c.type === 'text')?.text;
      if (typeof firstText !== 'string' || !firstText.trim()) {
        return { ok: false, code: 'malformed' };
      }
      return { ok: true, text: firstText.trim() };
    }

    return { ok: false, code: 'disabled' };
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return { ok: false, code: 'timeout' };
    }
    return { ok: false, code: 'network' };
  }
}
