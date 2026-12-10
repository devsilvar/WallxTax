import { AlertTriangle, CheckCircle2 } from 'lucide-react';

import { formatDate } from '@/lib/format.ts';
import { formatPublicInvoiceAmount } from '@/services/publicInvoiceService.ts';
import type { PublicInvoiceData } from '@/services/publicInvoiceService.ts';

type PublicInvoiceHeaderProps = {
  invoice: PublicInvoiceData;
  isPaid: boolean;
  isCancelled: boolean;
};

/**
 * Displays invoice summary, customer/seller identities, amount due (or remaining balance),
 * issue/due dates, and paid/cancelled status badges on the public invoice page.
 */
export function PublicInvoiceHeader({
  invoice,
  isPaid,
  isCancelled,
}: PublicInvoiceHeaderProps) {
  const isPartial = invoice.status === 'partial' && typeof invoice.balance === 'number';
  const headlineAmount = isPartial ? (invoice.balance as number) : invoice.total;
  const amountLabel = isPaid ? 'Amount Paid' : isPartial ? 'Balance Due' : 'Amount Due';

  return (
    <section
      aria-label="Invoice summary"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="bg-slate-900 px-6 py-6 text-white">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          WallX ERP &bull; Invoice
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Invoice {invoice.invoiceNumber}
        </h1>
        <p className="mt-1 text-sm text-slate-300">From {invoice.businessName}</p>
      </div>

      <div className="space-y-5 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">To</p>
            <p className="mt-1 font-semibold text-slate-900">{invoice.customerName}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {amountLabel}
            </p>
            <p
              className={`mt-1 text-2xl font-bold tabular-nums ${
                isPaid ? 'text-emerald-700' : 'text-slate-900'
              }`}
            >
              {formatPublicInvoiceAmount(headlineAmount, invoice.currency)}
            </p>
            {isPartial && typeof invoice.amountPaid === 'number' && (
              <p className="mt-0.5 text-xs text-slate-500">
                Total {formatPublicInvoiceAmount(invoice.total, invoice.currency)} &bull; Paid{' '}
                {formatPublicInvoiceAmount(invoice.amountPaid, invoice.currency)}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs text-slate-500">Issue Date</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {formatDate(invoice.issueDate)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Due Date</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {formatDate(invoice.dueDate)}
            </p>
          </div>
        </div>

        {isPaid && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span className="text-sm font-medium text-emerald-800">
              This invoice has been paid
            </span>
          </div>
        )}

        {isCancelled && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
            <span className="text-sm font-medium text-red-800">
              This invoice has been cancelled
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
