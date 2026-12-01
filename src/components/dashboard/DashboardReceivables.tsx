import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Wallet,
  ArrowRight,
  Clock,
  CircleDollarSign,
  Users,
} from 'lucide-react';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { CreditSummary } from '@/types/index.ts';

interface DashboardReceivablesProps {
  summary: CreditSummary | null;
  unknown: boolean;
}

export function DashboardReceivables({
  summary,
  unknown,
}: DashboardReceivablesProps) {
  useDisplayCurrency();

  const receivablesOutstanding = unknown
    ? '—'
    : formatNaira(summary?.totalOutstanding ?? 0);
  const receivablesOverdue = unknown
    ? '—'
    : formatNaira(summary?.overdueAmount ?? 0);
  const receivablesRecovered = unknown
    ? '—'
    : formatNaira(summary?.recoveredThisMonth ?? 0);
  const receivablesDebtors = unknown
    ? '—'
    : String(summary?.activeDebtors ?? 0);
  const hasOverdueReceivables = !unknown && (summary?.overdueAmount ?? 0) > 0;

  return (
    <div className='rounded-xl border border-gray-200/80 bg-white p-5 shadow-xs hover:border-gray-300 transition-all duration-200'>
      <div className='flex items-center justify-between mb-4'>
        <div className='flex items-center gap-3'>
          <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0 shadow-xs'>
            <Wallet className='h-4 w-4' />
          </div>
          <div>
            <div className='flex items-center gap-2'>
              <h3 className='text-[13px] font-bold text-gray-900'>
                Receivables & Debtors
              </h3>
              <span className='inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-100/80'>
                {receivablesDebtors} active
              </span>
            </div>
            <p className='text-[11px] text-gray-400 mt-0.5'>
              Money owed to you by customers & credit accounts
            </p>
          </div>
        </div>
        <Link
          to='/debtors'
          className='group text-[11px] font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1 bg-primary-50/60 hover:bg-primary-50 px-2.5 py-1 rounded-lg border border-primary-200/40 transition-all'
        >
          Manage Book
          <ArrowRight className='h-3 w-3 transition-transform group-hover:translate-x-0.5' />
        </Link>
      </div>

      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
        {/* Outstanding */}
        <div className='rounded-xl bg-gray-50/70 p-3 border border-gray-100/80 hover:bg-gray-50 transition-colors'>
          <div className='flex items-center justify-between'>
            <span className='text-[10px] font-medium text-gray-500 uppercase tracking-wider'>
              Outstanding
            </span>
            <CircleDollarSign className='h-3.5 w-3.5 text-amber-600' />
          </div>
          <p className='mt-1 text-base sm:text-lg font-bold text-gray-900 tabular-nums leading-none'>
            {receivablesOutstanding}
          </p>
          <span className='text-[10px] text-gray-400 block mt-1'>
            Unpaid balance
          </span>
        </div>

        {/* Overdue */}
        <div
          className={`rounded-xl p-3 border transition-colors ${
            hasOverdueReceivables
              ? 'bg-rose-50/50 border-rose-200/70'
              : 'bg-gray-50/70 border-gray-100/80'
          }`}
        >
          <div className='flex items-center justify-between'>
            <span
              className={`text-[10px] font-medium uppercase tracking-wider ${
                hasOverdueReceivables ? 'text-rose-700' : 'text-gray-500'
              }`}
            >
              Overdue
            </span>
            <Clock
              className={`h-3.5 w-3.5 ${hasOverdueReceivables ? 'text-rose-600' : 'text-gray-400'}`}
            />
          </div>
          <p
            className={`mt-1 text-base sm:text-lg font-bold tabular-nums leading-none ${
              hasOverdueReceivables ? 'text-rose-600' : 'text-gray-900'
            }`}
          >
            {receivablesOverdue}
          </p>
          <span
            className={`text-[10px] block mt-1 ${
              hasOverdueReceivables
                ? 'text-rose-600 font-medium'
                : 'text-gray-400'
            }`}
          >
            {unknown
              ? 'Could not load'
              : hasOverdueReceivables
                ? 'Needs urgent collection'
                : 'None overdue'}
          </span>
        </div>

        {/* Recovered This Month */}
        <div className='rounded-xl bg-emerald-50/40 p-3 border border-emerald-100/70 hover:bg-emerald-50/60 transition-colors'>
          <div className='flex items-center justify-between'>
            <span className='text-[10px] font-medium text-emerald-800 uppercase tracking-wider'>
              Recovered (Month)
            </span>
            <TrendingUp className='h-3.5 w-3.5 text-emerald-600' />
          </div>
          <p className='mt-1 text-base sm:text-lg font-bold text-emerald-600 tabular-nums leading-none'>
            {receivablesRecovered}
          </p>
          <span className='text-[10px] text-emerald-700/80 block mt-1'>
            Tax recognized
          </span>
        </div>

        {/* Active Debtors */}
        <div className='rounded-xl bg-indigo-50/40 p-3 border border-indigo-100/70 hover:bg-indigo-50/60 transition-colors'>
          <div className='flex items-center justify-between'>
            <span className='text-[10px] font-medium text-indigo-800 uppercase tracking-wider'>
              Debtors
            </span>
            <Users className='h-3.5 w-3.5 text-indigo-600' />
          </div>
          <p className='mt-1 text-base sm:text-lg font-bold text-indigo-900 tabular-nums leading-none'>
            {receivablesDebtors}
          </p>
          <span className='text-[10px] text-indigo-700/80 block mt-1'>
            Total owing customers
          </span>
        </div>
      </div>
    </div>
  );
}
