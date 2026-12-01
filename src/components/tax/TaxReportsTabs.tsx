import { BarChart3, CreditCard, ListChecks } from 'lucide-react';

export type TaxReportsTabKey = 'reports' | 'analytics' | 'payments';

export function TaxReportsTabs({
  value,
  onChange,
}: {
  value: TaxReportsTabKey;
  onChange: (t: TaxReportsTabKey) => void;
}) {
  const base =
    'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2';
  const active = 'bg-primary-600 text-white shadow-sm';
  const inactive =
    'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50';

  return (
    <div role='tablist' aria-label='Tax views' className='flex flex-wrap gap-2'>
      <button
        role='tab'
        aria-selected={value === 'reports'}
        className={`${base} ${value === 'reports' ? active : inactive}`}
        onClick={() => onChange('reports')}
      >
        <ListChecks className='h-4 w-4' /> Reports
      </button>
      <button
        role='tab'
        aria-selected={value === 'analytics'}
        className={`${base} ${value === 'analytics' ? active : inactive}`}
        onClick={() => onChange('analytics')}
      >
        <BarChart3 className='h-4 w-4' /> Analytics
      </button>
      <button
        role='tab'
        aria-selected={value === 'payments'}
        className={`${base} ${value === 'payments' ? active : inactive}`}
        onClick={() => onChange('payments')}
      >
        <CreditCard className='h-4 w-4' /> Receipts &amp; Payments
      </button>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className='space-y-4'>
      <div className='h-24 animate-pulse rounded-lg bg-gray-100' />
      <div className='h-80 animate-pulse rounded-lg bg-gray-100' />
    </div>
  );
}
