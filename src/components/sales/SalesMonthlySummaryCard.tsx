import { BarChart3, ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import { SOURCE_COLORS, sourceLabel, type SalesSummary } from '@/components/sales/salesShared.tsx';

interface SalesMonthlySummaryCardProps {
  monthLabel: string;
  summaryLoading: boolean;
  summary: SalesSummary | null;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

export default function SalesMonthlySummaryCard({
  monthLabel,
  summaryLoading,
  summary,
  onPrevMonth,
  onNextMonth,
}: SalesMonthlySummaryCardProps) {
  useDisplayCurrency();

  return (
    <Card>
      <div className='flex items-center justify-between mb-4'>
        <h2 className='text-lg font-semibold text-gray-900 flex items-center gap-2'>
          <BarChart3 className='h-5 w-5 text-primary-500' />
          Monthly Summary
        </h2>
        <div className='flex items-center gap-2'>
          <button
            onClick={onPrevMonth}
            className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
          >
            <ChevronLeft className='h-4 w-4' />
          </button>
          <span className='min-w-[140px] text-center text-sm font-medium text-gray-700'>
            {monthLabel}
          </span>
          <button
            onClick={onNextMonth}
            className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
          >
            <ChevronRight className='h-4 w-4' />
          </button>
        </div>
      </div>

      {summaryLoading ? (
        <div className='py-6 text-center text-sm text-gray-400'>
          Loading summary...
        </div>
      ) : !summary || summary.transactionCount === 0 ? (
        <div className='py-6 text-center'>
          <TrendingUp className='mx-auto h-8 w-8 text-gray-300' />
          <p className='mt-2 font-body text-sm text-gray-400'>
            No confirmed sales for {monthLabel}.
          </p>
        </div>
      ) : (
        <div className='space-y-4'>
          {/* Totals row */}
          <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
            <div className='rounded-lg bg-green-50 px-4 py-3'>
              <p className='font-body text-xs text-green-600 uppercase tracking-wider'>
                Total Sales
              </p>
              <p className='mt-1 text-xl font-bold text-green-700'>
                {formatNaira(Number(summary.totalSales))}
              </p>
            </div>
            <div className='rounded-lg bg-emerald-50 px-4 py-3'>
              <p className='font-body text-xs text-emerald-600 uppercase tracking-wider'>
                Collected (Cash)
              </p>
              <p className='mt-1 text-xl font-bold text-emerald-700'>
                {formatNaira(
                  Number(summary.totalSales) -
                  Number(summary.sourceBreakdown.find((s) => s.source === 'credit')?.total ?? 0)
                )}
              </p>
            </div>
            <div className='rounded-lg bg-amber-50 px-4 py-3'>
              <p className='font-body text-xs text-amber-600 uppercase tracking-wider'>
                Credit / Debt Issued
              </p>
              <p className='mt-1 text-xl font-bold text-amber-700'>
                {formatNaira(
                  Number(summary.sourceBreakdown.find((s) => s.source === 'credit')?.total ?? 0)
                )}
              </p>
            </div>
            <div className='rounded-lg bg-gray-50 px-4 py-3'>
              <p className='font-body text-xs text-gray-500 uppercase tracking-wider'>
                Transactions
              </p>
              <p className='mt-1 text-xl font-bold text-gray-700'>
                {summary.transactionCount}
              </p>
            </div>
          </div>

          {/* Source breakdown */}
          {summary.sourceBreakdown.length > 0 && (
            <div>
              <p className='mb-2 text-xs font-medium text-gray-500 uppercase tracking-wider'>
                By Payment Type
              </p>
              {/* Stacked bar */}
              <div className='flex h-3 overflow-hidden rounded-full bg-gray-100'>
                {summary.sourceBreakdown.map((sb) => {
                  const pct =
                    Number(summary.totalSales) > 0
                      ? (Number(sb.total) / Number(summary.totalSales)) * 100
                      : 0;
                  return (
                    <div
                      key={sb.source}
                      className={`${SOURCE_COLORS[sb.source] || 'bg-gray-400'} transition-all`}
                      style={{ width: `${pct}%` }}
                      title={`${sourceLabel(sb.source)}: ${formatNaira(Number(sb.total))} (${pct.toFixed(1)}%)`}
                    />
                  );
                })}
              </div>
              {/* Legend */}
              <div className='mt-3 grid grid-cols-1 gap-y-2 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3'>
                {summary.sourceBreakdown.map((sb) => (
                  <div key={sb.source} className='flex items-center gap-2'>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${SOURCE_COLORS[sb.source] || 'bg-gray-400'}`}
                    />
                    <span className='font-body text-sm text-gray-600 capitalize'>
                      {sourceLabel(sb.source)}
                    </span>
                    <span className='ml-auto font-body text-sm font-medium text-gray-700'>
                      {formatNaira(Number(sb.total))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
