import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  TrendingUp,
  CheckCircle2,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CircleDollarSign,
  FileText,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { MetricRow } from '@/components/dashboard/DashboardMinis.tsx';
import { statusDot } from '@/pages/Dashboard.helpers.tsx';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { TaxReport, BusinessTaxPolicy } from '@/types/index.ts';

interface DashboardCurrentMonthCardProps {
  currentMonth: TaxReport | null | undefined;
  taxPolicy: BusinessTaxPolicy | null;
  vatChargeableConfig?: boolean;
  /** Days in the current calendar month. */
  daysInMonth?: number;
  /** Day-of-month clamped to the month (1..daysInMonth). */
  dayOfMonth?: number;
}

export function DashboardCurrentMonthCard({
  currentMonth,
  taxPolicy,
  vatChargeableConfig,
  daysInMonth = 30,
  dayOfMonth = 1,
}: DashboardCurrentMonthCardProps) {
  useDisplayCurrency();
  const { t } = useTranslation('dashboard');

  const currentSalesNum = Number(currentMonth?.totalSales ?? 0);
  const currentProfitNum = Number(currentMonth?.grossProfit ?? 0);
  const currentMargin =
    currentSalesNum > 0 ? (currentProfitNum / currentSalesNum) * 100 : 0;
  const isOperatingLoss = currentSalesNum > 0 && currentProfitNum < 0;
  const clampedVisualMargin = Math.max(0, Math.min(100, currentMargin));
  const clampedDay = Math.max(1, Math.min(dayOfMonth, daysInMonth));

  return (
    <div className='lg:col-span-2 rounded-t-none rounded-b-xl border border-gray-200/80 bg-white shadow-xs hover:border-gray-300 transition-all duration-200 overflow-hidden'>
      <div className='flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 text-white border-b border-purple-800/40'>
        <div className='flex items-center gap-2'>
          <div className='h-2 w-2 rounded-full bg-emerald-400 animate-pulse-soft shadow-xs shadow-emerald-400/50' />
          <h2 className='text-sm font-semibold text-white tracking-wide'>
            {t('kpis.this_month')}
          </h2>
        </div>
        <div className='flex items-center gap-2'>
          <span
            className='text-[11px] font-medium text-white/70 tabular-nums'
            title={`Day ${clampedDay} of ${daysInMonth}`}
          >
            Day {clampedDay} of {daysInMonth}
          </span>
          {currentMonth && statusDot(currentMonth.paymentStatus, true)}
        </div>
      </div>
      {currentMonth ? (
        <div className='px-5 py-4 space-y-3'>
          {/* Profit margin circular gauge */}
          <div className='flex flex-col items-center justify-center pt-1 pb-1'>
            <div className='relative h-24 w-24'>
              <svg className='h-24 w-24 -rotate-90' viewBox='0 0 96 96'>
                <defs>
                  <linearGradient
                    id='marginRingGrad'
                    x1='0%'
                    y1='0%'
                    x2='100%'
                    y2='100%'
                  >
                    <stop
                      offset='0%'
                      stopColor={
                        isOperatingLoss
                          ? '#f43f5e'
                          : currentMargin >= 20
                            ? '#10b981'
                            : '#f59e0b'
                      }
                    />
                    <stop
                      offset='100%'
                      stopColor={
                        isOperatingLoss
                          ? '#e11d48'
                          : currentMargin >= 20
                            ? '#059669'
                            : '#d97706'
                      }
                    />
                  </linearGradient>
                </defs>
                {/* Background Track */}
                <circle
                  cx='48'
                  cy='48'
                  r='40'
                  fill='none'
                  stroke='#f1f5f9'
                  strokeWidth='7'
                />
                {/* Active Progress Arc */}
                {clampedVisualMargin > 0 && (
                  <circle
                    cx='48'
                    cy='48'
                    r='40'
                    fill='none'
                    stroke='url(#marginRingGrad)'
                    strokeWidth='7'
                    strokeLinecap='round'
                    strokeDasharray='251.33'
                    strokeDashoffset={
                      251.33 - (clampedVisualMargin / 100) * 251.33
                    }
                    className='transition-all duration-1000 ease-out'
                  />
                )}
              </svg>
              {/* Perfectly centered text overlay */}
              <div className='absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none'>
                <span
                  className={`text-xl font-black tabular-nums leading-none tracking-tight ${
                    isOperatingLoss ? 'text-rose-600' : 'text-gray-900'
                  }`}
                >
                  {currentSalesNum > 0
                    ? `${currentMargin.toFixed(0)}%`
                    : '0%'}
                </span>
                <span className='text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1.5 leading-none'>
                  Margin
                </span>
              </div>
            </div>

            {/* Status benchmark pill */}
            <div className='mt-2.5 flex items-center justify-center'>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  currentSalesNum === 0
                    ? 'bg-gray-50 text-gray-500 border-gray-200'
                    : isOperatingLoss
                      ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                      : currentMargin >= 20
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                        : 'bg-amber-50 text-amber-700 border-amber-200/80'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    currentSalesNum === 0
                      ? 'bg-gray-400'
                      : isOperatingLoss
                        ? 'bg-rose-500'
                        : currentMargin >= 20
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                  }`}
                />
                {currentSalesNum === 0
                  ? 'No sales recorded'
                  : isOperatingLoss
                    ? 'Operating Loss'
                    : currentMargin >= 20
                      ? 'Healthy Margin (≥20%)'
                      : 'Below Target (<20%)'}
              </span>
            </div>
          </div>

          <div className='space-y-2 border-t border-gray-100 pt-3'>
            <MetricRow
              label='Sales'
              value={formatNaira(Number(currentMonth.totalSales))}
              icon={
                <ArrowUpRight className='h-3.5 w-3.5 text-emerald-500' />
              }
            />
            <MetricRow
              label='Expenses'
              value={formatNaira(Number(currentMonth.totalExpenses))}
              icon={
                <ArrowDownRight className='h-3.5 w-3.5 text-amber-500' />
              }
            />
            <MetricRow
              label={t('kpis.gross_profit')}
              value={formatNaira(Number(currentMonth.grossProfit))}
              icon={<TrendingUp className='h-3.5 w-3.5 text-indigo-500' />}
            />
          </div>

          <div className='border-t border-gray-100 pt-3'>
            <MetricRow
              label={
                (vatChargeableConfig ??
                  (taxPolicy ? taxPolicy.vat.chargeable : undefined)) ===
                false
                  ? 'Monthly remittance (VAT-exempt)'
                  : `Net VAT @ ${Number(currentMonth.taxRate)}%`
              }
              value={formatNaira(Number(currentMonth.taxPayable))}
              icon={
                <CircleDollarSign className='h-3.5 w-3.5 text-rose-500' />
              }
              bold
            />
          </div>

          <div className='flex flex-wrap items-center gap-2 pt-2'>
            {currentMonth.isFinalized ? (
              <span className='inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 bg-emerald-50 rounded-full px-2.5 py-0.5 border border-emerald-100'>
                <CheckCircle2 className='h-3 w-3' /> Finalized
              </span>
            ) : (
              <span className='inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500 bg-gray-50 rounded-full px-2.5 py-0.5 border border-gray-200'>
                <Clock className='h-3 w-3' /> Draft
              </span>
            )}
            {currentMonth.isLocked && (
              <span className='inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-600 bg-blue-50 rounded-full px-2.5 py-0.5 border border-blue-100'>
                <CreditCard className='h-3 w-3' /> Paid
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className='px-5 py-8 text-center'>
          <FileText className='mx-auto h-6 w-6 text-gray-300' />
          <p className='mt-2 text-sm font-medium text-gray-600'>
            No report for this month yet
          </p>
          <p className='text-xs text-gray-400 mt-1 font-body'>
            Calculate your tax to see live metrics here
          </p>
          <Link to='/tax' className='mt-4 inline-block'>
            <Button
              size='sm'
              variant='secondary'
              subscriptionExempt={true}
              className='text-xs rounded-lg'
            >
              Calculate Tax
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
