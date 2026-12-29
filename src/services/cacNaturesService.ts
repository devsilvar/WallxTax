import type { CacNaturesFile } from '@/types/index.ts';

const CAC_NATURES_URL = '/cac-natures.json';

let cachedNatures: CacNaturesFile | null = null;
let inflightNaturesRequest: Promise<CacNaturesFile> | null = null;

function isValidNaturesFile(payload: unknown): payload is CacNaturesFile {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return false;
  }
  const entries = Object.entries(payload as Record<string, unknown>);
  if (entries.length === 0) {
    return false;
  }
  return entries.every(([, group]) => {
    if (!group || typeof group !== 'object' || Array.isArray(group)) {
      return false;
    }
    const items = (group as { specificNatureOfBusiness?: unknown }).specificNatureOfBusiness;
    return Array.isArray(items);
  });
}

/**
 * Loads the official CAC category and specific-nature taxonomy from the public asset.
 * Caches successful parses in memory and deduplicates concurrent callers without caching failures.
 */
export async function fetchCacNatures(): Promise<CacNaturesFile> {
  if (cachedNatures) {
    return cachedNatures;
  }

  if (inflightNaturesRequest) {
    return inflightNaturesRequest;
  }

  inflightNaturesRequest = (async () => {
    const response = await fetch(CAC_NATURES_URL, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Unable to load CAC business categories (${response.status})`);
    }

    const parsed: unknown = await response.json();
    if (!isValidNaturesFile(parsed)) {
      throw new Error('CAC business category list is malformed');
    }

    cachedNatures = parsed;
    return parsed;
  })();

  try {
    return await inflightNaturesRequest;
  } finally {
    inflightNaturesRequest = null;
  }
}

/** Clears cached CAC categories so retries or unit tests fetch cleanly. */
export function resetCacNaturesCacheForTesting(): void {
  cachedNatures = null;
  inflightNaturesRequest = null;
}
