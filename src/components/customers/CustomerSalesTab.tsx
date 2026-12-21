import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import EmptyState from '@/components/ui/EmptyState.tsx';
import { TableSkeleton } from '@/components/ui/Skeleton.tsx';
import { formatNaira, formatDateTime } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { SalesTransaction } from '@/types/index.ts';

export interface CustomerSalesTabProps {
  salesData: SalesTransaction[];
  salesLoading: boolean;
}

export default function CustomerSalesTab({
  salesData,
  salesLoading,
}: CustomerSalesTabProps) {
  useDisplayCurrency();

  return (
    <div className="space-y-4">
      {salesLoading ? (
        <TableSkeleton rows={5} />
      ) : salesData.length === 0 ? (
        <EmptyState
          message="Record a sale from the Sales page and link it to this customer. Their history and balance will build here."
          title="No sales linked yet"
          icon={ShoppingBag}
        >
          <Link
            to="/sales?new=true"
            className="inline-flex min-h-[36px] items-center rounded-lg bg-primary-600 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
          >
            Record a sale
          </Link>
        </EmptyState>
      ) : (
        <Card className="divide-y divide-gray-100 border border-gray-200/80 shadow-sm overflow-hidden">
          <div className="bg-gray-50/80 px-4 py-3 text-xs font-semibold uppercase text-gray-500 grid grid-cols-12 gap-4">
            <span className="col-span-3">Reference / Description</span>
            <span className="col-span-3">Date</span>
            <span className="col-span-2">Source</span>
            <span className="col-span-2 text-right">Amount</span>
            <span className="col-span-2 text-right">Status</span>
          </div>
          {salesData.map((s) => (
            <div
              key={s.id}
              className="px-4 py-3.5 hover:bg-gray-50/70 transition-colors grid grid-cols-12 gap-4 items-center text-sm"
            >
              <div className="col-span-3 min-w-0">
                <p className="font-semibold text-gray-900 truncate">
                  {s.description || s.referenceId || 'Standard Sale'}
                </p>
                {s.referenceId && (
                  <p className="text-xs font-mono text-gray-400 truncate">{s.referenceId}</p>
                )}
              </div>
              <div className="col-span-3 text-xs text-gray-500">
                {formatDateTime(s.transactionDate, '—')}
              </div>
              <div className="col-span-2">
                <span className="inline-block px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700 capitalize">
                  {s.source.replace('_', ' ')}
                </span>
              </div>
              <div className="col-span-2 text-right font-mono font-semibold text-gray-900">
                {formatNaira(s.amount)}
              </div>
              <div className="col-span-2 text-right">
                <span
                  className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                    s.status === 'confirmed'
                      ? 'bg-emerald-50 text-emerald-700'
                      : s.status === 'reversed'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {s.status}
                </span>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
