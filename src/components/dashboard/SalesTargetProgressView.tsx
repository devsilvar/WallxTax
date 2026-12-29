import { Link } from 'react-router-dom';
import { ArrowRight, Pencil } from 'lucide-react';

import { SALES_TARGET_STATUS } from '@/constants/salesTarget.ts';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import { formatNaira } from '@/lib/format.ts';
import type { SalesTargetMetrics, SalesTargetTone } from '@/utils/salesTarget.ts';

import { TargetHitIcon } from './TargetHitIcon.tsx';

type SalesTargetProgressViewProps = {
  monthName: string;
  metrics: SalesTargetMetrics;
  canUpdateSales: boolean;
  onEditClick: () => void;
};

const TONE_BADGE_CLASSES: Record<SalesTargetTone, string> = {
  emerald: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/90',
  amber: 'bg-amber-50/90 text-amber-700 border-amber-200/90',
  red: 'bg-rose-50/90 text-rose-700 border-rose-200/90',
};

const TONE_DOT_CLASSES: Record<SalesTargetTone, string> = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-rose-500',
};

const TONE_NUDGE_CLASSES: Record<SalesTargetTone, string> = {
  emerald: 'text-emerald-700',
  amber: 'text-amber-700',
  red: 'text-rose-700',
};

const TONE_PROGRESS_CLASSES: Record<SalesTargetTone, string> = {
  emerald:
    '[&::-webkit-progress-value]:bg-emerald-500 [&::-moz-progress-bar]:bg-emerald-500',
  amber:
    '[&::-webkit-progress-value]:bg-amber-500 [&::-moz-progress-bar]:bg-amber-500',
  red:
    '[&::-webkit-progress-value]:bg-rose-500 [&::-moz-progress-bar]:bg-rose-500',
};

/**
 * Displays monthly sales target progress bar, pace status, days left,
 * projection (hidden on day 1), and quick link to log sales on a luminous
 * pearl-lavender surface distinct from plain white cards and the dark hero.
 */
export function SalesTargetProgressView({
  monthName,
  metrics,
  canUpdateSales,
  onEditClick,
}: SalesTargetProgressViewProps) {
  useDisplayCurrency();
  const daysLeftLabel =
    metrics.daysLeft === 1 ? '1 day left' : `${metrics.daysLeft} days left`;
  const needsNudge =
    (metrics.status === SALES_TARGET_STATUS.BEHIND ||
      metrics.status === SALES_TARGET_STATUS.WAY_BEHIND) &&
    metrics.paceGap > 0;

  return (
    <div className='type-brand font-heading rounded-2xl border border-primary-200/80 bg-gradient-to-br from-white via-[#fbf9ff] to-[#f2ecff] px-4 py-4 sm:px-5 shadow-xs'>
      <div className='space-y-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <span className='flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary-600 to-primary-800 text-white shadow-xs shrink-0'>
              <TargetHitIcon className='h-5 w-5' />
            </span>
            <h3 className='text-sm font-semibold text-gray-900 tracking-tight truncate'>
              {monthName} sales target
            </h3>
            {canUpdateSales && (
              <button
                type='button'
                onClick={onEditClick}
                aria-label='Edit monthly sales target'
                className='inline-flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-primary-100/70 hover:text-primary-700 transition-colors cursor-pointer'
              >
                <Pencil className='h-3.5 w-3.5' aria-hidden='true' />
              </button>
            )}
          </div>

          <div className='flex items-center gap-2 shrink-0'>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TONE_BADGE_CLASSES[metrics.tone]}`}
            >
              <span
                aria-hidden='true'
                className={`h-1.5 w-1.5 rounded-full ${TONE_DOT_CLASSES[metrics.tone]}`}
              />
              {metrics.statusLabel}
            </span>
            <span className='rounded-full border border-primary-200/75 bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 tabular-nums shadow-2xs'>
              {daysLeftLabel}
            </span>
          </div>
        </div>

        <progress
          aria-label='Sales target progress'
          aria-valuenow={Math.round(metrics.barWidthPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          value={metrics.barWidthPct}
          max={100}
          className={`block h-1.5 w-full appearance-none border-0 overflow-hidden rounded-full bg-primary-950/10 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-primary-950/10 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:transition-all [&::-webkit-progress-value]:duration-500 [&::-moz-progress-bar]:rounded-full ${TONE_PROGRESS_CLASSES[metrics.tone]}`}
        />

        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs'>
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0'>
            <span className='text-sm font-bold text-gray-900 tabular-nums tracking-tight'>
              {metrics.percentRounded}% · {formatNaira(metrics.actualSales, true)}{' '}
              <span className='font-medium text-gray-500'>
                / {formatNaira(metrics.targetAmount, true)}
              </span>
            </span>
            {metrics.projectedAmount !== null && (
              <span className='text-gray-600 font-medium tabular-nums'>
                Projected: {formatNaira(metrics.projectedAmount, true)}
              </span>
            )}
            {needsNudge && (
              <span
                className={`font-medium tabular-nums ${TONE_NUDGE_CLASSES[metrics.tone]}`}
              >
                {formatNaira(metrics.paceGap, true)} more this week gets you
                back on pace
              </span>
            )}
          </div>

          <Link
            to='/sales'
            className='inline-flex items-center gap-1 rounded-full border border-primary-200/90 bg-white px-3 py-1 text-xs font-semibold text-primary-700 shadow-2xs hover:bg-primary-50 hover:border-primary-300 transition-colors shrink-0 self-start sm:self-auto'
          >
            <span>Log sale</span>
            <ArrowRight className='h-3.5 w-3.5' aria-hidden='true' />
          </Link>
        </div>
      </div>
    </div>
  );
}
