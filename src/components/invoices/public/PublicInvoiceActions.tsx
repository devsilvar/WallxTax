import { CheckCircle2, CreditCard, Download, Loader2, XCircle } from 'lucide-react';

import { getPublicInvoicePdfUrl, formatPublicInvoiceAmount, type PublicInvoiceData } from '@/services/publicInvoiceService.ts';
import type { PublicInvoicePageState } from '@/hooks/usePublicInvoice.ts';

type PublicInvoiceActionsProps = {
  token: string;
  invoice: PublicInvoiceData;
  canNotify: boolean;
  isNotified: boolean;
  isPaid: boolean;
  isSubmitting: boolean;
  isPaymentProcessing: boolean;
  paymentState: PublicInvoicePageState;
  onNotifyPaid: () => void;
  onPayOnline: () => void;
};

/**
 * Customer action controls: primary pay-online CTA, PDF download,
 * one-time "I Have Paid" notification, and payment status messages.
 */
export function PublicInvoiceActions({
  token,
  invoice,
  canNotify,
  isNotified,
  isPaid,
  isSubmitting,
  isPaymentProcessing,
  paymentState,
  onNotifyPaid,
  onPayOnline,
}: PublicInvoiceActionsProps) {
  const canPayOnline = invoice.canPayOnline && !isPaid;
  const balance = invoice.balance ?? (invoice.total - (invoice.amountPaid ?? 0));

  return (
    <section aria-label="Invoice actions" className="space-y-3">
      {canPayOnline && (
        <div>
          <button
            type="button"
            onClick={onPayOnline}
            disabled={isPaymentProcessing}
            className="flex min-h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-primary-600 px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-primary-600/25 transition hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPaymentProcessing ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <CreditCard className="h-5 w-5" />
            )}
            {isPaymentProcessing
              ? 'Redirecting to payment...'
              : `Pay Now — ${formatPublicInvoiceAmount(balance, invoice.currency)}`}
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">
            Card, bank transfer, USSD &middot; secured by Paystack
          </p>
        </div>
      )}

      {paymentState === 'payment_processing' && (
        <div
          role="status"
          className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-center"
        >
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-blue-900">Verifying payment...</p>
          </div>
        </div>
      )}

      {paymentState === 'payment_success' && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-3.5 text-center"
        >
          <div className="flex items-center justify-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <p className="text-sm font-medium text-green-900">
              Payment successful! Invoice settled.
            </p>
          </div>
        </div>
      )}

      {paymentState === 'payment_failed' && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-2">
            <XCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-900">Payment didn&apos;t complete</p>
              <p className="mt-1 text-xs text-red-700">
                You can try again or contact support if money was deducted.
              </p>
            </div>
          </div>
          {canPayOnline && (
            <button
              type="button"
              onClick={onPayOnline}
              className="mt-3 min-h-11 w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              Try Again
            </button>
          )}
        </div>
      )}

      <div className={canPayOnline ? 'grid grid-cols-2 gap-3' : 'space-y-3'}>
        <a
          href={getPublicInvoicePdfUrl(token)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          <Download className="h-4 w-4" />
          Download PDF
        </a>

        {canNotify && (
          <button
            type="button"
            onClick={onNotifyPaid}
            disabled={isSubmitting}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {isSubmitting ? 'Sending...' : 'I Have Paid'}
          </button>
        )}
      </div>

      {isNotified && !isPaid && (
        <div
          role="status"
          className="rounded-xl border border-primary-200 bg-primary-50 p-3.5 text-center"
        >
          <p className="text-sm font-medium text-primary-900">
            Notification sent. Waiting for seller to confirm receipt.
          </p>
        </div>
      )}
    </section>
  );
}