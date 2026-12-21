// Central Gemini REST Client with Transient Retry Policy, Model Validation, and Token Telemetry
import { TokenUsage } from '../types';
import { sanitizeErrorMessage } from './security';

export interface GeminiCallOptions {
  apiKey: string;
  model: string;
  fallbackModels?: string[];
  systemInstruction: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  temperature?: number;
  maxOutputTokens: number;
  responseMimeType?: 'application/json' | 'text/plain';
  timeoutMs?: number;
  maxRetries?: number;
}

export interface GeminiCallResult {
  ok: boolean;
  text: string;
  modelUsed: string;
  tokenUsage: TokenUsage;
  latencyMs: number;
  retries: number;
  error?: string;
  httpStatus?: number;
  errorKind?: 'auth' | 'rate_limit' | 'model_unavailable' | 'transient' | 'timeout' | 'bad_request' | 'empty';
}

const EXCLUDED_MODEL_PATTERNS = [
  'embedding',
  'tts',
  'image',
  'audio',
  'robotics',
  'aqa',
  'veo',
  'imagen'
];

export function normalizeModelName(model: string): string {
  return model.trim().replace(/^models\//, '');
}

/**
 * Ranks available Gemini text models from highest-capability reasoning to fastest/cheapest.
 */
export function rankGeminiModels(models: string[]): string[] {
  const scoreModel = (m: string): number => {
    const lower = m.toLowerCase();
    if (EXCLUDED_MODEL_PATTERNS.some(pat => lower.includes(pat))) {
      return -100;
    }
    let score = 0;
    if (lower.includes('gemini-3') || lower.includes('3.5') || lower.includes('3.0')) score += 40;
    else if (lower.includes('2.5')) score += 35;
    else if (lower.includes('2.0')) score += 20;
    else if (lower.includes('latest')) score += 25;
    else if (lower.includes('1.5')) score += 10;

    if (lower.includes('pro')) score += 30;
    else if (lower.includes('flash') && !lower.includes('lite')) score += 20;
    else if (lower.includes('flash-lite')) score += 10;

    if (lower.includes('preview') || lower.includes('exp')) score -= 2;
    return score;
  };

  return Array.from(new Set(models.map(normalizeModelName)))
    .filter(m => scoreModel(m) > 0)
    .sort((a, b) => scoreModel(b) - scoreModel(a));
}

function classifyHttpError(status: number): GeminiCallResult['errorKind'] {
  if (status === 401 || status === 403) return 'auth';
  if (status === 404) return 'model_unavailable';
  if (status === 429) return 'rate_limit';
  if (status === 503) return 'model_unavailable';
  if (status === 500 || status === 502 || status === 504) return 'transient';
  return 'bad_request';
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Executes a single Gemini `generateContent` call with strict timeout, bounded retries
 * ONLY for transient/rate-limit errors, and explicit model fallback ONLY for model-availability errors.
 */
export async function callGemini(options: GeminiCallOptions): Promise<GeminiCallResult> {
  const startTime = Date.now();
  const cleanKey = options.apiKey.trim();

  if (!cleanKey) {
    return {
      ok: false,
      text: '',
      modelUsed: normalizeModelName(options.model),
      tokenUsage: { promptTokens: 0, outputTokens: 0, totalTokens: 0 },
      latencyMs: 0,
      retries: 0,
      error: 'Gemini API key is not configured on the server.',
      errorKind: 'auth'
    };
  }

  const candidateModels = Array.from(
    new Set([
      normalizeModelName(options.model),
      ...(options.fallbackModels || []).map(normalizeModelName)
    ].filter(Boolean))
  );

  const timeoutMs = options.timeoutMs ?? 25_000;
  const maxRetries = Math.min(options.maxRetries ?? 2, 2);

  let totalRetries = 0;
  let lastError = 'Gemini request failed.';
  let lastStatus: number | undefined;
  let lastKind: GeminiCallResult['errorKind'] = 'transient';

  for (const model of candidateModels) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (attempt > 0) {
        totalRetries++;
        const backoffMs = Math.min(2500, 400 * Math.pow(2, attempt - 1)) + Math.floor(Math.random() * 150);
        await sleep(backoffMs);
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const body: Record<string, unknown> = {
          contents: options.contents,
          systemInstruction: {
            parts: [{ text: options.systemInstruction }]
          },
          generationConfig: {
            temperature: options.temperature ?? 0.15,
            maxOutputTokens: options.maxOutputTokens,
            ...(options.responseMimeType ? { responseMimeType: options.responseMimeType } : {})
          }
        };

        const res = await fetch(url, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        clearTimeout(timer);

        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p?.text || '')
            .join('')
            .trim() || '';

          const usage = data?.usageMetadata || {};
          const promptTokens = Number(usage.promptTokenCount) || 0;
          const outputTokens = Number(usage.candidatesTokenCount) || 0;
          const totalTokens = Number(usage.totalTokenCount) || (promptTokens + outputTokens);

          if (!text) {
            return {
              ok: false,
              text: '',
              modelUsed: model,
              tokenUsage: { promptTokens, outputTokens, totalTokens },
              latencyMs: Date.now() - startTime,
              retries: totalRetries,
              error: 'Gemini returned an empty response.',
              errorKind: 'empty'
            };
          }

          return {
            ok: true,
            text,
            modelUsed: model,
            tokenUsage: { promptTokens, outputTokens, totalTokens },
            latencyMs: Date.now() - startTime,
            retries: totalRetries
          };
        }

        const errJson = await res.json().catch(() => null);
        const errMsg = sanitizeErrorMessage(errJson?.error?.message || `HTTP ${res.status}`);
        lastStatus = res.status;
        lastError = errMsg;
        lastKind = classifyHttpError(res.status);
        if (lastKind === 'bad_request' && /no longer available|not supported|deprecated/i.test(errMsg)) {
          lastKind = 'model_unavailable';
        }

        // Auth or bad request: never retry, never try other models
        if (lastKind === 'auth' || lastKind === 'bad_request') {
          return {
            ok: false,
            text: '',
            modelUsed: model,
            tokenUsage: { promptTokens: 0, outputTokens: 0, totalTokens: 0 },
            latencyMs: Date.now() - startTime,
            retries: totalRetries,
            error: lastError,
            httpStatus: lastStatus,
            errorKind: lastKind
          };
        }

        // Model unavailable (404/503): break retry loop and try next explicitly allowed fallback model
        if (lastKind === 'model_unavailable') {
          break;
        }

        // Otherwise transient / rate_limit: retry up to maxRetries
      } catch (err: unknown) {
        clearTimeout(timer);
        const isAbort = err instanceof Error && err.name === 'AbortError';
        lastError = isAbort ? 'Gemini request timed out.' : sanitizeErrorMessage(err);
        lastKind = isAbort ? 'timeout' : 'transient';
      }
    }
  }

  return {
    ok: false,
    text: '',
    modelUsed: candidateModels[0] || normalizeModelName(options.model),
    tokenUsage: { promptTokens: 0, outputTokens: 0, totalTokens: 0 },
    latencyMs: Date.now() - startTime,
    retries: totalRetries,
    error: lastError,
    httpStatus: lastStatus,
    errorKind: lastKind
  };
}

/**
 * Discovers available generateContent text Gemini models for a given API key.
 */
export async function listAvailableGeminiModels(apiKey: string): Promise<string[]> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) return [];

  const endpoints = [
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`,
    `https://generativelanguage.googleapis.com/v1/models?key=${encodeURIComponent(cleanKey)}`
  ];

  for (const ep of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(ep, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;

      const data = await res.json();
      if (Array.isArray(data?.models)) {
        const rawModels = data.models
          .filter(
            (m: { name?: string; supportedGenerationMethods?: string[] }) =>
              (!m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent')) &&
              typeof m.name === 'string' &&
              (m.name.includes('gemini') || m.name.includes('flash') || m.name.includes('pro'))
          )
          .map((m: { name: string }) => normalizeModelName(m.name));

        const ranked = rankGeminiModels(rawModels);
        if (ranked.length > 0) return ranked;
      }
    } catch {
      clearTimeout(timer);
    }
  }

  return [];
}

/**
 * Validates a Gemini API key and checks that the requested model is actually available
 * for that key. Does NOT silently swap to an arbitrary first model.
 */
export async function testGeminiApiKey(
  apiKey: string,
  requestedModel: string
): Promise<{
  valid: boolean;
  message: string;
  modelVerified?: boolean;
  requestedModel: string;
  availableModels: string[];
}> {
  const cleanKey = apiKey.trim();
  const normalizedRequested = normalizeModelName(requestedModel || 'gemini-flash-lite-latest');

  if (!cleanKey) {
    return {
      valid: false,
      message: 'Please provide a valid Gemini API key.',
      requestedModel: normalizedRequested,
      availableModels: []
    };
  }

  const availableModels = await listAvailableGeminiModels(cleanKey);

  if (availableModels.length > 0 && !availableModels.includes(normalizedRequested)) {
    return {
      valid: false,
      modelVerified: false,
      message: `API key connected, but model "${normalizedRequested}" is not available for this key. Please select one of the listed available models.`,
      requestedModel: normalizedRequested,
      availableModels
    };
  }

  const probe = await callGemini({
    apiKey: cleanKey,
    model: normalizedRequested,
    fallbackModels: [],
    systemInstruction: 'Respond with exactly: OK',
    contents: [{ role: 'user', parts: [{ text: 'Ping' }] }],
    temperature: 0,
    maxOutputTokens: 16,
    timeoutMs: 8000,
    maxRetries: 0
  });

  if (!probe.ok) {
    return {
      valid: false,
      modelVerified: false,
      message: probe.error || 'Failed to authenticate with Gemini API.',
      requestedModel: normalizedRequested,
      availableModels
    };
  }

  return {
    valid: true,
    modelVerified: true,
    message: `Connected to "${normalizedRequested}" successfully.`,
    requestedModel: normalizedRequested,
    availableModels: availableModels.length > 0 ? availableModels : [normalizedRequested]
  };
}
