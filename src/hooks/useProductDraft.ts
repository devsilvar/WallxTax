import { useCallback, useEffect, useRef, useState } from 'react';

const DRAFT_KEY_PREFIX = 'marketplace:product-draft:';
const DEFAULT_DEBOUNCE_MS = 500;

/** Configuration options for persisting create-mode product drafts in sessionStorage. */
export type UseProductDraftOptions<T extends Record<string, unknown>> = {
  businessId?: string;
  enabled: boolean;
  value: T;
  isEmpty: (value: T) => boolean;
  onRestore: (draft: T) => void;
  debounceMs?: number;
};

/** Return contract exposed by `useProductDraft`. */
export type UseProductDraftResult = {
  hasDraft: boolean;
  clearDraft: () => void;
  storageWarning: boolean;
};

function stripOversizedDataUris<T extends Record<string, unknown>>(payload: T): T {
  let changed = false;
  const next: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (Array.isArray(v)) {
      const filtered = v.filter(
        (item) => !(typeof item === 'string' && item.startsWith('data:'))
      );
      if (filtered.length !== v.length) changed = true;
      next[k] = filtered;
    } else if (typeof v === 'string' && v.startsWith('data:')) {
      changed = true;
      next[k] = '';
    } else {
      next[k] = v;
    }
  }
  return (changed ? next : payload) as T;
}

function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function buildDraftKey(businessId?: string): string | null {
  if (!businessId) {
    return null;
  }
  return `${DRAFT_KEY_PREFIX}${businessId}`;
}

function isPlainRecord(candidate: unknown): candidate is Record<string, unknown> {
  return typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate);
}

/**
 * Persists unsaved create-mode product drafts to `sessionStorage` per business ID.
 * Debounces writes (500ms default), flushes dirty pending writes on unmount, skips empty
 * forms, and silently disables persistence if storage quota is exceeded.
 */
export function useProductDraft<T extends Record<string, unknown>>({
  businessId,
  enabled,
  value,
  isEmpty,
  onRestore,
  debounceMs = DEFAULT_DEBOUNCE_MS,
}: UseProductDraftOptions<T>): UseProductDraftResult {
  const [hasDraft, setHasDraft] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);

  const storageDisabledRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingValueRef = useRef<T | null>(null);
  const lastPersistedJsonRef = useRef<string>('');
  const hydratedKeyRef = useRef<string | null>(null);
  const skipNextFlushRef = useRef(false);

  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;
  const isEmptyRef = useRef(isEmpty);
  isEmptyRef.current = isEmpty;
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  const draftKey = enabled ? buildDraftKey(businessId) : null;

  const cancelPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pendingValueRef.current = null;
  }, []);

  const writeDraftNow = useCallback((key: string, payload: T) => {
    if (storageDisabledRef.current) {
      return;
    }
    const storage = getSessionStorage();
    if (!storage) {
      return;
    }
    const compactPayload = stripOversizedDataUris(payload);
    if (isEmptyRef.current(compactPayload)) {
      return;
    }
    const serialized = JSON.stringify(compactPayload);
    try {
      storage.setItem(key, serialized);
      lastPersistedJsonRef.current = serialized;
      setStorageWarning(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'SecurityError') {
        storageDisabledRef.current = true;
        return;
      }
      // QuotaExceededError is transient; warn cleanly without disabling future smaller writes
      setStorageWarning(true);
    }
  }, []);

  const clearDraft = useCallback(() => {
    cancelPendingTimer();
    skipNextFlushRef.current = true;
    lastPersistedJsonRef.current = JSON.stringify(
      stripOversizedDataUris(latestValueRef.current),
    );
    setHasDraft(false);
    setStorageWarning(false);

    const key = buildDraftKey(businessId);
    if (!key) {
      return;
    }
    const storage = getSessionStorage();
    if (!storage) {
      return;
    }
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage access failures on cleanup
    }
  }, [businessId, cancelPendingTimer]);

  // Restore once each time an enabled create session opens for a given business key
  useEffect(() => {
    if (!draftKey) {
      hydratedKeyRef.current = null;
      lastPersistedJsonRef.current = '';
      skipNextFlushRef.current = false;
      cancelPendingTimer();
      setHasDraft(false);
      return;
    }
    if (hydratedKeyRef.current === draftKey) {
      return;
    }
    hydratedKeyRef.current = draftKey;
    skipNextFlushRef.current = false;

    const storage = getSessionStorage();
    if (!storage) {
      return;
    }

    try {
      const raw = storage.getItem(draftKey);
      if (!raw) {
        lastPersistedJsonRef.current = '';
        setHasDraft(false);
        return;
      }

      const parsed: unknown = JSON.parse(raw);
      if (!isPlainRecord(parsed) || isEmptyRef.current(parsed as T)) {
        storage.removeItem(draftKey);
        lastPersistedJsonRef.current = '';
        setHasDraft(false);
        return;
      }

      lastPersistedJsonRef.current = JSON.stringify(parsed);
      setHasDraft(true);
      onRestoreRef.current(parsed as T);
    } catch {
      // Corrupted JSON in storage: clean it up quietly and start fresh
      try {
        storage.removeItem(draftKey);
      } catch {
        // Ignore cleanup failure
      }
      lastPersistedJsonRef.current = '';
      setHasDraft(false);
    }
  }, [draftKey]);

  // Debounce draft writes whenever non-empty form values change in active create mode
  useEffect(() => {
    if (!draftKey || storageDisabledRef.current) {
      return;
    }

    if (isEmptyRef.current(value)) {
      cancelPendingTimer();
      skipNextFlushRef.current = false;
      return;
    }

    if (skipNextFlushRef.current) {
      cancelPendingTimer();
      return;
    }

    const serialized = JSON.stringify(value);
    if (serialized === lastPersistedJsonRef.current) {
      cancelPendingTimer();
      return;
    }

    cancelPendingTimer();
    pendingValueRef.current = value;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const toWrite = pendingValueRef.current;
      pendingValueRef.current = null;
      if (toWrite && !skipNextFlushRef.current) {
        writeDraftNow(draftKey, toWrite);
      }
    }, debounceMs);

    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [cancelPendingTimer, debounceMs, draftKey, value, writeDraftNow]);

  // Flush an unsaved dirty draft if the modal closes via navigation/X or unmounts before the debounce fires
  useEffect(() => {
    if (!draftKey) {
      return;
    }
    return () => {
      const toFlush = pendingValueRef.current;
      pendingValueRef.current = null;
      if (toFlush && !skipNextFlushRef.current && !storageDisabledRef.current) {
        writeDraftNow(draftKey, toFlush);
      }
    };
  }, [draftKey, writeDraftNow]);

  return { hasDraft, clearDraft, storageWarning };
}
