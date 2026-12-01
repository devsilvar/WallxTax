import { BarChart3, Activity } from 'lucide-react';
import { statusDot, type TrendItem } from '@/pages/Dashboard.helpers.tsx';
import { formatNaira, formatMonth } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';

interface DashboardTrendsTableProps {
  trends: TrendItem[];
}

export function DashboardTrendsTable({ trends }: DashboardTrendsTableProps) {
  useDisplayCurrency();

  const maxSales = Math.max(...trends.map((t) => Number(t.totalSales)), 1);

  return (
    <div className='lg:col-span-3 rounded-t-none rounded-b-xl border border-gray-200/80 bg-white shadow-xs hover:border-gray-300 transition-all duration-200 overflow-hidden flex flex-col justify-start'>
      <div className='flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 text-white border-b border-purple-800/40'>
        <div className='flex items-center gap-2'>
          <BarChart3 className='h-4 w-4 text-purple-200 stroke-[2]' />
          <h2 className='text-sm font-semibold text-white tracking-wide'>
            Monthly Trends
          </h2>
        </div>
        <span className='text-[11px] font-medium text-purple-200 bg-white/10 rounded-full px-2.5 py-0.5 border border-white/15 hidden sm:inline-flex backdrop-blur-xs'>
          Last 6 months
        </span>
      </div>
      {trends.length > 0 ? (
        <div className='px-5 py-3.5 overflow-x-auto w-full'>
          <div className='min-w-[500px]'>
            <table className='w-full'>
              <thead>
                <tr className='text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 pb-2.5'>
                  <th className='pb-2.5 text-left font-bold'>Month</th>
                  <th
                    className='pb-2.5 text-left pl-3 font-bold'
                    style={{ width: '32%' }}
                  >
                    Sales Volume
                  </th>
                  <th className='pb-2.5 text-right font-bold'>Tax Payable</th>
                  <th className='pb-2.5 text-right font-bold'>Margin</th>
                  <th className='pb-2.5 text-right font-bold'>Status</th>
                </tr>
              </thead>
              <tbody className='text-xs divide-y divide-gray-50'>
                {trends
                  .slice()
                  .reverse()
                  .map((t) => {
                    const barWidth = Math.max(
                      (Number(t.totalSales) / maxSales) * 100,
                      4,
                    );
                    const marginNum = Number(t.profitMargin ?? 0);
                    return (
                      <tr
                        key={t.taxMonth}
                        className='group hover:bg-purple-50/25 transition-colors'
                      >
                        <td className='py-3 text-gray-900 font-semibold whitespace-nowrap'>
                          {formatMonth(t.taxMonth)}
                        </td>
                        <td className='py-3 pl-3'>
                          <div className='flex items-center gap-2.5'>
                            <div className='flex-1 h-2 rounded-full bg-gray-100 overflow-hidden'>
                              <div
                                className='h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500 shadow-xs'
                                style={{ width: `${barWidth}%` }}
                              />
                            </div>
                            <span className='text-gray-700 font-medium tabular-nums text-[12px] shrink-0'>
                              {formatNaira(Number(t.totalSales))}
                            </span>
                          </div>
                        </td>
                        <td className='py-3 text-right text-gray-700 font-medium tabular-nums text-[12px]'>
                          {formatNaira(Number(t.taxPayable))}
                        </td>
                        <td className='py-3 text-right'>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums border ${
                              marginNum >= 20
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                : marginNum > 0
                                  ? 'bg-amber-50 text-amber-700 border-amber-200/80'
                                  : 'bg-rose-50 text-rose-700 border-rose-200/80'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                marginNum >= 20
                                  ? 'bg-emerald-500'
                                  : marginNum > 0
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                              }`}
                            />
                            {marginNum.toFixed(1)}%
                          </span>
                        </td>
                        <td className='py-3 text-right whitespace-nowrap'>
                          {statusDot(t.paymentStatus)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className='px-5 py-8 text-center'>
          <Activity className='mx-auto h-6 w-6 text-gray-300' />
          <p className='mt-2 text-sm font-medium text-gray-600'>
            No trend data yet
          </p>
          <p className='text-xs text-gray-400 mt-1 font-body'>
            Your monthly overview will appear here
          </p>
        </div>
      )}
    </div>
  );
}
