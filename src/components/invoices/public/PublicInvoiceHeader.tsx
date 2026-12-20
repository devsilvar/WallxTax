import { AlertTriangle, CheckCircle2 } from 'lucide-react';

import { formatDate } from '@/lib/format.ts';
import { formatPublicInvoiceAmount } from '@/services/publicInvoiceService.ts';
import type { PublicInvoiceData } from '@/services/publicInvoiceService.ts';

type PublicInvoiceHeaderProps = {
  invoice: PublicInvoiceData;
  isPaid: boolean;
  isCancelled: boolean;
};

function statusChip(invoice: PublicInvoiceData, isPaid: boolean, isCancelled: boolean) {
  if (isPaid) {
    return (
      <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/40 ring-inset">
        Paid
      </span>
    );
  }
  if (isCancelled) {
    return (
      <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-300 ring-1 ring-red-400/40 ring-inset">
        Cancelled
      </span>
    );
  }
  if (invoice.status === 'partial') {
    return (
      <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/40 ring-inset">
        Partially paid
      </span>
    );
  }
  const overdue = new Date(invoice.dueDate).getTime() < Date.now();
  if (overdue) {
    return (
      <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-300 ring-1 ring-red-400/40 ring-inset">
        Overdue
      </span>
    );
  }
  return (
    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200 ring-1 ring-white/20 ring-inset">
      Awaiting payment
    </span>
  );
}

/**
 * Invoice document hero: seller identity, invoice number, status chip,
 * headline amount with paid-progress bar, and issue/due details.
 */
export function PublicInvoiceHeader({
  invoice,
  isPaid,
  isCancelled,
}: PublicInvoiceHeaderProps) {
  const isPartial = invoice.status === 'partial' && typeof invoice.balance === 'number';
  const headlineAmount = isPartial ? (invoice.balance as number) : invoice.total;
  const amountLabel = isPaid ? 'Amount Paid' : isPartial ? 'Balance Due' : 'Amount Due';
  const paidFraction =
    isPartial && typeof invoice.amountPaid === 'number' && invoice.total > 0
      ? Math.min(100, Math.round((invoice.amountPaid / invoice.total) * 100))
      : 0;

  return (
    <section
      aria-label="Invoice summary"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5"
    >
      <div className="relative overflow-hidden bg-slate-900 px-6 py-7 text-white sm:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-primary-600/30 blur-3xl"
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-300">
              From {invoice.businessName}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
              Invoice {invoice.invoiceNumber}
            </h1>
          </div>
          <div className="shrink-0 pt-1">{statusChip(invoice, isPaid, isCancelled)}</div>
        </div>
      </div>

      <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {amountLabel}
            </p>
            <p
              className={`mt-1 text-4xl font-extrabold tracking-tight tabular-nums ${
                isPaid ? 'text-emerald-600' : 'text-slate-900'
              }`}
            >
              {formatPublicInvoiceAmount(headlineAmount, invoice.currency)}
            </p>
            {isPartial && typeof invoice.amountPaid === 'number' && (
              <p className="mt-1.5 text-sm text-slate-500">
                Total {formatPublicInvoiceAmount(invoice.total, invoice.currency)} &bull; Paid{' '}
                {formatPublicInvoiceAmount(invoice.amountPaid, invoice.currency)}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Due</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatDate(invoice.dueDate)}
            </p>
          </div>
        </div>
        {isPartial && paidFraction > 0 && (
          <div
            role="progressbar"
            aria-valuenow={paidFraction}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${paidFraction}% of invoice paid`}
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-primary-600 transition-[width] duration-500 ease-out"
              style={{ width: `${paidFraction}%` }}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 px-6 py-5 sm:px-8">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">Billed To</p>
          <p className="mt-1 truncate font-semibold text-slate-900">{invoice.customerName}</p>
        </div>
        <div className="min-w-0 text-right">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">Issued</p>
          <p className="mt-1 font-semibold text-slate-900">{formatDate(invoice.issueDate)}</p>
        </div>
      </div>

      {isPaid && (
        <div className="flex items-center gap-2 border-t border-emerald-100 bg-emerald-50 px-6 py-3.5 sm:px-8">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span className="text-sm font-medium text-emerald-800">
            This invoice has been paid
          </span>
        </div>
      )}

      {isCancelled && (
        <div className="flex items-center gap-2 border-t border-red-100 bg-red-50 px-6 py-3.5 sm:px-8">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
          <span className="text-sm font-medium text-red-800">
            This invoice has been cancelled
          </span>
        </div>
      )}
    </section>
  );
}