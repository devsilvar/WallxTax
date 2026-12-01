import { AlertCircle } from 'lucide-react';

export type SalesTabKey = 'daily' | 'monthly' | 'unverified';

interface SalesTabsProps {
  tab: SalesTabKey;
  onSelectTab: (t: SalesTabKey) => void;
}

export default function SalesTabs({ tab, onSelectTab }: SalesTabsProps) {
  return (
    /* Daily / Monthly / Unverified tabs — default is Daily (no URL param) */
    <div className='flex w-fit gap-1 rounded-lg bg-gray-100 p-1'>
      <button
        onClick={() => onSelectTab('daily')}
        className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
          tab === 'daily'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        Daily
      </button>
      <button
        onClick={() => onSelectTab('monthly')}
        className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
          tab === 'monthly'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        Monthly
      </button>
      <button
        onClick={() => onSelectTab('unverified')}
        className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
          tab === 'unverified'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <AlertCircle className='h-4 w-4 text-amber-500' />
        Unverified Inflows
      </button>
    </div>
  );
}
