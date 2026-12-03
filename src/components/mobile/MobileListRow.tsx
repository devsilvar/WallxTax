import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

type MobileListRowProps = {
  title: string;
  subtitle?: string;
  meta?: string;
  amount: ReactNode;
  badge?: ReactNode;
  leading?: ReactNode;
  actions?: ReactNode;
  onClick?: () => void;
};

export function MobileListRow({
  title,
  subtitle,
  meta,
  amount,
  badge,
  leading,
  actions,
  onClick,
}: MobileListRowProps) {
  const content = (
    <div className='flex items-start justify-between gap-3'>
      <div className='flex min-w-0 flex-1 items-start gap-2.5'>
        {leading && <div className='mt-0.5 shrink-0'>{leading}</div>}
        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-1.5'>
            <span className='truncate text-sm font-semibold text-gray-900'>
              {title}
            </span>
            {badge}
          </div>
          {subtitle && (
            <p className='mt-0.5 truncate text-xs text-gray-600'>{subtitle}</p>
          )}
          {meta && (
            <p className='mt-1 text-[11px] font-body text-gray-400'>{meta}</p>
          )}
        </div>
      </div>

      <div className='flex shrink-0 items-center gap-2 text-right'>
        <div>
          <div className='text-sm font-bold text-gray-900 tabular-nums'>
            {amount}
          </div>
        </div>
        {actions}
        {onClick && !actions && (
          <ChevronRight className='h-4 w-4 text-gray-300' />
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type='button'
        onClick={onClick}
        className='w-full rounded-xl border border-gray-200/90 bg-white p-3.5 text-left shadow-2xs transition-colors hover:border-gray-300 active:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
      >
        {content}
      </button>
    );
  }

  return (
    <div className='rounded-xl border border-gray-200/90 bg-white p-3.5 shadow-2xs'>
      {content}
    </div>
  );
}
