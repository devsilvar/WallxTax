import { AlertTriangle, Lock } from 'lucide-react';
import { useParams } from 'react-router-dom';

import { PaymentInstructionsCard } from '@/components/invoices/public/PaymentInstructionsCard.tsx';
import { PublicInvoiceActions } from '@/components/invoices/public/PublicInvoiceActions.tsx';
import { PublicInvoiceHeader } from '@/components/invoices/public/PublicInvoiceHeader.tsx';
import { usePublicInvoice } from '@/hooks/usePublicInvoice.ts';

/**
 * Customer-facing public invoice page rendered at `/i/:token`.
 * Displays invoice summary, pay-online CTA, payment instructions, PDF download,
 * and an idempotent "I Have Paid" notification action.
 */
export function PublicInvoice() {
  const { token } = useParams<{ token: string }>();
  const {
    state,
    invoice,
    errorMessage,
    isSubmitting,
    handleIPaid,
    copyAccountNumber,
    handlePayOnline,
    isPaymentProcessing,
  } = usePublicInvoice(token);

  if (state === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div role="status" className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-primary-200 border-b-primary-600" />
          <p className="text-sm font-medium text-slate-600">Loading invoice...</p>
        </div>
      </main>
    );
  }

  if (state === 'error' || !invoice || !token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <section
          aria-label="Invoice error"
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg shadow-slate-900/5"
        >
          <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-red-500" />
          <h1 className="mb-2 text-2xl font-bold text-slate-900">Invoice Unavailable</h1>
          <p className="text-sm text-slate-600">{errorMessage}</p>
        </section>
      </main>
    );
  }

  const isPaid = invoice.status === 'paid';
  const isCancelled = invoice.status === 'cancelled';
  const isNotified = Boolean(invoice.customerNotifiedPaidAt) || state === 'notified';
  const canNotify = !isPaid && !isCancelled && !isNotified;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <div className="animate-slide-up mx-auto max-w-xl space-y-4">
        <PublicInvoiceHeader
          invoice={invoice}
          isPaid={isPaid}
          isCancelled={isCancelled}
        />

        <PublicInvoiceActions
          token={token}
          invoice={invoice}
          canNotify={canNotify}
          isNotified={isNotified}
          isPaid={isPaid}
          isSubmitting={isSubmitting}
          isPaymentProcessing={isPaymentProcessing}
          paymentState={state}
          onNotifyPaid={() => void handleIPaid()}
          onPayOnline={() => void handlePayOnline()}
        />

        {!isPaid && !isCancelled && (
          <PaymentInstructionsCard
            paymentInstructions={invoice.paymentInstructions}
            onCopyAccountNumber={(acct) => void copyAccountNumber(acct)}
          />
        )}

        <footer className="flex items-center justify-center gap-1.5 pt-2 pb-4 text-xs text-slate-400">
          {invoice.canPayOnline && !isPaid && (
            <>
              <Lock className="h-3 w-3" />
              <span>Payments secured by Paystack &middot;</span>
            </>
          )}
          <span>WallX ERP</span>
        </footer>
      </div>
    </main>
  );
}

// Default export required for React.lazy route code-splitting in App.tsx.
export default PublicInvoice;