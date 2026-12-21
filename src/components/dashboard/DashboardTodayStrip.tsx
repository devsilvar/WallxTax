import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDownRight, Plus, ReceiptText } from 'lucide-react';
import api from '@/lib/axios.ts';
import { formatNaira } from '@/lib/format.ts';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import { hasPerm } from '@/components/auth/PermissionGate.tsx';
import { useDashboardEvents } from '@/stores/dashboard.store.ts';
import type { Business, SalesOverviewResponse } from '@/types/index.ts';

interface DashboardTodayStripProps {
  business: Business | null;
}

/**
 * "Today" strip: sales, expenses and running tax for the current day, with
 * an add link. The numbers come from the same overview endpoint the chart
 * uses, with a today-only custom range — server computes the sums, so this
 * always matches the records on reload.
 */
export function DashboardTodayStrip({ business }: DashboardTodayStripProps) {
  useDisplayCurrency();
  const canReadSales = hasPerm('sales.read', business);
  const canReadExpenses = hasPerm('expenses.read', business);
  const [data, setData] = useState<SalesOverviewResponse | null>(null);
  const [failed, setFailed] = useState(false);

  const fetchToday = useCallback(async () => {
    if (!business || (!canReadSales && !canReadExpenses)) return;
    const today = new Date();
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    try {
      const res = await api.get(`/businesses/${business.id}/sales/overview`, {
        params: { period: 'custom', from: iso(today), to: iso(today), granularity: 'day' },
      });
      setData(res.data.data);
      setFailed(false);
    } catch {
      // The strip is a nudge, not a ledger. Hide it rather than show
      // zeros that could be read as "nothing happened today".
      setFailed(true);
    }
  }, [business, canReadSales, canReadExpenses]);

  useEffect(() => {
    setData(null);
    setFailed(false);
    fetchToday();
  }, [fetchToday]);

  // After a sale/expense is recorded the dashboard refetches its bundle;
  // re-pull today's numbers on the same invalidation signal.
  const invalidationCounter = useDashboardEvents((s) => s.invalidationCounter);
  useEffect(() => {
    if (invalidationCounter === 0) return;
    fetchToday();
  }, [invalidationCounter, fetchToday]);

  if (!business || failed || (!canReadSales && !canReadExpenses)) return null;
  if (!data) return null;

  const todayPoint = data.timeline[data.timeline.length - 1];
  if (!todayPoint) return null;

  const sales = Number(todayPoint.sales) || 0;
  const expenses = Number(todayPoint.expenses) || 0;

  const dayLabel = todayPoint.label || 'Today';

  return (
    <div className='rounded-xl border border-gray-200/80 bg-white shadow-xs px-4 py-3 sm:px-5'>
      <div className='flex flex-col sm:flex-row sm:items-center gap-3'>
        <div className='flex items-center gap-2 min-w-0'>
          <span className='h-2 w-2 rounded-full bg-emerald-400 animate-pulse-soft shrink-0' />
          <p className='text-xs font-semibold text-gray-700 truncate'>
            Today · {dayLabel}
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-x-5 gap-y-2 flex-1'>
          <div className='flex items-center gap-1.5'>
            <ArrowUpRight className='h-3.5 w-3.5 text-emerald-500' />
            <span className='text-xs text-gray-500'>Sales</span>
            <span className='text-sm font-bold text-gray-900 tabular-nums'>
              {formatNaira(sales)}
            </span>
          </div>
          <div className='flex items-center gap-1.5'>
            <ArrowDownRight className='h-3.5 w-3.5 text-amber-500' />
            <span className='text-xs text-gray-500'>Expenses</span>
            <span className='text-sm font-bold text-gray-900 tabular-nums'>
              {formatNaira(expenses)}
            </span>
          </div>
          <div className='flex items-center gap-1.5'>
            <ReceiptText className='h-3.5 w-3.5 text-indigo-500' />
            <span className='text-xs text-gray-500'>Net today</span>
            <span
              className={`text-sm font-bold tabular-nums ${
                sales - expenses < 0 ? 'text-rose-600' : 'text-gray-900'
              }`}
            >
              {formatNaira(sales - expenses)}
            </span>
          </div>
        </div>

        <div className='flex items-center gap-2 shrink-0'>
          <Link
            to='/sales'
            className='inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 transition-colors'
          >
            <Plus className='h-3 w-3' /> Sale
          </Link>
          <Link
            to='/expenses'
            className='inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors'
          >
            <Plus className='h-3 w-3' /> Expense
          </Link>
        </div>
      </div>
    </div>
  );
}

export default DashboardTodayStrip;