import { useEffect, useState } from 'react';

import { fetchCacNatures } from '@/services/cacNaturesService.ts';
import type { CacNaturesFile } from '@/types/index.ts';

type UseCacNaturesResult = {
  natures: CacNaturesFile | null;
  categories: string[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
};

/**
 * Loads CAC business categories and specific business activities for Stage 2 Company Info.
 */
export function useCacNatures(): UseCacNaturesResult {
  const [natures, setNatures] = useState<CacNaturesFile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  function retry(): void {
    setIsLoading(true);
    setError(null);
    setReloadToken((n) => n + 1);
  }

  useEffect(() => {
    let isMounted = true;

    fetchCacNatures()
      .then((data) => {
        if (!isMounted) return;
        setNatures(data);
        setIsLoading(false);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Could not load CAC business categories. Please try again.';
        setError(message);
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [reloadToken]);

  const categories = natures ? Object.keys(natures) : [];

  return {
    natures,
    categories,
    isLoading,
    error,
    retry,
  };
}
