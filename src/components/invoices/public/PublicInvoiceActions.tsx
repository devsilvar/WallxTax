import { CheckCircle2, Download, Loader2 } from 'lucide-react';

import { getPublicInvoicePdfUrl } from '@/services/publicInvoiceService.ts';

type PublicInvoiceActionsProps = {
  token: string;
  canNotify: boolean;
  isNotified: boolean;
  isPaid: boolean;
  isSubmitting: boolean;
  onNotifyPaid: () => void;
};

/**
 * Renders customer action controls: PDF download link, one-time "I Have Paid"
 * notification button, and post-notification confirmation banner.
 */
export function PublicInvoiceActions({
  token,
  canNotify,
  isNotified,
  isPaid,
  isSubmitting,
  onNotifyPaid,
}: PublicInvoiceActionsProps) {
  return (
    <section aria-label="Invoice actions" className="space-y-3">
      <a
        href={getPublicInvoicePdfUrl(token)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-xs transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
      >
        <Download className="h-4 w-4" />
        Download PDF
      </a>

      {canNotify && (
        <button
          type="button"
          onClick={onNotifyPaid}
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-5 w-5" />
          )}
          {isSubmitting ? 'Sending Notification...' : 'I Have Paid'}
        </button>
      )}

      {isNotified && !isPaid && (
        <div
          role="status"
          className="rounded-lg border border-primary-200 bg-primary-50 p-3.5 text-center"
        >
          <p className="text-sm font-medium text-primary-900">
            ✓ Notification sent. Waiting for seller to confirm receipt.
          </p>
        </div>
      )}
    </section>
  );
}
