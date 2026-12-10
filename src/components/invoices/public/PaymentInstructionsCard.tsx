import { AlertTriangle, Copy, CreditCard } from 'lucide-react';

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
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
        <CreditCard className="h-5 w-5 text-primary-600" />
        Payment Instructions
      </h2>

      {paymentInstructions ? (
        <div className="space-y-3 rounded-lg border border-primary-200 bg-primary-50 p-4">
          <div>
            <p className="text-xs font-medium text-slate-600">Bank</p>
            <p className="font-semibold text-slate-900">{paymentInstructions.bankName}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600">Account Number</p>
            <div className="flex items-center gap-2">
              <p className="font-mono text-lg font-bold tracking-wide text-slate-900">
                {paymentInstructions.accountNumber}
              </p>
              <button
                type="button"
                onClick={() => onCopyAccountNumber(paymentInstructions.accountNumber)}
                className="rounded p-1.5 text-primary-700 transition hover:bg-primary-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                title="Copy account number"
                aria-label="Copy account number"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600">Account Name</p>
            <p className="font-semibold text-slate-900">{paymentInstructions.accountName}</p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium text-amber-900">Payment instructions will follow</p>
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
