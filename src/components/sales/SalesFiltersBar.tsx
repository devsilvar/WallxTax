import { Filter, XCircle } from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import type { Pagination } from '@/types/index.ts';
import { SOURCES, STATUSES, sourceLabel } from '@/components/sales/salesShared.tsx';

interface SalesFiltersBarProps {
  showFilters: boolean;
  onToggleFilters: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  pagination: Pagination | null;
  filterSearch: string;
  onFilterSearchChange: (val: string) => void;
  filterSource: string;
  onFilterSourceChange: (val: string) => void;
  filterStatus: string;
  onFilterStatusChange: (val: string) => void;
  filterMinAmount: string;
  onFilterMinAmountChange: (val: string) => void;
  filterMaxAmount: string;
  onFilterMaxAmountChange: (val: string) => void;
  filterStartDate: string;
  onFilterStartDateChange: (val: string) => void;
  filterEndDate: string;
  onFilterEndDateChange: (val: string) => void;
}

export default function SalesFiltersBar({
  showFilters,
  onToggleFilters,
  hasActiveFilters,
  onClearFilters,
  pagination,
  filterSearch,
  onFilterSearchChange,
  filterSource,
  onFilterSourceChange,
  filterStatus,
  onFilterStatusChange,
  filterMinAmount,
  onFilterMinAmountChange,
  filterMaxAmount,
  onFilterMaxAmountChange,
  filterStartDate,
  onFilterStartDateChange,
  filterEndDate,
  onFilterEndDateChange,
}: SalesFiltersBarProps) {
  return (
    <div className='space-y-3'>
      <div className='flex items-center gap-3'>
        <button
          onClick={onToggleFilters}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
            hasActiveFilters
              ? 'border-primary-300 bg-primary-50 text-primary-700'
              : 'border-gray-300 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Filter className='h-4 w-4' />
          Filters
          {hasActiveFilters && (
            <span className='ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-xs text-white'>
              {
                [
                  filterSearch,
                  filterMinAmount,
                  filterMaxAmount,
                  filterSource,
                  filterStatus,
                  filterStartDate,
                  filterEndDate,
                ].filter(Boolean).length
              }
            </span>
          )}
        </button>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className='inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700'
          >
            <XCircle className='h-4 w-4' /> Clear all
          </button>
        )}
        {pagination && (
          <span className='ml-auto font-body text-xs text-gray-400'>
            {pagination.total} total
          </span>
        )}
      </div>

      {showFilters && (
        <Card className='py-4'>
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
            <div className='space-y-1 sm:col-span-2 lg:col-span-2'>
              <label className='block text-xs font-medium text-gray-500'>
                Search
              </label>
              <input
                type='text'
                placeholder='Search by customer, description, reference...'
                value={filterSearch}
                onChange={(e) => onFilterSearchChange(e.target.value)}
                className='block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
              />
            </div>
            <div className='space-y-1'>
              <label className='block text-xs font-medium text-gray-500'>
                Payment Type
              </label>
              <select
                value={filterSource}
                onChange={(e) => onFilterSourceChange(e.target.value)}
                className='block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
              >
                <option value=''>All Payment Types</option>
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {sourceLabel(s)}
                  </option>
                ))}
              </select>
            </div>
            <div className='space-y-1'>
              <label className='block text-xs font-medium text-gray-500'>
                Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => onFilterStatusChange(e.target.value)}
                className='block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm capitalize focus:outline-none focus:ring-2 focus:ring-primary-500'
              >
                <option value=''>All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className='space-y-1'>
              <label className='block text-xs font-medium text-gray-500'>
                Min Amount (₦)
              </label>
              <input
                type='number'
                min='0'
                step='any'
                placeholder='0.00'
                value={filterMinAmount}
                onChange={(e) => onFilterMinAmountChange(e.target.value)}
                className='block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
              />
            </div>
            <div className='space-y-1'>
              <label className='block text-xs font-medium text-gray-500'>
                Max Amount (₦)
              </label>
              <input
                type='number'
                min='0'
                step='any'
                placeholder='0.00'
                value={filterMaxAmount}
                onChange={(e) => onFilterMaxAmountChange(e.target.value)}
                className='block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
              />
            </div>
            <div className='space-y-1'>
              <label className='block text-xs font-medium text-gray-500'>
                From
              </label>
              <input
                type='date'
                value={filterStartDate}
                onChange={(e) => onFilterStartDateChange(e.target.value)}
                className='block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
              />
            </div>
            <div className='space-y-1'>
              <label className='block text-xs font-medium text-gray-500'>
                To
              </label>
              <input
                type='date'
                value={filterEndDate}
                onChange={(e) => onFilterEndDateChange(e.target.value)}
                className='block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
              />
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
