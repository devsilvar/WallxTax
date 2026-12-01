import { Link } from 'react-router-dom';
import { ChevronRight, FileText } from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import EmptyState from '@/components/ui/EmptyState.tsx';
import { TableSkeleton } from '@/components/ui/Skeleton.tsx';
import { formatNaira, formatDate } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { Invoice } from '@/types/index.ts';

export interface CustomerInvoicesTabProps {
  invoicesData: Invoice[];
  invoicesLoading: boolean;
}

export default function CustomerInvoicesTab({
  invoicesData,
  invoicesLoading,
}: CustomerInvoicesTabProps) {
  useDisplayCurrency();

  return (
    <div className="space-y-4">
      {invoicesLoading ? (
        <TableSkeleton rows={5} />
      ) : invoicesData.length === 0 ? (
        <EmptyState message="No invoices issued to this customer." icon={FileText} />
      ) : (
        <Card className="divide-y divide-gray-100 border border-gray-200/80 shadow-sm overflow-hidden">
          <div className="bg-gray-50/80 px-4 py-3 text-xs font-semibold uppercase text-gray-500 grid grid-cols-12 gap-4">
            <span className="col-span-3">Invoice Number</span>
            <span className="col-span-3">Issue / Due Date</span>
            <span className="col-span-2 text-right">Total</span>
            <span className="col-span-2 text-right">Status</span>
            <span className="col-span-2 text-right">Action</span>
          </div>
          {invoicesData.map((inv) => (
            <div
              key={inv.id}
              className="px-4 py-3.5 hover:bg-gray-50/70 transition-colors grid grid-cols-12 gap-4 items-center text-sm"
            >
              <div className="col-span-3 font-mono font-semibold text-gray-900">
                {inv.invoiceNumber}
              </div>
              <div className="col-span-3 text-xs text-gray-500 space-y-0.5">
                <p>Issued: {formatDate(inv.issueDate, '—')}</p>
                <p>Due: {formatDate(inv.dueDate, '—')}</p>
              </div>
              <div className="col-span-2 text-right font-mono font-bold text-gray-900">
                {formatNaira(inv.total)}
              </div>
              <div className="col-span-2 text-right">
                <span
                  className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                    inv.status === 'paid'
                      ? 'bg-emerald-50 text-emerald-700'
                      : inv.status === 'overdue'
                        ? 'bg-rose-50 text-rose-700'
                        : inv.status === 'sent'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {inv.status}
                </span>
              </div>
              <div className="col-span-2 text-right">
                <Link
                  to={`/invoices/${inv.id}`}
                  className="text-xs text-primary-600 hover:text-primary-800 font-medium inline-flex items-center"
                >
                  View <ChevronRight className="h-3 w-3 ml-0.5" />
                </Link>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
