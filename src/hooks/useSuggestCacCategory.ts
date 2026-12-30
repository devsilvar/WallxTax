import { useEffect, useRef, useState } from 'react';

import { suggestCacCategory } from '@/services/cacSuggestService';
import type { CacSuggestCategoryResponse } from '@/types';

export type UseSuggestCacCategoryResult = {
  suggest: (
    description: string,
    proposedName?: string,
  ) => Promise<CacSuggestCategoryResponse | null>;
  isSuggesting: boolean;
  suggestError: string | null;
  clearSuggestError: () => void;
};

function extractSuggestErrorMessage(err: unknown): string {
  const maybeResponse = err as {
    response?: { data?: { error?: { message?: string }; message?: string } };
    message?: string;
  };
  const apiMessage =
    maybeResponse?.response?.data?.error?.message || maybeResponse?.response?.data?.message;
  if (apiMessage && apiMessage.trim().length > 0) {
    return apiMessage;
  }
  if (err instanceof Error && err.message && !/^Request failed with status code/i.test(err.message)) {
    return err.message;
  }
  return 'Could not suggest a category right now. Please select manually below.';
}

function isCanceledError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const maybeErr = err as { name?: string; code?: string };
  return (
    maybeErr.name === 'CanceledError' ||
    maybeErr.name === 'AbortError' ||
    maybeErr.code === 'ERR_CANCELED'
  );
}

/**
 * React hook managing AI-powered CAC business category suggestions
 * with cancellation of stale requests and non-blocking inline error state.
 */
export function useSuggestCacCategory(): UseSuggestCacCategoryResult {
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  async function suggest(
    description: string,
    proposedName?: string,
  ): Promise<CacSuggestCategoryResponse | null> {
    const trimmed = description.trim();
    if (trimmed.length < 5) {
      setSuggestError('Describe what your business does in a few words first.');
      return null;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const seq = ++requestSeqRef.current;

    setIsSuggesting(true);
    setSuggestError(null);

    try {
      const result = await suggestCacCategory(trimmed, proposedName, controller.signal);
      if (seq !== requestSeqRef.current) {
        return null;
      }
      return result;
    } catch (err) {
      if (isCanceledError(err) || seq !== requestSeqRef.current) {
        return null;
      }
      setSuggestError(extractSuggestErrorMessage(err));
      return null;
    } finally {
      if (seq === requestSeqRef.current) {
        setIsSuggesting(false);
      }
    }
  }

  function clearSuggestError(): void {
    setSuggestError(null);
  }

  return {
    suggest,
    isSuggesting,
    suggestError,
    clearSuggestError,
  };
}
