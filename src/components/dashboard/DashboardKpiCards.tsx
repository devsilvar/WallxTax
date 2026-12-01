import { Link } from 'react-router-dom';
import { CircleDollarSign, Receipt, CheckCircle2, Shield } from 'lucide-react';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { DashboardData } from '@/pages/Dashboard.helpers.tsx';
import type { BusinessTaxPolicy } from '@/types/index.ts';

interface DashboardKpiCardsProps {
  dashboard: DashboardData | null;
  taxPolicy: BusinessTaxPolicy | null;
}

export function DashboardKpiCards({
  dashboard,
  taxPolicy,
}: DashboardKpiCardsProps) {
  useDisplayCurrency();

  const lt = dashboard?.lifetime;
  const currentMonth = dashboard?.currentMonth;

  return (
    <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 stagger-children'>
      <div className='rounded-xl border border-gray-200/80 bg-white p-4 shadow-xs hover:border-gray-300 transition-all'>
        <div className='flex items-center justify-between'>
          <span className='text-xs font-medium text-gray-500'>
            Total Tax Payable
          </span>
          <CircleDollarSign className='h-4 w-4 text-gray-400' />
        </div>
        <p className='mt-2 text-lg sm:text-xl font-bold text-gray-900 tabular-nums'>
          {formatNaira(lt?.totalTaxPayable ?? 0)}
        </p>
        <p className='mt-1 text-[11px] text-gray-400 font-body'>
          Across all filed periods
        </p>
      </div>

      <div className='rounded-xl border border-gray-200/80 bg-white p-4 shadow-xs hover:border-gray-300 transition-all'>
        <div className='flex items-center justify-between'>
          <span className='text-xs font-medium text-gray-500'>
            This Month's Tax
          </span>
          <Receipt className='h-4 w-4 text-gray-400' />
        </div>
        <p className='mt-2 text-lg sm:text-xl font-bold text-gray-900 tabular-nums'>
          {formatNaira(currentMonth?.taxPayable ?? 0)}
        </p>
        <div className='mt-1 flex items-center justify-between text-[11px]'>
          <span className='text-gray-400 font-body'>
            {currentMonth ? 'Current calculation' : 'Not calculated'}
          </span>
          <Link
            to='/tax'
            className='text-primary-600 font-semibold hover:text-primary-700'
          >
            View &rarr;
          </Link>
        </div>
      </div>

      <div className='rounded-xl border border-gray-200/80 bg-white p-4 shadow-xs hover:border-gray-300 transition-all'>
        <div className='flex items-center justify-between'>
          <span className='text-xs font-medium text-gray-500'>
            Reports Filed
          </span>
          <CheckCircle2 className='h-4 w-4 text-gray-400' />
        </div>
        <p className='mt-2 text-lg sm:text-xl font-bold text-gray-900 tabular-nums'>
          {String(lt?.reportsCount ?? 0)}
        </p>
        <p className='mt-1 text-[11px] text-gray-400 font-body'>
          NRS compliant reports
        </p>
      </div>

      <div className='rounded-xl border border-gray-200/80 bg-white p-4 shadow-xs hover:border-gray-300 transition-all'>
        <div className='flex items-center justify-between'>
          <span className='text-xs font-medium text-gray-500'>
            Tax Standard
          </span>
          <Shield className='h-4 w-4 text-gray-400' />
        </div>
        {taxPolicy && !taxPolicy.vat.chargeable ? (
          <>
            <p className='mt-2 text-base sm:text-lg font-bold text-emerald-700'>
              VAT Exempt
            </p>
            <p className='mt-1 text-[11px] text-gray-400 font-body'>
              VAT exempt — no monthly remittance
            </p>
          </>
        ) : (
          <>
            <p className='mt-2 text-lg sm:text-xl font-bold text-gray-900'>
              {dashboard?.taxConfig?.currentRate ?? (taxPolicy?.vat.rate ?? '')}%{' '}
              <span className='text-xs font-normal text-gray-500'>
                Gross Profit
              </span>
            </p>
            <p className='mt-1 text-[11px] text-gray-400 font-body'>
              NRS VAT standard
            </p>
          </>
        )}
      </div>
    </div>
  );
}
