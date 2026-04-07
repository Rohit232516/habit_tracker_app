import { useCallback, useRef, useState } from 'react';
import { askGemini, getErrorMessage, FALLBACK_RESPONSE, GeminiError, ContentMessage } from '../services/gemini';

// ---------------------------------------------------------------------------
// Debounce helper
// ---------------------------------------------------------------------------

function useDebouncedCallback<T extends (...args: any[]) => void>(
  callback: T,
  delayMs: number,
): T {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  return useCallback(
    (...args: any[]) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => callback(...args), delayMs);
    },
    [callback, delayMs],
  ) as unknown as T;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

interface UseGeminiReturn {
  /** Send a prompt to Gemini. Returns the response text. */
  send: (contents: ContentMessage[], systemInstruction?: string) => Promise<string>;
  /** Whether a request is currently in-flight */
  loading: boolean;
  /** User-friendly error message from the last failed request, or null */
  error: string | null;
  /** Clears the current error state */
  clearError: () => void;
}

/**
 * React hook for interacting with the Gemini API.
 *
 * Handles loading/error state and prevents concurrent requests.
 * The underlying service handles retries, caching, and rate-limit tracking.
 */
export function useGemini(): UseGeminiReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inflightRef = useRef(false);

  const send = useCallback(async (contents: ContentMessage[], systemInstruction?: string): Promise<string> => {
    // Prevent concurrent requests
    if (inflightRef.current) {
      return FALLBACK_RESPONSE;
    }

    inflightRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const response = await askGemini(contents, systemInstruction);
      return response;
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      return message;
    } finally {
      setLoading(false);
      inflightRef.current = false;
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { send, loading, error, clearError };
}
