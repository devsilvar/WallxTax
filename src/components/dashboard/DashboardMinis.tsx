import type { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';

/**
 * Placeholder for the lazily-loaded chart. Mirrors the real card's header,
 * KPI strip and chart height so nothing on the page jumps when Recharts lands.
 */
export function SalesExpenseChartSkeleton() {
  return (
    <div className='overflow-hidden rounded-t-none rounded-b-xl border border-gray-200/80 bg-white shadow-xs'>
      <div className='flex items-center gap-2 border-b border-purple-800/40 bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 px-4 py-3'>
        <div className='h-4 w-4 rounded bg-white/20' />
        <div className='h-3 w-44 rounded bg-white/20' />
      </div>
      <div className='grid grid-cols-2 gap-3 border-b border-gray-100 px-4 py-4 sm:grid-cols-4'>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className='space-y-2'>
            <div className='h-2.5 w-20 animate-pulse rounded bg-gray-100' />
            <div className='h-5 w-24 animate-pulse rounded bg-gray-100' />
            <div className='h-2 w-14 animate-pulse rounded bg-gray-50' />
          </div>
        ))}
      </div>
      <div className='flex h-[21.5rem] items-center justify-center'>
        <RefreshCw className='h-5 w-5 animate-spin text-gray-300' />
      </div>
    </div>
  );
}

/**
 * Shown in place of EmptyMini when a section's request failed. The distinction
 * matters: "no sales recorded yet" invites the user to start recording, while
 * "couldn't load" is a connection problem — telling them the wrong one sends
 * them off doing work that is already done.
 */
export function LoadFailureMini({
  label,
  onRetry,
}: {
  label: string;
  onRetry: () => void;
}) {
  return (
    <div className='rounded-xl bg-rose-50/40 py-8 text-center border border-rose-100/70'>
      <AlertCircle className='mx-auto h-7 w-7 text-rose-300' />
      <p className='mt-3 text-sm text-rose-700 font-medium'>
        {label} couldn&apos;t be loaded
      </p>
      <p className='text-[11px] text-rose-500/80 mt-1'>
        This is a connection problem, not an empty list.
      </p>
      <button
        type='button'
        onClick={onRetry}
        className='mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100'
      >
        <RefreshCw className='h-3 w-3' />
        Retry
      </button>
    </div>
  );
}

export function MetricRow({
  label,
  value,
  icon,
  bold,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  bold?: boolean;
}) {
  return (
    <div className='flex items-center justify-between group'>
      <div className='flex items-center gap-2.5'>
        <span className='transition-transform duration-200 group-hover:scale-110'>
          {icon}
        </span>
        <span className='text-[13px] text-gray-500'>{label}</span>
      </div>
      <span
        className={`text-[13px] tabular-nums ${bold ? 'font-bold text-gray-900 text-[14px]' : 'font-medium text-gray-600'}`}
      >
        {value}
      </span>
    </div>
  );
}

export function EmptyMini({
  icon: Icon,
  message,
  subMessage,
  linkTo,
  linkLabel,
}: {
  icon: ComponentType<{ className?: string }>;
  message: string;
  subMessage?: string;
  linkTo: string;
  linkLabel: string;
}) {
  return (
    <div className='rounded-xl bg-gradient-to-br from-gray-50 to-gray-100/50 py-8 text-center border border-gray-100/50'>
      <Icon className='mx-auto h-7 w-7 text-gray-300 animate-float' />
      <p className='mt-3 text-sm text-gray-400'>{message}</p>
      {subMessage && (
        <p className='text-[11px] text-gray-300 mt-1'>{subMessage}</p>
      )}
      <Link to={linkTo} className='mt-3 inline-block'>
        <Button
          size='sm'
          variant='secondary'
          subscriptionExempt={true}
          className='text-[13px] rounded-lg'
        >
          {linkLabel}
        </Button>
      </Link>
    </div>
  );
}
