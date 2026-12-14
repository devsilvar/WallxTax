import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, RefreshCw } from 'lucide-react';
import {
  CURRENCY_META,
  DISPLAY_CURRENCIES,
  type DisplayCurrency,
} from '@/lib/currency';
import { formatNgn, formatDate } from '@/lib/format';
import { useCurrencyStore } from '@/stores/currency.store';

const AFRICAN_CURRENCIES: DisplayCurrency[] = ['NGN', 'GHS', 'KES', 'ZAR', 'EGP', 'TZS'];
const GLOBAL_CURRENCIES: DisplayCurrency[] = ['USD', 'GBP', 'EUR', 'CAD'];

const CHIP_CLASSES: Record<DisplayCurrency, string> = {
  NGN: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  USD: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  GBP: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  EUR: 'bg-indigo-50 text-indigo-700 ring-indigo-600/15',
  CAD: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  GHS: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  KES: 'bg-lime-50 text-lime-700 ring-lime-600/15',
  ZAR: 'bg-cyan-50 text-cyan-700 ring-cyan-600/15',
  EGP: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/15',
  TZS: 'bg-teal-50 text-teal-700 ring-teal-600/15',
};

export default function CurrencySwitcher() {
  const code = useCurrencyStore((s) => s.code);
  const baseCode = useCurrencyStore((s) => s.baseCode);
  const rates = useCurrencyStore((s) => s.rates);
  const stale = useCurrencyStore((s) => s.stale);
  const fetchedAt = useCurrencyStore((s) => s.fetchedAt);
  const loading = useCurrencyStore((s) => s.loading);
  const setCurrency = useCurrencyStore((s) => s.setCurrency);
  const fetchRates = useCurrencyStore((s) => s.fetchRates);

  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const active = CURRENCY_META[code] ?? CURRENCY_META.NGN;
  const baseMeta = CURRENCY_META[baseCode] ?? CURRENCY_META.NGN;
  const baseLabel = baseCode === 'NGN' ? 'Naira (₦)' : `${baseMeta.name} (${baseMeta.symbol})`;
  const hasAnyRate = DISPLAY_CURRENCIES.some((c) => c !== 'NGN' && (rates[c] ?? 0) > 0);
  const converting = code !== baseCode;

  const choose = (next: DisplayCurrency) => {
    setOpen(false);
    void setCurrency(next);
  };

  const renderRow = (c: DisplayCurrency) => {
    const meta = CURRENCY_META[c];
    const isActive = c === code;
    const rate = rates[c] ?? 0;
    const disabled = c !== 'NGN' && rate <= 0;

    return (
      <li key={c}>
        <button
          type="button"
          role="menuitemradio"
          aria-checked={isActive}
          disabled={disabled}
          onClick={() => choose(c)}
          className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 ${
            isActive ? 'bg-primary-50/80' : 'hover:bg-gray-50'
          } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
        >
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ring-1 ring-inset ${CHIP_CLASSES[c]}`}
          >
            {meta.symbol}
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-gray-900">
              {meta.name}
            </span>
            <span className="mt-0.5 block truncate text-[11px] tabular-nums text-gray-500">
              {c === baseCode
                ? 'Base currency'
                : rate > 0
                  ? `1 ${c} ≈ ${formatNgn(rate)}`
                  : 'Rate unavailable'}
            </span>
          </span>

          {isActive ? (
            <Check className="h-4 w-4 shrink-0 text-primary-600" strokeWidth={3} />
          ) : (
            <span className="shrink-0 text-[10px] font-bold tracking-wide text-gray-400">
              {c}
            </span>
          )}
        </button>
      </li>
    );
  };

  const toggleMenu = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      void fetchRates();
    }
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-label="Change display currency"
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex min-h-[44px] sm:min-h-0 sm:h-9 items-center gap-1.5 rounded-full border pl-1.5 pr-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:px-2 sm:text-sm ${
          converting
            ? 'border-primary-200 bg-primary-50/60 text-primary-900 hover:bg-primary-50'
            : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
        }`}
      >
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-1 ring-inset sm:h-6 sm:w-6 ${CHIP_CLASSES[code]}`}
        >
          {active.symbol}
        </span>
        <span className="hidden sm:inline">{code}</span>
        {converting && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
            aria-hidden="true"
            title="Amounts are being converted"
          />
        )}
        <ChevronDown className="h-3.5 w-3.5 text-gray-400" strokeWidth={2.5} />
      </button>

      {open && (
        <div
          ref={panelRef}
          role="menu"
          aria-label="Display currency"
          className="animate-in fixed inset-x-3 top-app-popover flex max-h-[calc(100dvh-5.5rem)] flex-col sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 z-50 sm:mt-2 sm:max-h-[min(80vh,34rem)] sm:w-80 overflow-hidden rounded-2xl bg-white shadow-xl shadow-gray-900/10 ring-1 ring-gray-950/5"
        >
          <div className="shrink-0 px-4 pb-2 pt-3.5">
            <p className="text-sm font-bold text-gray-900">Display currency</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-gray-500">
              Everything you see converts instantly — your records stay untouched.
            </p>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-1 sm:max-h-[340px]">
            <p className="px-4 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Africa
            </p>
            <ul>{AFRICAN_CURRENCIES.map(renderRow)}</ul>

            <p className="border-t border-gray-100 px-4 pb-1 pt-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Global
            </p>
            <ul>{GLOBAL_CURRENCIES.map(renderRow)}</ul>
          </div>

          <div className="shrink-0 border-t border-gray-100 bg-gray-50/80 px-4 py-2.5">
            {stale && (
              <p className="mb-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-700">
                Rates may be outdated.
              </p>
            )}
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] leading-relaxed text-gray-500">
                {!hasAnyRate
                  ? 'Rates unavailable — showing base currency.'
                  : fetchedAt
                    ? `Rates updated ${formatDate(new Date(fetchedAt))}`
                    : 'Rates not loaded yet'}
              </p>
              <button
                type="button"
                role="menuitem"
                onClick={() => void fetchRates(true)}
                disabled={loading}
                aria-busy={loading}
                aria-label="Refresh rates"
                className="flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-primary-600 transition-colors hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Refreshing…' : 'Refresh'}
              </button>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-gray-400">
              Display only — transactions and tax filings stay in {baseLabel}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}