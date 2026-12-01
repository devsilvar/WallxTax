import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, FileText } from 'lucide-react';
import { statusDot } from '@/pages/Dashboard.helpers.tsx';
import { formatNaira, formatMonth } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { TaxReport } from '@/types/index.ts';

interface DashboardRecentReportsProps {
  reports: TaxReport[];
}

export function DashboardRecentReports({
  reports,
}: DashboardRecentReportsProps) {
  useDisplayCurrency();

  if (reports.length === 0) return null;

  return (
    <div className='rounded-t-none rounded-b-xl border border-gray-200/80 bg-white shadow-xs hover:border-gray-300 transition-all duration-200 overflow-hidden'>
      <div className='flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 text-white border-b border-purple-800/40'>
        <div className='flex items-center gap-2'>
          <FileText className='h-4 w-4 text-purple-200 stroke-[2]' />
          <h2 className='text-sm font-semibold text-white tracking-wide'>
            Recent Reports
          </h2>
        </div>
        <Link
          to='/tax'
          className='group text-xs font-semibold text-purple-200 hover:text-white flex items-center gap-1.5 transition-colors'
        >
          View all{' '}
          <ArrowRight className='h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1' />
        </Link>
      </div>
      <div className='px-5 py-4 overflow-x-auto'>
        <div className='min-w-[520px]'>
          <table className='w-full'>
            <thead>
              <tr className='text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 pb-2.5'>
                <th className='pb-2.5 text-left font-bold'>Period</th>
                <th className='pb-2.5 text-right font-bold'>Sales</th>
                <th className='pb-2.5 text-right font-bold'>Expenses</th>
                <th className='pb-2.5 text-right font-bold'>Tax Payable</th>
                <th className='pb-2.5 text-right font-bold'>Status</th>
                <th className='pb-2.5 text-right font-bold'>Action</th>
              </tr>
            </thead>
            <tbody className='text-xs divide-y divide-gray-50'>
              {reports.map((report) => (
                <tr
                  key={report.id}
                  className='group hover:bg-purple-50/25 transition-colors'
                >
                  <td className='py-3 text-gray-900 font-semibold'>
                    <div className='flex items-center gap-2'>
                      <span>{formatMonth(report.taxMonth)}</span>
                      {report.isFinalized && (
                        <span
                          title='Finalized report'
                          className='inline-flex'
                        >
                          <CheckCircle2 className='h-3.5 w-3.5 text-emerald-500' />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className='py-3 text-right text-gray-700 font-medium tabular-nums text-[12px]'>
                    {formatNaira(Number(report.totalSales))}
                  </td>
                  <td className='py-3 text-right text-gray-500 tabular-nums text-[12px]'>
                    {formatNaira(Number(report.totalExpenses))}
                  </td>
                  <td className='py-3 text-right font-bold text-gray-900 tabular-nums text-[12px]'>
                    {formatNaira(Number(report.taxPayable))}
                  </td>
                  <td className='py-3 text-right whitespace-nowrap'>
                    {statusDot(report.paymentStatus)}
                  </td>
                  <td className='py-3 text-right whitespace-nowrap'>
                    <Link
                      to={`/tax?highlight=${report.id}`}
                      className='inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 hover:text-primary-700 hover:underline px-2 py-0.5 rounded-md hover:bg-primary-50 transition-colors'
                    >
                      View &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
