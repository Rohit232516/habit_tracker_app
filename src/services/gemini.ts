/**
 * AI Chat Service — OpenRouter (Nemotron free tier)
 *
 * OpenAI-compatible chat completions via OpenRouter.
 * - Max 2 retries (only for 500/503/network errors)
 * - 429 → immediate stop + 60s cooldown
 * - Request timeout via AbortController
 * - Rate-limit gate prevents calls during cooldown
 * - Simple response caching
 * - Fallback response on failure
 */

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const MODEL = 'nvidia/nemotron-3-super-120b-a12b:free';
const BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_RETRIES = 2;
const INITIAL_BACKOFF_MS = 1_000;
const RATE_LIMIT_COOLDOWN_MS = 60_000;

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

export type AIErrorCode =
  | 'API_KEY_MISSING'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'SERVER_ERROR'
  | 'EMPTY_RESPONSE'
  | 'UNKNOWN';

// Keep class name for backwards compatibility with hook/chat imports
export class GeminiError extends Error {
  code: AIErrorCode;
  status?: number;
  retryable: boolean;

  constructor(code: AIErrorCode, message: string, status?: number, retryable = false) {
    super(message);
    this.name = 'GeminiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

// ---------------------------------------------------------------------------
// Rate-limit state
// ---------------------------------------------------------------------------

let rateLimitedUntil = 0;

function isRateLimited(): boolean {
  return Date.now() < rateLimitedUntil;
}

function getRateLimitRemainingSeconds(): number {
  return Math.max(0, Math.ceil((rateLimitedUntil - Date.now()) / 1000));
}

// ---------------------------------------------------------------------------
// Simple cache
// ---------------------------------------------------------------------------

interface CacheEntry {
  key: string;
  response: string;
  timestamp: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
let cache: CacheEntry | null = null;

function getCached(key: string): string | null {
  if (!cache) return null;
  if (cache.key !== key) return null;
  if (Date.now() - cache.timestamp > CACHE_TTL_MS) {
    cache = null;
    return null;
  }
  return cache.response;
}

function setCache(key: string, response: string) {
  cache = { key, response, timestamp: Date.now() };
}

// ---------------------------------------------------------------------------
// Fetch with timeout
// ---------------------------------------------------------------------------

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err: any) {
    if (err.name === 'AbortError') {
      throw new GeminiError('TIMEOUT', 'Request timed out', undefined, true);
    }
    throw new GeminiError('NETWORK_ERROR', err.message ?? 'Network request failed', undefined, true);
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Message types — kept compatible with existing hook/chat imports
// ---------------------------------------------------------------------------

export interface ContentMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}

// Convert from the Gemini-style format used by hook/chat → OpenAI format
function toOpenAIMessages(
  contents: ContentMessage[],
  systemInstruction?: string,
): { role: 'system' | 'user' | 'assistant'; content: string }[] {
  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [];

  if (systemInstruction) {
    messages.push({ role: 'system', content: systemInstruction });
  }

  for (const msg of contents) {
    messages.push({
      role: msg.role === 'model' ? 'assistant' : 'user',
      content: msg.parts.map((p) => p.text).join('\n'),
    });
  }

  return messages;
}

// ---------------------------------------------------------------------------
// Core API call (single attempt)
// ---------------------------------------------------------------------------

async function callOnce(
  contents: ContentMessage[],
  systemInstruction: string | undefined,
  apiKey: string,
): Promise<string> {
  const messages = toOpenAIMessages(contents, systemInstruction);

  const res = await fetchWithTimeout(
    BASE_URL,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://habitflow.app',
        'X-Title': 'HabitFlow',
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        max_tokens: 300,
        temperature: 0.7,
      }),
    },
    REQUEST_TIMEOUT_MS,
  );

  if (!res.ok) {
    const errorBody = await res.text().catch(() => '');

    if (res.status === 429) {
      rateLimitedUntil = Date.now() + RATE_LIMIT_COOLDOWN_MS;
      throw new GeminiError(
        'RATE_LIMITED',
        'Rate limit reached. Please wait and try again.',
        429,
        false,
      );
    }

    if (res.status >= 500) {
      throw new GeminiError('SERVER_ERROR', `Server error (${res.status})`, res.status, true);
    }

    throw new GeminiError('UNKNOWN', `API error ${res.status}: ${errorBody}`, res.status, false);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;

  if (!text) {
    throw new GeminiError('EMPTY_RESPONSE', 'AI returned an empty response');
  }

  return text.trim();
}

// ---------------------------------------------------------------------------
// Retry wrapper
// ---------------------------------------------------------------------------

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callWithRetry(
  contents: ContentMessage[],
  systemInstruction: string | undefined,
  apiKey: string,
): Promise<string> {
  let lastError: GeminiError | undefined;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await callOnce(contents, systemInstruction, apiKey);
    } catch (err) {
      lastError = err instanceof GeminiError
        ? err
        : new GeminiError('UNKNOWN', String(err));

      if (!lastError.retryable) break;

      if (attempt < MAX_RETRIES) {
        const backoff = INITIAL_BACKOFF_MS * Math.pow(2, attempt) + Math.random() * 500;
        await sleep(backoff);
      }
    }
  }

  throw lastError!;
}

// ---------------------------------------------------------------------------
// Public API — same signatures so hook + chat don't change
// ---------------------------------------------------------------------------

export const FALLBACK_RESPONSE =
  "I'm having trouble responding right now. Please try again later.";

export async function askGemini(contents: ContentMessage[], systemInstruction?: string): Promise<string> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
    throw new GeminiError('API_KEY_MISSING', 'OpenRouter API key is not configured.');
  }

  if (isRateLimited()) {
    const secs = getRateLimitRemainingSeconds();
    throw new GeminiError(
      'RATE_LIMITED',
      `Rate limit reached. Please wait ${secs}s before trying again.`,
      429,
      false,
    );
  }

  const cacheKey = JSON.stringify({ contents, systemInstruction });
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const response = await callWithRetry(contents, systemInstruction, apiKey);

  setCache(cacheKey, response);
  return response;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof GeminiError) {
    switch (error.code) {
      case 'API_KEY_MISSING':
        return 'OpenRouter API key is not configured. Add your key to .env as EXPO_PUBLIC_OPENROUTER_API_KEY.';
      case 'RATE_LIMITED':
        return error.message;
      case 'NETWORK_ERROR':
        return 'Network error — check your internet connection and try again.';
      case 'TIMEOUT':
        return 'The request timed out. Please try again.';
      case 'SERVER_ERROR':
        return 'AI servers are temporarily unavailable. Please try again shortly.';
      case 'EMPTY_RESPONSE':
        return "AI didn't return a response. Try rephrasing your question.";
      default:
        return FALLBACK_RESPONSE;
    }
  }
  return FALLBACK_RESPONSE;
}
