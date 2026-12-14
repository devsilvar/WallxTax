import { useCurrencyStore } from '@/stores/currency.store';
import type { DisplayCurrency } from '@/lib/currency';

/**
 * Subscribes the calling component to the display currency and live rate snapshot.
 *
 * Formatting itself is a plain function and cannot subscribe, so every component
 * that renders money must call this, even when it ignores the return value.
 * Subscribing to `rates` ensures admin rate overrides or manual refreshes re-render
 * amounts immediately even when the selected currency code stays the same.
 */
export function useDisplayCurrency(): DisplayCurrency {
  useCurrencyStore((s) => s.baseCode);
  useCurrencyStore((s) => s.rates);
  return useCurrencyStore((s) => s.code);
}
