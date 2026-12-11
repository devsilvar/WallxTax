/**
 * Display currency — PRESENTATION ONLY.
 *
 * Stored amounts are in business base currency (snapshot.baseCode); formatMoney converts base->display via NGN pivot (amount*NGNperBase/NGNperDisplay), identity when equal. Nothing here may be used to build a request payload.
 * Never convert: amount inputs, payment initiation, subscription checkout,
 * PDFs, emails, exports, public pages, tax constants, admin portal.
 */

export const DISPLAY_CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'CAD', 'GHS', 'KES', 'ZAR', 'EGP', 'TZS'] as const;
export type DisplayCurrency = (typeof DISPLAY_CURRENCIES)[number];

export const CURRENCY_META: Record<
  DisplayCurrency,
  { name: string; symbol: string; locale: string; currencyDisplay: 'narrowSymbol' | 'symbol' }
> = {
  NGN: { name: 'Nigerian Naira', symbol: '₦', locale: 'en-NG', currencyDisplay: 'narrowSymbol' },
  USD: { name: 'US Dollar', symbol: '$', locale: 'en-US', currencyDisplay: 'narrowSymbol' },
  GBP: { name: 'British Pound', symbol: '£', locale: 'en-GB', currencyDisplay: 'narrowSymbol' },
  EUR: { name: 'Euro', symbol: '€', locale: 'en-IE', currencyDisplay: 'narrowSymbol' },
  // en-US + symbol is deliberate: en-CA renders CAD as "$" and collides with USD.
  CAD: { name: 'Canadian Dollar', symbol: 'CA$', locale: 'en-US', currencyDisplay: 'symbol' },
GHS: { name: 'Ghanaian Cedi', symbol: 'GH₵', locale: 'en-GH', currencyDisplay: 'narrowSymbol' },
KES: { name: 'Kenyan Shilling', symbol: 'KSh', locale: 'en-KE', currencyDisplay: 'narrowSymbol' },
ZAR: { name: 'South African Rand', symbol: 'R', locale: 'en-ZA', currencyDisplay: 'narrowSymbol' },
EGP: { name: 'Egyptian Pound', symbol: 'E£', locale: 'en-EG', currencyDisplay: 'narrowSymbol' },
TZS: { name: 'Tanzanian Shilling', symbol: 'TSh', locale: 'en-TZ', currencyDisplay: 'narrowSymbol' },
};

export function isDisplayCurrency(value: unknown): value is DisplayCurrency {
  return typeof value === 'string' && (DISPLAY_CURRENCIES as readonly string[]).includes(value);
}

let snapshot: { baseCode: DisplayCurrency; code: DisplayCurrency; rates: Record<string, number> } = { baseCode: 'NGN', code: 'NGN', rates: {} };

export function setDisplaySnapshot(next: { baseCode?: DisplayCurrency; code: DisplayCurrency; rates: Record<string, number> }) {
  snapshot = { baseCode: next.baseCode ?? 'NGN', code: next.code, rates: next.rates };
}

export function getBaseCurrency(): DisplayCurrency {
  return snapshot.baseCode;
}

/** Active-business base is NGN. Business authority only — never user country. */
export function isNgBase(): boolean {
  return snapshot.baseCode === 'NGN';
}

export function getBaseSymbol(): string {
 return CURRENCY_META[snapshot.baseCode].symbol;
}

export function getDisplayCurrency(): DisplayCurrency {
  return snapshot.code;
}

export function getDisplayRates(): Record<string, number> {
  return snapshot.rates;
}

/** NGN per 1 unit of `code`. `null` when the rate is missing or unusable. */
export function ngnRateFor(code: DisplayCurrency): number | null {
  if (code === 'NGN') return 1;
  const rate = snapshot.rates[code];
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

function toNumber(amount: number | string | null | undefined): number {
  if (amount === null || amount === undefined || amount === '') return 0;
  const n = typeof amount === 'string' ? parseFloat(amount) : amount;
  return Number.isFinite(n) ? n : 0;
}

export function formatMoney(
  amount: number | string | null | undefined,
  code: DisplayCurrency = snapshot.code,
  opts: { compact?: boolean; decimals?: number } = {}
): string {
  const num = toNumber(amount);
  const rate = ngnRateFor(code);
  const baseRate = ngnRateFor(snapshot.baseCode);

  // No rate ⇒ render base currency. Never print a foreign symbol over an unconverted number.
  const effective: DisplayCurrency = rate === null || baseRate === null ? snapshot.baseCode : code;
  const value = rate === null || baseRate === null ? num : (num * baseRate) / rate;
  const meta = CURRENCY_META[effective];

  if (opts.compact && effective === 'NGN' && snapshot.baseCode === 'NGN') {
    // Preserve the exact NGN compact output the app ships today.
    if (Math.abs(value) >= 1_000_000) return `₦${(value / 1_000_000).toFixed(1)}M`;
    if (Math.abs(value) >= 1_000) return `₦${(value / 1_000).toFixed(1)}K`;
  }

  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: effective,
    currencyDisplay: meta.currencyDisplay,
    notation: opts.compact ? 'compact' : 'standard',
    minimumFractionDigits: opts.decimals ?? 2,
    maximumFractionDigits: opts.decimals ?? 2,
  }).format(value);
}

/** Invoice documents may carry a foreign currency; those are formatted, never converted. */
export function formatInvoiceMoney(
  invoice: { currency?: string | null },
  amount: number | string | null | undefined
): string {
  const code = (invoice.currency || snapshot.baseCode).toUpperCase();
  if (code === snapshot.baseCode) return formatMoney(amount);

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(toNumber(amount));
  } catch {
    return formatMoney(amount);
  }
}
