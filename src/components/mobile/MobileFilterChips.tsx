import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';

export type FilterChipItem = {
  id: string;
  label: string;
  onRemove?: () => void;
};

type MobileFilterChipsProps = {
  activeCount: number;
  chips: FilterChipItem[];
  onOpenFilters: () => void;
  onClearAll?: () => void;
  resultLabel?: string;
};

export function MobileFilterChips({
  activeCount,
  chips,
  onOpenFilters,
  onClearAll,
  resultLabel,
}: MobileFilterChipsProps) {
  return (
    <div className='space-y-2 md:hidden'>
      <div className='flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar'>
        <button
          type='button'
          onClick={onOpenFilters}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
            activeCount > 0
              ? 'border-primary-300 bg-primary-50 text-primary-700'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <SlidersHorizontal className='h-3.5 w-3.5' />
          <span>Filters</span>
          {activeCount > 0 && (
            <span className='inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary-600 px-1 text-[11px] font-bold text-white'>
              {activeCount}
            </span>
          )}
          <ChevronDown className='h-3.5 w-3.5 opacity-70' />
        </button>

        {chips.map((chip) => (
          <span
            key={chip.id}
            className='inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full border border-primary-200 bg-primary-50/70 pl-3 pr-1.5 py-1 text-xs font-medium text-primary-800'
          >
            <span className='max-w-[160px] truncate'>{chip.label}</span>
            {chip.onRemove && (
              <button
                type='button'
                onClick={chip.onRemove}
                aria-label={`Remove filter ${chip.label}`}
                className='flex h-7 w-7 items-center justify-center rounded-full text-primary-600 hover:bg-primary-100'
              >
                <X className='h-3.5 w-3.5' />
              </button>
            )}
          </span>
        ))}

        {activeCount > 0 && onClearAll && (
          <button
            type='button'
            onClick={onClearAll}
            className='inline-flex min-h-[44px] shrink-0 items-center px-2.5 text-xs font-medium text-gray-500 hover:text-gray-800'
          >
            Clear all
          </button>
        )}
      </div>

      {resultLabel && (
        <p className='text-xs font-body text-gray-500'>{resultLabel}</p>
      )}
    </div>
  );
}
