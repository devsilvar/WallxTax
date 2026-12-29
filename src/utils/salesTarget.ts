import {
  SALES_TARGET_BEHIND_RATIO,
  SALES_TARGET_MAX_AMOUNT,
  SALES_TARGET_MIN_AMOUNT,
  SALES_TARGET_ON_TRACK_RATIO,
  SALES_TARGET_STATUS,
} from '@/constants/salesTarget';
import type { SalesTargetData } from '@/types/index.ts';

export type SalesTargetStatus =
  (typeof SALES_TARGET_STATUS)[keyof typeof SALES_TARGET_STATUS];

export type SalesTargetTone = 'emerald' | 'amber' | 'red';

export type SalesTargetMetrics = {
  targetAmount: number;
  actualSales: number;
  percentExact: number;
  percentRounded: number;
  barWidthPct: number;
  expectedPace: number;
  daysLeft: number;
  projectedAmount: number | null;
  paceGap: number;
  status: SalesTargetStatus;
  statusLabel: string;
  tone: SalesTargetTone;
};

export type ParsedTargetAmount = {
  value: number | null;
  error: string | null;
};

/**
 * Formats a "YYYY-MM" UTC month key into a display month name (e.g. "December").
 */
export function formatTargetMonthName(monthKey: string): string {
  const parts = monthKey.split('-');
  const year = Number(parts[0]);
  const monthNum = Number(parts[1]);
  if (!Number.isInteger(year) || !Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
    return 'this month';
  }
  const date = new Date(Date.UTC(year, monthNum - 1, 1));
  return date.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
}

/**
 * Validates and parses a user-entered target amount string (NGN).
 */
export function parseTargetAmountInput(raw: string): ParsedTargetAmount {
  const cleaned = raw.replace(/[\s,₦]/g, '').trim();
  if (!cleaned) {
    return { value: null, error: 'Enter a sales target amount.' };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return { value: null, error: 'Enter a valid number.' };
  }
  if (num < SALES_TARGET_MIN_AMOUNT) {
    return { value: null, error: 'Target must be greater than ₦0.' };
  }
  if (num > SALES_TARGET_MAX_AMOUNT) {
    return { value: null, error: 'Target cannot exceed ₦999,999,999.99.' };
  }
  const rounded = Math.round(num * 100) / 100;
  return { value: rounded, error: null };
}

/**
 * Computes progress percentage, pace status, remaining days, and projection
 * from server-authoritative sales target data. Returns null when no target is set.
 */
export function computeSalesTargetMetrics(
  data: SalesTargetData
): SalesTargetMetrics | null {
  if (!data.target || data.target.amount <= 0) {
    return null;
  }

  const targetAmount = data.target.amount;
  const actualSales = Math.max(0, data.monthToDateSales);
  const daysInMonth = Math.max(1, data.daysInMonth);
  const dayOfMonth = Math.max(1, Math.min(data.dayOfMonth, daysInMonth));

  const percentExact = (actualSales / targetAmount) * 100;
  const percentRounded = Math.round(percentExact);
  const barWidthPct = Math.min(100, Math.max(0, percentExact));
  const expectedPace = (targetAmount * dayOfMonth) / daysInMonth;
  const daysLeft = Math.max(0, daysInMonth - dayOfMonth);
  const projectedAmount =
    dayOfMonth > 1 ? Math.round((actualSales / dayOfMonth) * daysInMonth) : null;
  const paceGap = Math.max(0, Math.ceil(expectedPace - actualSales));

  let status: SalesTargetStatus;
  let statusLabel: string;
  let tone: SalesTargetTone;

  if (actualSales >= targetAmount) {
    status = SALES_TARGET_STATUS.REACHED;
    statusLabel = 'Target reached';
    tone = 'emerald';
  } else if (actualSales >= SALES_TARGET_ON_TRACK_RATIO * expectedPace) {
    status = SALES_TARGET_STATUS.ON_TRACK;
    statusLabel = 'On track';
    tone = 'emerald';
  } else if (actualSales >= SALES_TARGET_BEHIND_RATIO * expectedPace) {
    status = SALES_TARGET_STATUS.BEHIND;
    statusLabel = 'Behind';
    tone = 'amber';
  } else {
    status = SALES_TARGET_STATUS.WAY_BEHIND;
    statusLabel = 'Way behind';
    tone = 'red';
  }

  return {
    targetAmount,
    actualSales,
    percentExact,
    percentRounded,
    barWidthPct,
    expectedPace,
    daysLeft,
    projectedAmount,
    paceGap,
    status,
    statusLabel,
    tone,
  };
}
