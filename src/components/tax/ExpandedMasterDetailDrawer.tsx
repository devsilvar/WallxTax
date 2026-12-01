import type React from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { TaxReport } from '@/types/index.ts';

export interface ExpandedMasterDetailDrawerProps {
  report: TaxReport;
  isPaid: boolean;
  refCode?: string | null;
  copiedRef: string | null;
  monthConcluded: boolean;
  dueDateLabel: string;
  finalizeOpensLabel: string;
  settledDateLabel: string;
  downloadingSlipId: string | null;
  downloadingPnlId: string | null;
  onCopyRef: (text: string, e?: React.MouseEvent) => void;
  onDownloadSlip: (report: TaxReport, e?: React.MouseEvent) => void;
  onDownloadPnl: (
    month: number,
    year: number,
    idKey: string,
    e?: React.MouseEvent,
  ) => void;
  onUnfinalize: (id: string, e?: React.MouseEvent) => void;
  onPay: (report: TaxReport) => void;
  onFinalize: (report: TaxReport, e?: React.MouseEvent) => void;
  onReset: (id: string, e?: React.MouseEvent) => void;
}

export default function ExpandedMasterDetailDrawer({
  report: r,
  isPaid,
  refCode,
  copiedRef,
  monthConcluded,
  dueDateLabel,
  finalizeOpensLabel,
  settledDateLabel,
  downloadingSlipId,
  downloadingPnlId,
  onCopyRef,
  onDownloadSlip,
  onDownloadPnl,
  onUnfinalize,
  onPay,
  onFinalize,
  onReset,
}: ExpandedMasterDetailDrawerProps) {
  useDisplayCurrency();

  return (
    <div className='border-t border-gray-100 bg-slate-50/70 p-4 sm:p-5 space-y-4 animate-in fade-in duration-150'>
      {/* 4 Core Tax Slip Metrics Grid */}
      <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
        <div className='rounded-lg bg-white p-3 border border-gray-200/80 shadow-2xs'>
          <span className='text-[10px] font-semibold text-gray-500 uppercase tracking-wider block'>
            Total Sales
          </span>
          <p className='mt-1 text-sm font-bold text-gray-900 tabular-nums'>
            {formatNaira(Number(r.totalSales))}
          </p>
          <span className='text-[10px] text-gray-400'>
            Turnover collected
          </span>
        </div>

        <div className='rounded-lg bg-white p-3 border border-gray-200/80 shadow-2xs'>
          <span className='text-[10px] font-semibold text-gray-500 uppercase tracking-wider block'>
            Total Expenses
          </span>
          <p className='mt-1 text-sm font-bold text-gray-700 tabular-nums'>
            {formatNaira(Number(r.totalExpenses))}
          </p>
          <span className='text-[10px] text-gray-400'>
            Allowable deductions
          </span>
        </div>

        <div className='rounded-lg bg-white p-3 border border-gray-200/80 shadow-2xs'>
          <span className='text-[10px] font-semibold text-purple-900 uppercase tracking-wider block'>
            Gross Profit
          </span>
          <p className='mt-1 text-sm font-bold text-purple-950 tabular-nums'>
            {formatNaira(Number(r.grossProfit))}
          </p>
          <span className='text-[10px] text-purple-600'>
            Sales − Expenses
          </span>
        </div>

        <div className='rounded-lg bg-gradient-to-br from-purple-900 via-indigo-900 to-purple-950 text-white p-3 border border-purple-800 shadow-2xs'>
          <div className='flex items-center justify-between'>
            <span className='text-[10px] font-semibold text-purple-200 uppercase tracking-wider'>
              {r.needsManualReview
                ? 'Assessment Pending'
                : r.taxBasis === 'vat'
                  ? 'Net VAT Payable'
                  : 'Monthly Remittance'}
            </span>
            <span className='text-[9px] font-bold text-purple-200 bg-purple-800/80 px-1 py-0.5 rounded'>
              {r.needsManualReview
                ? '—'
                : r.taxBasis === 'vat'
                  ? `${Number(r.taxRate)}%`
                  : 'EXEMPT'}
            </span>
          </div>
          <p className='mt-1 text-base font-extrabold text-white tabular-nums tracking-tight'>
            {formatNaira(Number(r.taxPayable))}
          </p>
          <span className='text-[10px] text-purple-200/90'>
            {r.needsManualReview
              ? 'Complete your tax profile to determine statutory rates'
              : r.taxBasis === 'vat'
                ? `Net VAT at ${Number(r.taxRate)}% (output − input)`
                : r.taxBasis === 'pit-provision'
                  ? 'VAT not chargeable — PIT is assessed annually with your State IRS'
                  : 'VAT not chargeable — CIT is assessed annually'}
          </span>
        </div>
      </div>

      {/* Dedicated Payment & Settlement Details Box */}
      {isPaid ? (
        <div className='rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 sm:p-4 text-xs'>
          <div className='flex items-center justify-between pb-2.5 border-b border-emerald-200/70'>
            <div className='flex items-center gap-2'>
              <ShieldCheck className='h-4 w-4 text-emerald-700' />
              <span className='font-bold text-emerald-950 uppercase tracking-wider text-[11px]'>
                NRS Statutory Settlement Confirmation
              </span>
            </div>
            <span className='font-semibold text-emerald-800 bg-emerald-100/90 px-2 py-0.5 rounded-full text-[10px]'>
              Compliant &amp; Locked
            </span>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3'>
            <div>
              <span className='text-gray-500 text-[10px] uppercase tracking-wider block'>
                Transaction Reference
              </span>
              <div className='flex items-center gap-1.5 mt-0.5'>
                <span className='font-mono font-semibold text-gray-900 break-all text-[11px]'>
                  {refCode || 'STATUTORY-CONFIRMED'}
                </span>
                {refCode && (
                  <button
                    type='button'
                    onClick={(e) => onCopyRef(refCode, e)}
                    title='Copy reference'
                    className='text-gray-400 hover:text-gray-800 p-0.5'
                  >
                    {copiedRef === refCode ? (
                      <Check className='h-3.5 w-3.5 text-emerald-600' />
                    ) : (
                      <Copy className='h-3.5 w-3.5' />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div>
              <span className='text-gray-500 text-[10px] uppercase tracking-wider block'>
                Payment Channel
              </span>
              <span className='font-medium text-gray-800 capitalize mt-0.5 block'>
                {r.latestPayment?.paymentMethod || 'Online Checkout'}
              </span>
            </div>

            <div>
              <span className='text-gray-500 text-[10px] uppercase tracking-wider block'>
                Date Settled
              </span>
              <span className='font-medium text-gray-800 mt-0.5 block'>
                {settledDateLabel}
              </span>
            </div>

            <div>
              <span className='text-gray-500 text-[10px] uppercase tracking-wider block'>
                Remittance Status
              </span>
              <span className='inline-flex items-center gap-1 text-emerald-800 font-semibold mt-0.5'>
                <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                NRS Direct Verified
              </span>
            </div>
          </div>
        </div>
      ) : r.isNilReturn ? (
        <div className='rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 text-xs text-blue-900 flex items-start gap-2.5'>
          <CheckCircle2 className='h-4 w-4 text-blue-600 shrink-0 mt-0.5' />
          <div>
            <p className='font-semibold text-blue-950'>
              Statutory Nil Tax Return
            </p>
            <p className='text-blue-800/90 text-[11px] mt-0.5'>
              This report represents an official NRS Nil Return for a trading
              period with ₦0 taxable sales. No tax remittance is required.
              Download your official certified slip for compliance records.
            </p>
          </div>
        </div>
      ) : (
        <div className='rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-900 flex items-start gap-2.5'>
          <Clock className='h-4 w-4 text-amber-600 shrink-0 mt-0.5' />
          <div>
            <p className='font-semibold text-amber-950'>
              Assessment Awaiting Remittance
            </p>
            <p className='text-amber-800/90 text-[11px] mt-0.5'>
              Statutory payable tax of {formatNaira(Number(r.taxPayable))} is due
              by {dueDateLabel}. Remit to generate your official certified NRS
              Tax Slip.
            </p>
          </div>
        </div>
      )}

      {/* Action Toolbar */}
      <div className='flex flex-wrap items-center justify-between gap-2.5 pt-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <Button
            size='sm'
            variant='outline'
            subscriptionExempt={true}
            onClick={(e) => onDownloadSlip(r, e)}
            isLoading={downloadingSlipId === r.id}
            className='border-gray-300 text-gray-700 hover:bg-white text-xs font-semibold'
          >
            <Download className='h-3.5 w-3.5 mr-1 text-purple-700' />
            Download Assessment Slip (PDF)
          </Button>
          <Button
            size='sm'
            variant='outline'
            subscriptionExempt={true}
            onClick={(e) => {
              const d = new Date(r.taxMonth);
              onDownloadPnl(d.getUTCMonth() + 1, d.getUTCFullYear(), r.id, e);
            }}
            isLoading={downloadingPnlId === r.id}
            className='border-purple-200 text-purple-900 hover:bg-purple-50 text-xs font-semibold'
          >
            <Download className='h-3.5 w-3.5 mr-1 text-purple-700' />
            Download P&amp;L Statement (PDF)
          </Button>
        </div>

        <div className='flex items-center gap-2'>
          {r.isFinalized && !r.isLocked && (
            <>
              <Button
                size='sm'
                variant='ghost'
                onClick={(e) => onUnfinalize(r.id, e)}
                className='text-xs text-gray-500 hover:text-gray-800'
              >
                <Clock className='h-3.5 w-3.5 mr-1' />
                Un-finalize
              </Button>
              {!r.isNilReturn && (
                <Button
                  size='sm'
                  className='bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs'
                  onClick={() => onPay(r)}
                >
                  <CreditCard className='h-3.5 w-3.5 mr-1' />
                  Pay Now ({formatNaira(Number(r.taxPayable))})
                </Button>
              )}
            </>
          )}

          {!r.isFinalized &&
            !r.isLocked &&
            (monthConcluded ? (
              <Button
                size='sm'
                variant='secondary'
                onClick={(e) => onFinalize(r, e)}
                className='text-xs'
                title='Finalize tax report'
              >
                <CheckCircle2 className='h-3.5 w-3.5 mr-1 text-emerald-600' />
                Finalize Report
              </Button>
            ) : (
              <Button
                size='sm'
                variant='outline'
                disabled={true}
                className='text-xs text-gray-400 border-gray-200 cursor-not-allowed opacity-60 font-medium'
                title={`Finalization opens on the first day of the following month (${finalizeOpensLabel}). Transactions can still be recorded throughout the active month.`}
              >
                <Lock className='h-3.5 w-3.5 mr-1 text-gray-400' />
                Finalize (Opens {finalizeOpensLabel})
              </Button>
            ))}

          {import.meta.env.DEV && isPaid && (
            <Button
              size='sm'
              variant='ghost'
              onClick={(e) => onReset(r.id, e)}
              className='text-xs text-rose-600 hover:text-rose-800 hover:bg-rose-50 font-medium'
              title='Reset this report back to draft for testing (Dev Only)'
            >
              <RotateCcw className='h-3.5 w-3.5 mr-1' />
              Reset to Draft
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
