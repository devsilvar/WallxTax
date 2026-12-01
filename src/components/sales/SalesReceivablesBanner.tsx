import { Link } from 'react-router-dom';
import { Wallet, AlertTriangle } from 'lucide-react';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';

interface SalesReceivablesBannerProps {
  totalOutstanding: number;
  overdueAmount: number;
  activeDebtors: number;
}

export default function SalesReceivablesBanner({
  totalOutstanding,
  overdueAmount,
  activeDebtors,
}: SalesReceivablesBannerProps) {
  useDisplayCurrency();

  if (totalOutstanding <= 0) return null;

  return (
    /* ── Receivables & Debtors Alert Banner ─────────────── */
    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
      <div className='flex items-center justify-between rounded-xl border border-amber-200/90 bg-amber-50/70 p-4'>
        <div className='flex items-center gap-3'>
          <div className='h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700 shrink-0'>
            <Wallet className='h-5 w-5' />
          </div>
          <div>
            <p className='text-xs font-semibold uppercase tracking-wider text-amber-800'>
              Outstanding Debt (Receivables)
            </p>
            <p className='text-lg sm:text-xl font-bold text-amber-900 tabular-nums'>
              {formatNaira(totalOutstanding)}
            </p>
            <p className='text-xs text-amber-700/80'>
              {activeDebtors} active debtor account{activeDebtors !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <Link
          to="/debtors"
          className='text-xs font-semibold text-amber-800 hover:text-amber-900 underline whitespace-nowrap'
        >
          View Debtors &rarr;
        </Link>
      </div>

      {overdueAmount > 0 && (
        <div className='flex items-center justify-between rounded-xl border border-rose-200/90 bg-rose-50/70 p-4'>
          <div className='flex items-center gap-3'>
            <div className='h-10 w-10 rounded-lg bg-rose-100 flex items-center justify-center text-rose-700 shrink-0'>
              <AlertTriangle className='h-5 w-5' />
            </div>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wider text-rose-800'>
                Past Due / Overdue Debt
              </p>
              <p className='text-lg sm:text-xl font-bold text-rose-900 tabular-nums'>
                {formatNaira(overdueAmount)}
              </p>
              <p className='text-xs text-rose-700/80'>
                Requires immediate collection / reminder
              </p>
            </div>
          </div>
          <Link
            to="/debtors?status=overdue"
            className='text-xs font-semibold text-rose-800 hover:text-rose-900 underline whitespace-nowrap'
          >
            Send Reminders &rarr;
          </Link>
        </div>
      )}
    </div>
  );
}
