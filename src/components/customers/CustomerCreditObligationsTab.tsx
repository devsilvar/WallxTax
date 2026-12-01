import { Link } from 'react-router-dom';
import Card from '@/components/ui/Card.tsx';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { CustomerKpis } from '@/types/index.ts';

export interface CustomerCreditObligationsTabProps {
  kpis: CustomerKpis | null;
}

export default function CustomerCreditObligationsTab({
  kpis,
}: CustomerCreditObligationsTabProps) {
  useDisplayCurrency();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          Credit sales and repayments tracked in the debtor ledger for this client.
        </p>
        <Link to="/debtors" className="text-xs text-primary-600 hover:underline font-medium">
          Open Full Debtors Ledger →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 border border-amber-200/80 bg-amber-50/20">
          <p className="text-xs font-semibold uppercase text-amber-800">Outstanding Balance</p>
          <p className="text-3xl font-extrabold text-amber-900 mt-2 font-mono">
            {formatNaira(kpis?.outstandingCredit ?? 0)}
          </p>
          <p className="text-xs text-amber-700/80 mt-1">
            Total credit obligations remaining unpaid.
          </p>
        </Card>

        <Card className="p-5 border border-emerald-200/80 bg-emerald-50/20">
          <p className="text-xs font-semibold uppercase text-emerald-800">Total Repaid</p>
          <p className="text-3xl font-extrabold text-emerald-900 mt-2 font-mono">
            {formatNaira(kpis?.totalCreditPayments ?? 0)}
          </p>
          <p className="text-xs text-emerald-700/80 mt-1">
            Total recoveries credited towards debtor ledger.
          </p>
        </Card>
      </div>
    </div>
  );
}
