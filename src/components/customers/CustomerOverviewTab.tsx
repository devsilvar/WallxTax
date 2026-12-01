import React from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  ShoppingBag,
} from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import Button from '@/components/ui/Button.tsx';
import EmptyState from '@/components/ui/EmptyState.tsx';
import { TableSkeleton } from '@/components/ui/Skeleton.tsx';
import { formatNaira, formatDateTime } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { CustomerHistoryQuery, Pagination, TimelineItem } from '@/types/index.ts';

const TIMELINE_KIND_META: Record<
  TimelineItem['kind'],
  { label: string; icon: React.ElementType; color: string; bg: string; border: string }
> = {
  sale: {
    label: 'Sale',
    icon: ShoppingBag,
    color: 'text-primary-700',
    bg: 'bg-primary-50',
    border: 'border-primary-200',
  },
  invoice: {
    label: 'Invoice',
    icon: FileText,
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
  },
  credit: {
    label: 'Credit Issued',
    icon: Clock,
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
  },
  credit_payment: {
    label: 'Repayment',
    icon: CheckCircle2,
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
  },
  voucher: {
    label: 'Voucher',
    icon: CreditCard,
    color: 'text-purple-700',
    bg: 'bg-purple-50',
    border: 'border-purple-200',
  },
};

export interface CustomerOverviewTabProps {
  history: TimelineItem[];
  historyPagination: Pagination | null;
  historyLoading: boolean;
  historyType: CustomerHistoryQuery['type'] | 'all';
  onSelectType: (type: CustomerHistoryQuery['type'] | 'all') => void;
  onPrevPage: () => void;
  onNextPage: () => void;
}

export default function CustomerOverviewTab({
  history,
  historyPagination,
  historyLoading,
  historyType,
  onSelectType,
  onPrevPage,
  onNextPage,
}: CustomerOverviewTabProps) {
  useDisplayCurrency();

  return (
    <div className="space-y-4">
      {/* Sub-filter chips */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2">
        {[
          { id: 'all' as const, label: 'All Activity' },
          { id: 'sale' as const, label: 'Sales Only' },
          { id: 'invoice' as const, label: 'Invoices Only' },
          { id: 'credit' as const, label: 'Credits Issued' },
          { id: 'credit_payment' as const, label: 'Repayments' },
          { id: 'voucher' as const, label: 'Card Ledgers' },
        ].map((chip) => (
          <button
            key={chip.id}
            onClick={() => onSelectType(chip.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              historyType === chip.id
                ? 'bg-gray-900 text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {historyLoading ? (
        <TableSkeleton rows={6} />
      ) : history.length === 0 ? (
        <EmptyState message="No activity recorded for this customer yet." icon={ShoppingBag} />
      ) : (
        <Card className="divide-y divide-gray-100 border border-gray-200/80 shadow-sm">
          {history.map((item) => {
            const meta = TIMELINE_KIND_META[item.kind] || TIMELINE_KIND_META.sale;
            const Icon = meta.icon;
            return (
              <div
                key={item.id}
                className="p-4 hover:bg-gray-50/70 transition-colors flex items-start justify-between gap-4"
              >
                <div className="flex items-start space-x-3.5 min-w-0">
                  <div className={`p-2.5 rounded-xl ${meta.bg} ${meta.color} flex-shrink-0 mt-0.5`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center space-x-2 flex-wrap">
                      <span className="font-semibold text-gray-900 text-sm">{item.title}</span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${meta.bg} ${meta.color} border ${meta.border}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs text-gray-400">• {formatDateTime(item.date, '—')}</span>
                    </div>
                    {item.subtitle && <p className="text-xs text-gray-500 truncate">{item.subtitle}</p>}
                    {item.refId && (
                      <p className="text-[11px] font-mono text-gray-400">Ref: {item.refId}</p>
                    )}
                    {item.notes && (
                      <p className="text-xs text-gray-600 bg-gray-50 p-2 rounded-lg mt-1 italic border border-gray-100">
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0 space-y-1">
                  <p className="text-sm font-bold text-gray-900 font-mono tracking-tight">
                    {formatNaira(item.amount)}
                  </p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                      item.status === 'confirmed' || item.status === 'paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.status === 'overdue' || item.status === 'written_off'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Pagination */}
      {historyPagination && historyPagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-gray-500">
            Showing page {historyPagination.page} of {historyPagination.totalPages} (
            {historyPagination.total} total events)
          </p>
          <div className="flex items-center space-x-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={!historyPagination.hasPrev}
              onClick={onPrevPage}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!historyPagination.hasNext}
              onClick={onNextPage}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
