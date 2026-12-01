import { Link } from 'react-router-dom';
import { Users, ArrowRight, Clock, BookOpen } from 'lucide-react';
import { EmptyMini } from '@/components/dashboard/DashboardMinis.tsx';
import { getCreditDueStatus } from '@/pages/Dashboard.helpers.tsx';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { CustomerCredit } from '@/types/index.ts';

interface DashboardRecentDebtorsProps {
  credits: CustomerCredit[];
}

export function DashboardRecentDebtors({
  credits,
}: DashboardRecentDebtorsProps) {
  useDisplayCurrency();

  return (
    <div className='rounded-xl border border-gray-200/80 bg-white shadow-xs hover:border-gray-300 transition-all duration-200 overflow-hidden'>
      <div className='flex items-center justify-between px-5 py-3.5 border-b border-gray-100'>
        <div className='flex items-center gap-2.5'>
          <div className='flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100/80 shrink-0'>
            <Users className='h-3.5 w-3.5' />
          </div>
          <div>
            <h2 className='text-[13px] font-semibold text-gray-900'>
              Recent Debtors
            </h2>
          </div>
        </div>
        <Link
          to='/debtors'
          className='group text-[11px] font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1 transition-colors'
        >
          View all debtors
          <ArrowRight className='h-3 w-3 transition-transform group-hover:translate-x-0.5' />
        </Link>
      </div>
      {credits.length > 0 ? (
        <div className='divide-y divide-gray-50'>
          {credits.slice(0, 5).map((credit) => {
            const dueStatus = getCreditDueStatus(
              credit.dueDate,
              credit.status,
            );
            const initials =
              credit.customerName
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0].toUpperCase())
                .join('') || 'C';

            return (
              <Link
                key={credit.id}
                to='/debtors'
                className='flex items-center justify-between px-5 py-3 hover:bg-gray-50/70 transition-colors group'
              >
                <div className='flex items-center gap-3 min-w-0'>
                  <div className='flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200/60 shrink-0 group-hover:border-indigo-200 group-hover:bg-indigo-50 group-hover:text-indigo-700 transition-colors'>
                    {initials}
                  </div>
                  <div className='min-w-0'>
                    <p className='text-[13px] font-semibold text-gray-900 truncate group-hover:text-primary-700 transition-colors'>
                      {credit.customerName}
                    </p>
                    <div className='flex items-center gap-1.5 mt-0.5'>
                      {credit.customerPhone && (
                        <span className='text-[11px] text-gray-400'>
                          {credit.customerPhone}
                        </span>
                      )}
                      {credit.customerPhone && (
                        <span className='h-0.5 w-0.5 rounded-full bg-gray-300' />
                      )}
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.2 rounded border ${dueStatus.color}`}
                      >
                        <Clock className='h-2.5 w-2.5' />
                        {dueStatus.label}
                      </span>
                    </div>
                  </div>
                </div>
                <div className='text-right shrink-0 ml-4'>
                  <p
                    className={`text-sm font-bold tabular-nums ${
                      credit.status === 'paid'
                        ? 'text-gray-400 line-through'
                        : credit.status === 'overdue'
                          ? 'text-rose-600'
                          : 'text-gray-900'
                    }`}
                  >
                    {formatNaira(Number(credit.balance))}
                  </p>
                  <span className='text-[10px] text-gray-400'>
                    {credit.status === 'paid' ? 'Settled' : 'Balance'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className='px-5 py-8'>
          <EmptyMini
            icon={BookOpen}
            message='No debtors yet'
            subMessage='Customer credit and outstanding balances appear here'
            linkTo='/debtors'
            linkLabel='Go to Debtors'
          />
        </div>
      )}
    </div>
  );
}
