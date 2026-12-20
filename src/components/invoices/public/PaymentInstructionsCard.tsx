import { AlertTriangle, Copy, Landmark } from 'lucide-react';

import type { PublicPaymentInstructions } from '@/services/publicInvoiceService.ts';

type PaymentInstructionsCardProps = {
  paymentInstructions: PublicPaymentInstructions | null;
  onCopyAccountNumber: (accountNumber: string) => void;
};

/**
 * Renders bank transfer details (DVA or fallback settlement bank) for an unpaid invoice,
 * or an informational banner when the seller has not configured a bank account yet.
 */
export function PaymentInstructionsCard({
  paymentInstructions,
  onCopyAccountNumber,
}: PaymentInstructionsCardProps) {
  return (
    <section
      aria-label="Payment instructions"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-7"
    >
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
        <Landmark className="h-5 w-5 text-primary-600" />
        Pay by bank transfer
      </h2>

      {paymentInstructions ? (
        <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-sm text-slate-500">Bank</dt>
            <dd className="text-right text-sm font-semibold text-slate-900">
              {paymentInstructions.bankName}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-sm text-slate-500">Account number</dt>
            <dd className="flex items-center gap-1.5">
              <span className="font-mono text-base font-bold tracking-wider text-slate-900 tabular-nums">
                {paymentInstructions.accountNumber}
              </span>
              <button
                type="button"
                onClick={() => onCopyAccountNumber(paymentInstructions.accountNumber)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-primary-700 transition hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                title="Copy account number"
                aria-label="Copy account number"
              >
                <Copy className="h-4 w-4" />
              </button>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-sm text-slate-500">Account name</dt>
            <dd className="text-right text-sm font-semibold text-slate-900">
              {paymentInstructions.accountName}
            </dd>
          </div>
        </dl>
      ) : (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold text-amber-900">Payment instructions will follow</p>
            <p className="mt-1 text-sm text-amber-800">
              The seller hasn&apos;t configured bank details yet. They&apos;ll send you payment
              info separately.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}