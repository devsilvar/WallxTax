import {
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  FileText,
  Clock,
} from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import { formatNaira, formatDate } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { CustomerCard, CustomerKpis } from '@/types/index.ts';

export interface CustomerKpiStripProps {
  kpis: CustomerKpis | null;
  card: CustomerCard | null;
}

export default function CustomerKpiStrip({ kpis, card }: CustomerKpiStripProps) {
  useDisplayCurrency();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      <Card className="p-5 border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-gray-50/50">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-emerald-100">
            <ShoppingBag className="h-5 w-5 text-emerald-700" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Total Spent
          </span>
        </div>
        <p className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
          {formatNaira(kpis?.totalSpent ?? 0)}
        </p>
        <p className="text-[11px] text-gray-500">Lifetime revenue</p>
      </Card>

      <Card className="p-5 border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-gray-50/50">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-blue-100">
            <CheckCircle2 className="h-5 w-5 text-blue-700" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Orders
          </span>
        </div>
        <p className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
          {kpis?.orderCount ?? 0}
        </p>
        <p className="text-[11px] text-gray-500">
          {kpis?.avgOrder ? `Avg: ${formatNaira(kpis.avgOrder)}` : 'No orders yet'}
        </p>
      </Card>

      <Card
        className={`p-5 border-0 shadow-md hover:shadow-lg transition-shadow ${
          (kpis?.outstandingCredit ?? 0) > 0
            ? 'bg-gradient-to-br from-rose-50 to-rose-100/50'
            : 'bg-gradient-to-br from-white to-gray-50/50'
        }`}
      >
        <div className="flex items-start justify-between mb-3">
          <div
            className={`p-2 rounded-lg ${
              (kpis?.outstandingCredit ?? 0) > 0 ? 'bg-rose-200' : 'bg-gray-100'
            }`}
          >
            <AlertCircle
              className={`h-5 w-5 ${
                (kpis?.outstandingCredit ?? 0) > 0 ? 'text-rose-700' : 'text-gray-500'
              }`}
            />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Debt
          </span>
        </div>
        <p
          className={`text-2xl font-bold tracking-tight mb-1 ${
            (kpis?.outstandingCredit ?? 0) > 0 ? 'text-rose-700' : 'text-gray-900'
          }`}
        >
          {formatNaira(kpis?.outstandingCredit ?? 0)}
        </p>
        <p className="text-[11px] text-gray-500">
          {(kpis?.totalCredits ?? 0) > 0
            ? `${kpis?.totalCredits} credit line(s)`
            : 'No outstanding debt'}
        </p>
      </Card>

      <Card className="p-5 border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-purple-50 to-purple-100/50">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-purple-200">
            <CreditCard className="h-5 w-5 text-purple-700" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Store Card
          </span>
        </div>
        <p className="text-2xl font-bold text-purple-700 tracking-tight mb-1">
          {formatNaira(card?.balance ?? kpis?.voucherBalance ?? 0)}
        </p>
        <p className="text-[11px] text-gray-600 font-mono">
          {card?.cardCode ? card.cardCode : 'Not activated'}
        </p>
      </Card>

      <Card className="p-5 border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-gray-50/50">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-amber-100">
            <FileText className="h-5 w-5 text-amber-700" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Invoices
          </span>
        </div>
        <p className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
          {kpis?.totalInvoices ?? 0}
        </p>
        <p className="text-[11px] text-gray-500">Total issued</p>
      </Card>

      <Card className="p-5 border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-gray-50/50">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-gray-100">
            <Clock className="h-5 w-5 text-gray-700" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Last Order
          </span>
        </div>
        <p className="text-sm font-bold text-gray-900 tracking-tight mb-1 truncate">
          {kpis?.lastPurchaseAt ? formatDate(kpis.lastPurchaseAt, '—') : 'Never'}
        </p>
        <p className="text-[11px] text-gray-500 truncate">
          {kpis?.lastPurchaseAt ? 'Most recent' : 'No activity'}
        </p>
      </Card>
    </div>
  );
}
