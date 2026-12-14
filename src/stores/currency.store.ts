import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import toast from 'react-hot-toast';
import api from '@/lib/axios.ts';
import { setDisplaySnapshot, isDisplayCurrency, type DisplayCurrency } from '@/lib/currency';
import { countryByCode } from '@/lib/countries';

// Matches backend override cache TTL so normal load/focus checks stay lightweight
// while picking up admin overrides promptly without waiting 6 hours.
const FRESH_MS = 30 * 1000;

function areRatesEqual(a: Record<string, number>, b: Record<string, number>): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => a[key] === b[key]);
}

interface CurrencyState {
  code: DisplayCurrency;
  rates: Record<string, number>;
  fetchedAt: number | null;
  source: string;
  stale: boolean;
  loading: boolean;
  switching: boolean;
  error: string | null;
  fetchRates: (force?: boolean) => Promise<boolean>;
  setCurrency: (code: DisplayCurrency) => Promise<void>;
  setBaseCurrency: (code: DisplayCurrency) => void;
  applyCountryHint: (countryCode?: string | null) => void;
  hintApplied: boolean;
  clear: () => void;
  baseCode: DisplayCurrency;
}

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set, get) => ({
      code: 'NGN', baseCode: 'NGN',
      rates: {},
      fetchedAt: null,
      source: 'none',
      stale: false,
      loading: false,
      switching: false,
      error: null,
      hintApplied: false,

      fetchRates: async (force = false) => {
        const { rates, fetchedAt, loading } = get();
        const hasRates = Object.keys(rates).length > 0;
        const fresh = hasRates && fetchedAt !== null && Date.now() - fetchedAt < FRESH_MS;
        if (!force && fresh) return true;
        if (loading) return hasRates;
        set({ loading: true, error: null });
        try {
          const { data } = await api.get('/fx/rates');
          const payload = data?.data ?? {};
          const nextRates: Record<string, number> = payload.rates ?? {};
          const prevRates = get().rates;
          set({
            rates: areRatesEqual(prevRates, nextRates) ? prevRates : nextRates,
            fetchedAt: payload.fetchedAt ? new Date(payload.fetchedAt).getTime() : Date.now(),
            source: payload.source ?? 'unknown',
            stale: Boolean(payload.stale),
            loading: false,
          });
          return Object.keys(nextRates).length > 0;
        } catch {
          set({ loading: false, stale: true, error: 'RATES_UNAVAILABLE' });
          return Object.keys(get().rates).length > 0;
        }
      },

      setCurrency: async (code) => {
        if (get().code === code) return;
        if (code === get().baseCode || (get().rates[code] ?? 0) > 0) {
          set({ code });
          // Switch optimistically without blocking UI, then refresh in background
          // so admin overrides take effect immediately on currency toggle.
          if (code !== get().baseCode) {
            void get().fetchRates(true);
          }
          return;
        }
        set({ switching: true });
        try {
          const ok = await get().fetchRates(true);
          if (ok && (get().rates[code] ?? 0) > 0) {
            set({ code });
          } else {
            toast.error('Live rates unavailable. Showing base currency.');
          }
        } finally {
          set({ switching: false });
        }
      },

      setBaseCurrency: (code) => {
        const s = get();
        if (s.baseCode !== code) set({ baseCode: code, code: s.code === s.baseCode ? code : s.code });
      },

      // Pre-load hint only: applies the user's registration-country currency
      // while base is still untouched default. business.store syncBase()
      // (on fetch/activate) always wins afterwards — never reverse that.
      applyCountryHint: (countryCode) => {
        const s = get();
        if (s.hintApplied) return;
        if (!countryCode) return;
        const cur = countryByCode(countryCode).currency;
        if (!isDisplayCurrency(cur)) return;
        s.setBaseCurrency(cur);
        set({ hintApplied: true });
      },

      clear: () =>
        set({
          code: 'NGN', baseCode: 'NGN',
          rates: {},
          fetchedAt: null,
          source: 'none',
          stale: false,
          loading: false,
          switching: false,
          error: null,
          hintApplied: false,
        }),
    }),
    {
      name: 'wallx_display_currency',
      partialize: (s) => ({ code: s.code, baseCode: s.baseCode, rates: s.rates, fetchedAt: s.fetchedAt }),
      // Corrupt persisted keys from old builds must not strand the app on a
      // bogus currency: invalid code/baseCode fall back to NGN, rates dropped.
      merge: (persisted: unknown, current: CurrencyState) => {
        const p = (persisted ?? {}) as Partial<CurrencyState>;
        const baseCode = isDisplayCurrency(p.baseCode) ? p.baseCode : current.baseCode;
        const code = isDisplayCurrency(p.code) ? p.code : baseCode;
        const ratesValid = p.rates && typeof p.rates === 'object';
        return {
          ...current,
          baseCode,
          code,
          rates: ratesValid ? p.rates! : {},
          fetchedAt: ratesValid ? (p.fetchedAt ?? null) : null,
        };
      },
    }
  )
);

setDisplaySnapshot({
  baseCode: useCurrencyStore.getState().baseCode, code: useCurrencyStore.getState().code,
  rates: useCurrencyStore.getState().rates,
});
useCurrencyStore.subscribe((s) => setDisplaySnapshot({ baseCode: s.baseCode, code: s.code, rates: s.rates }));
