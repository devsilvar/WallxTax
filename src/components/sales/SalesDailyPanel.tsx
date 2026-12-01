import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Pencil,
  Receipt,
} from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import { formatDate, formatNaira } from '@/lib/format';
import { paymentTypeLabel } from '@/lib/paymentTypes.ts';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import {
  DAILY_SOURCES,
  statusBadge,
  type DailySale,
  type DailySalesSummary,
} from '@/components/sales/salesShared.tsx';

interface SalesDailyPanelProps {
  dailyDate: string;
  todayStr: string;
  dailyLoading: boolean;
  daily: DailySalesSummary | null;
  downloadingReceiptId: string | null;
  writesBlocked: boolean;
  onShiftDay: (delta: number) => void;
  onChangeDate: (date: string) => void;
  onSelectSale: (t: DailySale) => void;
  onDownloadReceipt: (t: DailySale) => void;
  onEditSale: (t: DailySale) => void;
}

export default function SalesDailyPanel({
  dailyDate,
  todayStr,
  dailyLoading,
  daily,
  downloadingReceiptId,
  writesBlocked,
  onShiftDay,
  onChangeDate,
  onSelectSale,
  onDownloadReceipt,
  onEditSale,
}: SalesDailyPanelProps) {
  useDisplayCurrency();

  return (
    <Card>
      {/* Date navigation */}
      <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
        <h2 className='flex items-center gap-2 text-lg font-semibold text-gray-900'>
          <CalendarDays className='h-5 w-5 text-primary-500' />
          Daily Summary
        </h2>
        <div className='flex items-center gap-1'>
          <button
            onClick={() => onShiftDay(-1)}
            className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
            aria-label='Previous day'
          >
            <ChevronLeft className='h-4 w-4' />
          </button>
          <input
            type='date'
            value={dailyDate}
            max={todayStr}
            onChange={(e) => onChangeDate(e.target.value)}
            className='rounded-lg border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
          />
          <button
            onClick={() => onShiftDay(1)}
            disabled={dailyDate >= todayStr}
            className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-40'
            aria-label='Next day'
          >
            <ChevronRight className='h-4 w-4' />
          </button>
          {dailyDate !== todayStr && (
            <button
              onClick={() => onChangeDate(todayStr)}
              className='ml-1 rounded-lg px-2 py-1 text-xs font-medium text-primary-600 hover:bg-primary-50'
            >
              Today
            </button>
          )}
        </div>
      </div>

      {dailyLoading && !daily ? (
        <div className='py-6 text-center text-sm text-gray-400'>
          Loading daily summary...
        </div>
      ) : !daily ? (
        <div className='py-6 text-center text-sm text-gray-400'>
          Could not load daily summary.
        </div>
      ) : (
        <div className='space-y-4'>
          {/* Boxes strip — Total Today + one box per payment type.
              ₦0 types stay visible (dimmed) so the layout is stable. */}
          <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8'>
            <div className='col-span-2 rounded-lg bg-primary-50 px-4 py-3 sm:col-span-4 lg:col-span-1'>
              <p className='font-body text-xs uppercase tracking-wider text-primary-600'>
                Total {daily.date === todayStr ? 'Today' : ''}
              </p>
              <p className='mt-1 text-lg font-bold text-primary-700 sm:text-xl'>
                {formatNaira(Number(daily.totalSales))}
              </p>
            </div>
            {DAILY_SOURCES.map((src) => {
              const entry = daily.sourceBreakdown.find(
                (sb) => sb.source === src,
              );
              const total = Number(entry?.total ?? 0);
              const count = entry?.count ?? 0;
              const dim = total === 0;
              return (
                <div
                  key={src}
                  className={`rounded-lg bg-gray-50 px-4 py-3 ${dim ? 'opacity-60' : ''}`}
                  title={`${paymentTypeLabel(src)} — ${count} transaction${count === 1 ? '' : 's'}`}
                >
                  <p className='truncate font-body text-xs uppercase tracking-wider text-gray-500'>
                    {paymentTypeLabel(src)}
                  </p>
                  <p
                    className={`mt-1 text-base font-bold sm:text-lg ${dim ? 'text-gray-400' : 'text-gray-800'}`}
                  >
                    {formatNaira(total)}
                  </p>
                  <p className='text-xs text-gray-400'>
                    {count} txn{count === 1 ? '' : 's'}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Register — every row is dated the selected day, any status
              (pending sales show with their status badge, not hidden). */}
          {daily.transactions.length === 0 ? (
            <div className='py-6 text-center'>
              <Receipt className='mx-auto h-8 w-8 text-gray-300' />
              <p className='mt-2 font-body text-sm text-gray-400'>
                No sales recorded for this day.
              </p>
            </div>
          ) : (
            <div className='overflow-x-auto rounded-md border border-gray-200'>
              <table className='w-full'>
                <thead>
                  <tr className='border-b border-gray-100 text-left text-xs font-medium uppercase tracking-wider text-gray-400'>
                    <th className='px-4 py-3'>Date</th>
                    <th className='px-4 py-3'>Description</th>
                    <th className='px-4 py-3'>Customer</th>
                    <th className='px-4 py-3'>Payment Type</th>
                    <th className='px-4 py-3'>Status</th>
                    <th className='px-4 py-3 text-right'>Amount</th>
                    <th className='px-4 py-3'></th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-50'>
                  {daily.transactions.map((t) => (
                    <tr
                      key={t.id}
                      className='cursor-pointer text-sm text-gray-700 hover:bg-gray-50'
                      onClick={() => onSelectSale(t)}
                    >
                      <td className='whitespace-nowrap px-4 py-3'>
                        {formatDate(t.transactionDate)}
                      </td>
                      <td className='max-w-[200px] truncate px-4 py-3'>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <span>{t.description || '—'}</span>
                          {(t.itemsCount ?? 0) > 0 && (
                            <span className='inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-50 text-primary-700'>
                              · {t.itemsCount} {t.itemsCount === 1 ? 'item type' : 'item types'}
                            </span>
                          )}
                          {t.needsVerification && (
                            <span className='inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300'>
                              <AlertCircle className='h-3 w-3 text-amber-600' />
                              Unverified
                            </span>
                          )}
                        </div>
                      </td>
                      <td className='px-4 py-3'>{t.customerName || '—'}</td>
                      <td className='whitespace-nowrap px-4 py-3'>
                        {paymentTypeLabel(t.source)}
                      </td>
                      <td className='px-4 py-3'>{statusBadge(t.status)}</td>
                      <td className='whitespace-nowrap px-4 py-3 text-right font-medium'>
                        {formatNaira(Number(t.amount))}
                      </td>
                      <td className='px-4 py-3'>
                        <div
                          className='flex items-center gap-1'
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => onDownloadReceipt(t)}
                            disabled={downloadingReceiptId === t.id}
                            className='rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors'
                            title='Download Receipt (PDF)'
                          >
                            <FileText className='h-4 w-4' />
                          </button>
                          <button
                            onClick={() => onEditSale(t)}
                            disabled={writesBlocked}
                            className='rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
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
          )}
        </div>
      )}
    </Card>
  );
}
