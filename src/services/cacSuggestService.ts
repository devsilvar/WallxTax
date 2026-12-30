import api from '@/lib/axios';
import type { CacSuggestCategoryResponse } from '@/types';

type SuggestRequestBody = {
  description: string;
  proposedName?: string;
};

/**
 * Calls the backend AI router to map a plain-English business description
 * to an exact canonical CAC (lineOfBusiness, natureOfBusiness) pair.
 */
export async function suggestCacCategory(
  description: string,
  proposedName?: string,
  signal?: AbortSignal,
): Promise<CacSuggestCategoryResponse> {
  const payload: SuggestRequestBody = {
    description: description.trim(),
    ...(proposedName?.trim() ? { proposedName: proposedName.trim() } : {}),
  };

  const { data } = await api.post<{ success: boolean; data: CacSuggestCategoryResponse }>(
    '/cac/suggest-category',
    payload,
    signal ? { signal } : undefined,
  );

  return data.data;
}
