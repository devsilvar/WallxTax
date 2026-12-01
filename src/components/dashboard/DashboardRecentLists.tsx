import { Link } from 'react-router-dom';
import {
  Receipt,
  Wallet,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  LoadFailureMini,
  EmptyMini,
} from '@/components/dashboard/DashboardMinis.tsx';
import { formatNaira, formatDate } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { SalesTransaction, Expense } from '@/types/index.ts';

interface DashboardRecentListsProps {
  sales: SalesTransaction[];
  expenses: Expense[];
  salesFailed: boolean;
  expensesFailed: boolean;
  onRetry: () => void;
}

export function DashboardRecentLists({
  sales,
  expenses,
  salesFailed,
  expensesFailed,
  onRetry,
}: DashboardRecentListsProps) {
  useDisplayCurrency();

  return (
    <div className='grid grid-cols-1 gap-4 lg:grid-cols-2 stagger-children'>
      {/* Recent Sales */}
      <div className='rounded-t-none rounded-b-xl border border-gray-200/80 bg-white shadow-xs hover:border-gray-300 transition-all duration-200 overflow-hidden flex flex-col justify-start'>
        <div className='flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 text-white border-b border-purple-800/40'>
          <div className='flex items-center gap-2'>
            <Receipt className='h-4 w-4 text-purple-200 stroke-[2]' />
            <h2 className='text-sm font-semibold text-white tracking-wide'>
              Recent Sales
            </h2>
          </div>
          <Link
            to='/sales'
            className='group text-xs font-semibold text-purple-200 hover:text-white flex items-center gap-1.5 transition-colors'
          >
            View all{' '}
            <ArrowRight className='h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1' />
          </Link>
        </div>
        {sales.length > 0 ? (
          <div className='px-5 py-3 space-y-1 divide-y divide-gray-50 w-full'>
            {sales.map((sale) => (
              <div
                key={sale.id}
                className='flex items-center justify-between py-2.5 hover:bg-emerald-50/30 -mx-2.5 px-2.5 rounded-xl transition-all duration-200 group'
              >
                <div className='flex items-center gap-2.5 min-w-0'>
                  <div className='flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 border border-emerald-100/80 text-emerald-600 shrink-0 shadow-xs group-hover:scale-105 group-hover:bg-emerald-100/70 transition-all duration-200'>
                    <ArrowUpRight className='h-3.5 w-3.5' strokeWidth={2} />
                  </div>
                  <div className='min-w-0'>
                    <p className='text-xs sm:text-[13px] font-semibold text-gray-900 truncate group-hover:text-emerald-700 transition-colors'>
                      {sale.description || sale.source.replace(/_/g, ' ')}
                    </p>
                    <p className='text-[11px] text-gray-400 flex items-center gap-1.5 mt-0.5'>
                      <span className='capitalize font-medium text-gray-600'>
                        {sale.source.replace(/_/g, ' ')}
                      </span>
                      <span className='h-1 w-1 rounded-full bg-gray-300' />
                      <span>{formatDate(sale.transactionDate)}</span>
                    </p>
                  </div>
                </div>
                <div className='text-right shrink-0 ml-3'>
                  <p className='text-xs sm:text-sm font-bold text-emerald-600 tabular-nums'>
                    +{formatNaira(Number(sale.amount))}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : salesFailed ? (
          <div className='px-5 py-8'>
            <LoadFailureMini label='Recent sales' onRetry={onRetry} />
          </div>
        ) : (
          <div className='px-5 py-8'>
            <EmptyMini
              icon={Receipt}
              message='No sales recorded yet'
              subMessage='Start tracking your income'
              linkTo='/sales'
              linkLabel='Add Sale'
            />
          </div>
        )}
      </div>

      {/* Recent Expenses */}
      <div className='rounded-t-none rounded-b-xl border border-gray-200/80 bg-white shadow-xs hover:border-gray-300 transition-all duration-200 overflow-hidden flex flex-col justify-start'>
        <div className='flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 text-white border-b border-purple-800/40'>
          <div className='flex items-center gap-2'>
            <Wallet className='h-4 w-4 text-purple-200 stroke-[2]' />
            <h2 className='text-sm font-semibold text-white tracking-wide'>
              Recent Expenses
            </h2>
          </div>
          <Link
            to='/expenses'
            className='group text-xs font-semibold text-purple-200 hover:text-white flex items-center gap-1.5 transition-colors'
          >
            View all{' '}
            <ArrowRight className='h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1' />
          </Link>
        </div>
        {expenses.length > 0 ? (
          <div className='px-5 py-3 space-y-1 divide-y divide-gray-50 w-full'>
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className='flex items-center justify-between py-2.5 hover:bg-rose-50/30 -mx-2.5 px-2.5 rounded-xl transition-all duration-200 group'
              >
                <div className='flex items-center gap-2.5 min-w-0'>
                  <div className='flex h-7 w-7 items-center justify-center rounded-full bg-rose-50 border border-rose-100/80 text-rose-600 shrink-0 shadow-xs group-hover:scale-105 group-hover:bg-rose-100/70 transition-all duration-200'>
                    <ArrowDownRight className='h-3.5 w-3.5' strokeWidth={2} />
                  </div>
                  <div className='min-w-0'>
                    <p className='text-xs sm:text-[13px] font-semibold text-gray-900 truncate group-hover:text-rose-700 transition-colors'>
                      {exp.description || exp.category.replace(/_/g, ' ')}
                    </p>
                    <p className='text-[11px] text-gray-400 flex items-center gap-1.5 mt-0.5'>
                      <span className='capitalize font-medium text-gray-600'>
                        {exp.category.replace(/_/g, ' ')}
                      </span>
                      <span className='h-1 w-1 rounded-full bg-gray-300' />
                      <span>{formatDate(exp.expenseDate)}</span>
                    </p>
                  </div>
                </div>
                <div className='text-right shrink-0 ml-3'>
                  <p className='text-xs sm:text-sm font-bold text-rose-600 tabular-nums'>
                    -{formatNaira(Number(exp.amount))}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : expensesFailed ? (
          <div className='px-5 py-8'>
            <LoadFailureMini label='Recent expenses' onRetry={onRetry} />
          </div>
        ) : (
          <div className='px-5 py-8'>
            <EmptyMini
              icon={Wallet}
              message='No expenses recorded yet'
              subMessage='Track your business spending'
              linkTo='/expenses'
              linkLabel='Add Expense'
            />
          </div>
        )}
      </div>
    </div>
  );
}
