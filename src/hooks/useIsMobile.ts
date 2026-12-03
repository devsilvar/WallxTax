import { useCallback, useSyncExternalStore } from 'react';

const MOBILE_QUERY = '(max-width: 639px)';
const BELOW_MD_QUERY = '(max-width: 767px)';
const COMPACT_QUERY = '(max-width: 1023px)';

function getMediaSnapshot(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
}

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => undefined;
      }
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onStoreChange);
      return () => mql.removeEventListener('change', onStoreChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => getMediaSnapshot(query),
    () => false,
  );
}

export function useIsMobile(): boolean {
  return useMediaQuery(MOBILE_QUERY);
}

export function useIsBelowMd(): boolean {
  return useMediaQuery(BELOW_MD_QUERY);
}

export function useIsCompactViewport(): boolean {
  return useMediaQuery(COMPACT_QUERY);
}
