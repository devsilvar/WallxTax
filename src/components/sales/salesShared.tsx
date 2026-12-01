import { paymentTypeLabel } from '@/lib/paymentTypes.ts';

// 'manual' is retired from the UI (migration 20260904120000_retire_manual_source
// mapped legacy no-reference rows to 'cash'); rows that kept 'manual' still
// render via paymentTypeLabel's 'Cash (legacy)' mapping.
export const SOURCES = [
  'bank_transfer',
  'paycode',
  'pos',
  'online_store',
  'cash',
  'invoice',
  'credit',
  'store_voucher',
] as const;

// Fixed box order for the daily strip — every payment type always has a home,
// even at ₦0 (dimmed), so the layout doesn't reshuffle through the day.
export const DAILY_SOURCES = [
  'cash',
  'pos',
  'bank_transfer',
  'paycode',
  'online_store',
  'invoice',
  'credit',
  'store_voucher',
] as const;

export const STATUSES = ['confirmed', 'completed', 'pending', 'reversed', 'disputed'] as const;

export function statusBadge(s: string) {
  const m: Record<string, string> = {
    confirmed: 'bg-green-100 text-green-700',
    completed: 'bg-green-100 text-green-700',
    pending: 'bg-yellow-100 text-yellow-700',
    reversed: 'bg-red-100 text-red-700',
    disputed: 'bg-orange-100 text-orange-700',
  };
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${m[s] || 'bg-gray-100 text-gray-600'}`}
    >
      {s}
    </span>
  );
}

export function sourceLabel(s: string) {
  return paymentTypeLabel(s);
}

// ─── Types ──────────────────────────────────────────────────

export type SourceBreakdown = {
  source: string;
  total: number;
  count: number;
};

export type SalesSummary = {
  month: number;
  year: number;
  totalSales: number;
  transactionCount: number;
  sourceBreakdown: SourceBreakdown[];
};

// Shape returned by GET /sales/daily (sales.service.getDailySummary)
export type DailySale = {
  id: string;
  amount: string;
  source: string;
  status: string;
  description: string | null;
  customerName: string | null;
  transactionDate: string;
  referenceId: string | null;
  itemsCount?: number;
  needsVerification?: boolean;
};

export type DailySalesSummary = {
  date: string;
  totalSales: number;
  transactionCount: number;
  sourceBreakdown: SourceBreakdown[];
  transactions: DailySale[];
};

// ─── Source color map for the breakdown bar ─────────────────

export const SOURCE_COLORS: Record<string, string> = {
  bank_transfer: 'bg-blue-500',
  paycode: 'bg-purple-500',
  pos: 'bg-amber-500',
  online_store: 'bg-emerald-500',
  manual: 'bg-gray-400',
  cash: 'bg-green-600',
  invoice: 'bg-indigo-500',
  credit: 'bg-amber-600',
  store_voucher: 'bg-teal-500',
};
