import { AlertCircle, FileText, Pencil, Plus, Receipt } from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import Button from '@/components/ui/Button.tsx';
import EmptyState from '@/components/ui/EmptyState.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import { TableSkeleton } from '@/components/ui/Skeleton.tsx';
import { formatDate, formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import { sourceLabel, statusBadge } from '@/components/sales/salesShared.tsx';
import type { SalesTransaction } from '@/types/index.ts';

interface SalesMonthlyTableProps {
  error: string | null;
  isLoading: boolean;
  sales: SalesTransaction[];
  downloadingReceiptId: string | null;
  writesBlocked: boolean;
  onRetry: () => void;
  onSelectSale: (s: SalesTransaction) => void;
  onDownloadReceipt: (s: SalesTransaction) => void;
  onEditSale: (s: SalesTransaction) => void;
  onAddSale?: () => void;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
}

export default function SalesMonthlyTable({
  error,
  isLoading,
  sales,
  downloadingReceiptId,
  writesBlocked,
  onRetry,
  onSelectSale,
  onDownloadReceipt,
  onEditSale,
  onAddSale,
  hasActiveFilters = false,
  onClearFilters,
}: SalesMonthlyTableProps) {
  useDisplayCurrency();

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (isLoading) {
    return <TableSkeleton rows={6} columns={6} />;
  }

  if (sales.length === 0) {
    // A filtered zero and a first-run zero need different copy. Telling a user
    // with active filters to "record your first sale" is wrong.
    if (hasActiveFilters) {
      return (
        <EmptyState
          icon={Receipt}
          title='No matching sales'
          message='No sale in this period matches your filters.'
        >
          {onClearFilters && (
            <Button size='sm' variant='secondary' onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
        </EmptyState>
      );
    }

    return (
      <EmptyState
        icon={Receipt}
        title='No sales yet'
        message='Record what you sold today. Each sale feeds your profit and tax figures.'
      >
        {onAddSale && (
          <Button size='sm' onClick={onAddSale}>
            <Plus className='h-3.5 w-3.5' /> Record your first sale
          </Button>
        )}
      </EmptyState>
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className='hidden md:block rounded-md border border-gray-200 bg-white shadow-sm overflow-x-auto'>
        <table className='w-full'>
          <thead>
            <tr className='border-b border-gray-100 text-left text-xs font-medium uppercase tracking-wider text-gray-400'>
              <th className='px-4 py-3'>Date</th>
              <th className='px-4 py-3'>Description</th>
              <th className='px-4 py-3'>Payment Type</th>
              <th className='px-4 py-3 text-right'>Amount</th>
              <th className='px-4 py-3'>Status</th>
              <th className='px-4 py-3 text-right'>Actions</th>
            </tr>
          </thead>
          <tbody className='font-body text-sm'>
            {sales.map((s) => (
              <tr
                key={s.id}
                onClick={() => onSelectSale(s)}
                className='border-b border-gray-50 hover:bg-gray-50 cursor-pointer'
              >
                <td className='px-4 py-3 text-gray-600'>
                  {formatDate(s.transactionDate)}
                </td>
                <td className='px-4 py-3 text-gray-700'>
                  <div className='flex items-center gap-1.5 flex-wrap'>
                    <span>{s.description || '—'}</span>
                    {(s.itemsCount ?? 0) > 0 && (
                      <span className='inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-50 text-primary-700'>
                        · {s.itemsCount} {s.itemsCount === 1 ? 'item type' : 'item types'}
                      </span>
                    )}
                    {s.needsVerification && (
                      <span className='inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300'>
                        <AlertCircle className='h-3 w-3 text-amber-600' />
                        Unverified
                      </span>
                    )}
                  </div>
                </td>
                <td className='px-4 py-3 capitalize text-gray-600'>
                  {sourceLabel(s.source)}
                </td>
                <td className='px-4 py-3 text-right font-semibold text-gray-900'>
                  {formatNaira(Number(s.amount))}
                </td>
                <td className='px-4 py-3'>{statusBadge(s.status)}</td>
                <td className='px-4 py-3 text-right' onClick={(e) => e.stopPropagation()}>
                  <div className='flex items-center justify-end gap-1'>
                    <button
                      onClick={() => onDownloadReceipt(s)}
                      disabled={downloadingReceiptId === s.id}
                      className='rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors'
                      title='Download Receipt (PDF)'
                    >
                      <FileText className='h-4 w-4' />
                    </button>
                    <button
                      onClick={() => onEditSale(s)}
                      disabled={writesBlocked}
                      className='rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
                      title={writesBlocked ? 'Upgrade your plan to enable this action' : 'Edit Sale'}
                    >
                      <Pencil className='h-4 w-4' />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className='md:hidden space-y-3'>
        {sales.map((s) => (
          <Card
            key={s.id}
            className='p-4 cursor-pointer hover:shadow-md transition-shadow'
            onClick={() => onSelectSale(s)}
          >
            <div className='flex items-start justify-between gap-3'>
              <div className='min-w-0 flex-1'>
                <div className='flex items-center gap-2 flex-wrap'>
                  <span className='font-semibold text-gray-900'>
                    {formatNaira(Number(s.amount))}
                  </span>
                  {statusBadge(s.status)}
                </div>
                <div className='mt-1 text-sm text-gray-600 truncate flex items-center gap-1.5'>
                  <span>{s.description || '—'}</span>
                  {(s.itemsCount ?? 0) > 0 && (
                    <span className='inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-50 text-primary-700'>
                      · {s.itemsCount} {s.itemsCount === 1 ? 'item type' : 'item types'}
                    </span>
                  )}
                </div>
                <p className='mt-1 text-xs text-gray-400'>
                  {formatDate(s.transactionDate)} ·{' '}
                  <span className='capitalize'>
                    {sourceLabel(s.source)}
                  </span>
                </p>
              </div>
              <div className='flex items-center gap-1 shrink-0' onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => onDownloadReceipt(s)}
                  disabled={downloadingReceiptId === s.id}
                  className='flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors'
                  title='Download Receipt (PDF)'
                >
                  <FileText className='h-4 w-4' />
                </button>
                <button
                  onClick={() => onEditSale(s)}
                  disabled={writesBlocked}
                  className='flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
                  title={writesBlocked ? 'Upgrade your plan to enable this action' : 'Edit Sale'}
                >
                  <Pencil className='h-4 w-4' />
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
