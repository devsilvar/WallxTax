import type React from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  Download,
  Lock,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { formatMonth, formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { TaxReport } from '@/types/index.ts';

export interface CompactMasterRowProps {
  report: TaxReport;
  isExpanded: boolean;
  isPaid: boolean;
  refCode?: string | null;
  copiedRef: string | null;
  monthConcluded: boolean;
  dueDateLabel: string;
  finalizeOpensLabel: string;
  paidDateLabel: string | null;
  downloadingPnlId: string | null;
  downloadingSlipId: string | null;
  taxPaymentsEnabled: boolean;
  onToggleExpand: () => void;
  onCopyRef: (text: string, e?: React.MouseEvent) => void;
  onDownloadPnl: (
    month: number,
    year: number,
    idKey: string,
    e?: React.MouseEvent,
  ) => void;
  onDownloadSlip: (report: TaxReport, e?: React.MouseEvent) => void;
  onFinalize: (report: TaxReport, e?: React.MouseEvent) => void;
  onPay: (report: TaxReport) => void;
}

export default function CompactMasterRow({
  report: r,
  isExpanded,
  isPaid,
  refCode,
  copiedRef,
  monthConcluded,
  dueDateLabel,
  finalizeOpensLabel,
  paidDateLabel,
  downloadingPnlId,
  downloadingSlipId,
  taxPaymentsEnabled,
  onToggleExpand,
  onCopyRef,
  onDownloadPnl,
  onDownloadSlip,
  onFinalize,
  onPay,
}: CompactMasterRowProps) {
  useDisplayCurrency();

  return (
    <div
      onClick={onToggleExpand}
      className='p-3.5 sm:p-4 cursor-pointer select-none flex flex-col md:flex-row md:items-center justify-between gap-3'
    >
      {/* Left: Period & Status */}
      <div className='flex items-center gap-3 min-w-[220px]'>
        <div className='p-1 rounded-md text-gray-400 hover:text-gray-700 transition-colors'>
          {isExpanded ? (
            <ChevronUp className='h-4 w-4 text-gray-700' />
          ) : (
            <ChevronDown className='h-4 w-4 text-gray-400' />
          )}
        </div>

        <div>
          <div className='flex items-center gap-2 flex-wrap'>
            <span className='font-bold text-gray-900 text-sm sm:text-base'>
              {formatMonth(r.taxMonth, 'long')}
            </span>
            {r.isNilReturn ? (
              <span className='inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 border border-blue-200'>
                <CheckCircle2 className='h-3 w-3 text-blue-600' />{' '}
                Nil Return (₦0 Tax)
              </span>
            ) : isPaid ? (
              <span className='inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200/70'>
                <CheckCircle2 className='h-3 w-3 text-emerald-600' />{' '}
                Paid &amp; Remitted
              </span>
            ) : r.isFinalized ? (
              <span className='inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200/70'>
                <Clock className='h-3 w-3 text-amber-600' />{' '}
                Awaiting Payment
              </span>
            ) : monthConcluded ? (
              <span className='inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 border border-purple-200'>
                Ready to Finalize
              </span>
            ) : (
              <span className='inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 border border-sky-200'>
                Live Estimate (In Progress)
              </span>
            )}
          </div>

          {/* Payment Ref or Due Date */}
          <div className='flex items-center gap-1.5 text-xs text-gray-500 mt-0.5'>
            {isPaid ? (
              <span className='inline-flex items-center gap-1 font-mono text-[11px] text-gray-600'>
                <span className='bg-gray-100 px-1.5 py-0.5 rounded text-gray-700 font-semibold'>
                  {refCode ? `${refCode.slice(0, 18)}...` : 'Confirmed'}
                </span>
                {refCode && (
                  <button
                    type='button'
                    onClick={(e) => onCopyRef(refCode, e)}
                    title='Copy reference'
                    className='text-gray-400 hover:text-gray-700 p-0.5 transition-colors'
                  >
                    {copiedRef === refCode ? (
                      <Check className='h-3 w-3 text-emerald-600' />
                    ) : (
                      <Copy className='h-3 w-3' />
                    )}
                  </button>
                )}
                {paidDateLabel && (
                  <span className='text-[11px] text-gray-400 hidden sm:inline'>
                    • Paid {paidDateLabel}
                  </span>
                )}
              </span>
            ) : monthConcluded ? (
              <span className='text-[11px] text-purple-700 font-medium'>
                Period closed • Due by {dueDateLabel}
              </span>
            ) : (
              <span className='text-[11px] text-sky-700 font-medium'>
                Period active • Finalization opens {finalizeOpensLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Middle: Financial Turnover Summary */}
      <div className='hidden lg:flex items-center gap-3 text-xs bg-slate-50/80 px-3.5 py-1.5 rounded-lg border border-gray-100'>
        <div>
          <span className='text-gray-400 text-[10px] uppercase tracking-wider block'>
            Sales
          </span>
          <span className='font-semibold text-gray-800 tabular-nums'>
            {formatNaira(Number(r.totalSales))}
          </span>
        </div>
        <span className='text-gray-300'>−</span>
        <div>
          <span className='text-gray-400 text-[10px] uppercase tracking-wider block'>
            Expenses
          </span>
          <span className='font-semibold text-gray-800 tabular-nums'>
            {formatNaira(Number(r.totalExpenses))}
          </span>
        </div>
        <span className='text-gray-300'>=</span>
        <div>
          <span className='text-purple-600 text-[10px] uppercase tracking-wider block font-medium'>
            Gross Profit
          </span>
          <span className='font-bold text-purple-950 tabular-nums'>
            {formatNaira(Number(r.grossProfit))}
          </span>
        </div>
      </div>

      {/* Right: Tax Payable & Actions */}
      <div className='flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100'>
        <div className='text-left md:text-right'>
          <span className='text-[10px] text-gray-400 uppercase tracking-wider block'>
            {r.needsManualReview
              ? 'Assessment pending'
              : r.taxBasis === 'vat'
                ? 'Net VAT payable'
                : 'Monthly remittance'}
          </span>
          <span className='text-base font-extrabold text-gray-900 tabular-nums'>
            {formatNaira(Number(r.taxPayable))}
          </span>
        </div>

        <div className='flex items-center gap-1.5'>
          {!isExpanded && (
            <>
              <Button
                size='sm'
                variant='outline'
                subscriptionExempt={true}
                onClick={(e) => {
                  const d = new Date(r.taxMonth);
                  onDownloadPnl(
                    d.getUTCMonth() + 1,
                    d.getUTCFullYear(),
                    r.id,
                    e,
                  );
                }}
                isLoading={downloadingPnlId === r.id}
                className='h-8 px-2.5 text-xs border-gray-200 text-gray-700 hover:bg-gray-50 font-medium'
                title='Download Profit & Loss Statement PDF'
              >
                <Download className='h-3.5 w-3.5 sm:mr-1' />
                <span className='hidden sm:inline'>P&amp;L</span>
              </Button>
              <Button
                size='sm'
                variant='outline'
                subscriptionExempt={true}
                onClick={(e) => onDownloadSlip(r, e)}
                isLoading={downloadingSlipId === r.id}
                className='h-8 px-2.5 text-xs border-purple-200 text-purple-900 hover:bg-purple-50 font-medium'
                title='Download official NRS assessment slip'
              >
                <Download className='h-3.5 w-3.5 sm:mr-1' />
                <span className='hidden sm:inline'>Slip</span>
              </Button>
            </>
          )}

          {!r.isLocked &&
            !r.isFinalized &&
            (monthConcluded ? (
              <Button
                size='sm'
                variant='secondary'
                onClick={(e) => onFinalize(r, e)}
                title='Finalize tax report'
              >
                <CheckCircle2 className='h-3.5 w-3.5 mr-1 text-emerald-600' />
                Finalize
              </Button>
            ) : (
              <Button
                size='sm'
                variant='outline'
                disabled={true}
                className='h-8 px-3 text-xs text-gray-400 border-gray-200 cursor-not-allowed opacity-60 font-medium'
                title={`Finalization opens on the first day of the following month (${finalizeOpensLabel}). Transactions can still be recorded throughout the active month.`}
              >
                <Lock className='h-3.5 w-3.5 mr-1 text-gray-400' />
                Finalize (Opens {finalizeOpensLabel})
              </Button>
            ))}

          {r.isFinalized &&
            !r.isLocked &&
            !r.isNilReturn &&
            (taxPaymentsEnabled ? (
              <Button
                size='sm'
                className='h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-2xs'
                onClick={(e) => {
                  e.stopPropagation();
                  onPay(r);
                }}
              >
                <CreditCard className='h-3.5 w-3.5 mr-1' />
                Pay
              </Button>
            ) : (
              <span
                title='NRS payment integration in progress'
                className='inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 text-xs font-medium text-gray-400'
              >
                <Clock className='h-3.5 w-3.5' />
                Remittance coming soon
              </span>
            ))}

          <button
            type='button'
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className='text-xs font-semibold text-primary-600 hover:text-primary-800 px-2 py-1'
          >
            {isExpanded ? 'Close' : 'View'}
          </button>
        </div>
      </div>
    </div>
  );
}
