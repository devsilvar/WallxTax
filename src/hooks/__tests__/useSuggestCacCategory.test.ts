import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import api from '@/lib/axios.ts';
import { useSuggestCacCategory } from '@/hooks/useSuggestCacCategory.ts';
import {
  CAC_NAME_GUIDE_RULES,
  buildFallbackNaturesFromCatalog,
  getSpecificNaturesForCategory,
  readSelectedSpecificNature,
  saveSelectedSpecificNature,
} from '@/components/cac/cacData.ts';

vi.mock('@/lib/axios.ts', () => ({
  default: {
    post: vi.fn(),
  },
}));

const mockedPost = vi.mocked(api.post);

describe('useSuggestCacCategory & CAC Stage 1 taxonomy helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('exposes the 4 CAC naming rules and builds synchronous catalog fallback across all 45 categories', () => {
    expect(CAC_NAME_GUIDE_RULES.map((r) => r.id)).toEqual([
      'unique-word',
      'activity-and-ending',
      'avoid-similar',
      'avoid-restricted',
    ]);

    const fallback = buildFallbackNaturesFromCatalog();
    expect(Object.keys(fallback).length).toBeGreaterThanOrEqual(40);
    const firstCategory = Object.keys(fallback)[0];
    expect(getSpecificNaturesForCategory(fallback, firstCategory).length).toBeGreaterThan(0);
    expect(getSpecificNaturesForCategory(fallback, 'Unknown Category')).toEqual([]);
  });

  it('persists and reads selected specific nature of business per application', () => {
    saveSelectedSpecificNature('app-123', '  SOFTWARE AS A SERVICE (SAAS) ');
    expect(readSelectedSpecificNature('app-123')).toBe('SOFTWARE AS A SERVICE (SAAS)');
    expect(readSelectedSpecificNature('other-app')).toBe('');
  });

  it('validates short descriptions locally before calling the AI suggest endpoint', async () => {
    const { result } = renderHook(() => useSuggestCacCategory());

    let suggestion: Awaited<ReturnType<typeof result.current.suggest>> = null;
    await act(async () => {
      suggestion = await result.current.suggest('food');
    });

    expect(suggestion).toBeNull();
    expect(result.current.suggestError).toMatch(/few words/i);
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('calls POST /cac/suggest-category cleanly and returns canonical categories', async () => {
    mockedPost.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          lineOfBusiness: 'Digital Services - Computing & Infrastructure Services',
          natureOfBusiness: 'SOFTWARE AS A SERVICE (SAAS)',
          provider: 'groq',
          model: 'qwen',
        },
      },
    });

    const { result } = renderHook(() => useSuggestCacCategory());

    let suggestion: Awaited<ReturnType<typeof result.current.suggest>> = null;
    await act(async () => {
      suggestion = await result.current.suggest(
        'We build cloud accounting software for small shops.',
        'Kora Ledger Ventures',
      );
    });

    expect(mockedPost).toHaveBeenCalledWith(
      '/cac/suggest-category',
      {
        description: 'We build cloud accounting software for small shops.',
        proposedName: 'Kora Ledger Ventures',
      },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(suggestion).toEqual({
      lineOfBusiness: 'Digital Services - Computing & Infrastructure Services',
      natureOfBusiness: 'SOFTWARE AS A SERVICE (SAAS)',
      provider: 'groq',
      model: 'qwen',
    });
    expect(result.current.isSuggesting).toBe(false);
    expect(result.current.suggestError).toBeNull();
  });

  it('surfaces API error messages gracefully without throwing', async () => {
    mockedPost.mockRejectedValueOnce({
      response: {
        data: {
          error: {
            message: 'The AI assistant is temporarily unavailable.',
          },
        },
      },
    });

    const { result } = renderHook(() => useSuggestCacCategory());

    let suggestion: Awaited<ReturnType<typeof result.current.suggest>> = null;
    await act(async () => {
      suggestion = await result.current.suggest('Mobile car wash and auto detailing studio.');
    });

    expect(suggestion).toBeNull();
    expect(result.current.suggestError).toBe('The AI assistant is temporarily unavailable.');
    expect(result.current.isSuggesting).toBe(false);
  });
});
