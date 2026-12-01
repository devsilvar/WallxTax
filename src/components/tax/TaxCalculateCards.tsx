import type { FormEvent } from 'react';
import { AlertCircle, Download } from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import { formatMonth, formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { TaxCalculationResult } from '@/types/index.ts';

export interface TaxCalculateCardsProps {
  showCalc: boolean;
  calcMonth: string;
  setCalcMonth: (month: string) => void;
  calcYear: string;
  setCalcYear: (year: string) => void;
  calculating: boolean;
  downloadingPnlId: string | null;
  warnings: { type: string; message: string }[];
  calcResult: TaxCalculationResult | null;
  onCalculate: (e: FormEvent) => void;
  onDownloadPnl: (month: number, year: number, idKey: string) => void;
  onCloseCalc: () => void;
  onDismissResult: () => void;
}

export default function TaxCalculateCards({
  showCalc,
  calcMonth,
  setCalcMonth,
  calcYear,
  setCalcYear,
  calculating,
  downloadingPnlId,
  warnings,
  calcResult,
  onCalculate,
  onDownloadPnl,
  onCloseCalc,
  onDismissResult,
}: TaxCalculateCardsProps) {
  useDisplayCurrency();

  return (
    <>
      {showCalc && (
        <Card>
          <h2 className='mb-4 text-lg font-semibold text-gray-900'>
            Calculate Monthly Tax
          </h2>
          <form
            onSubmit={onCalculate}
            className='flex flex-wrap items-end gap-4'
          >
            <div className='space-y-1'>
              <label className='block text-sm font-medium text-gray-700'>
                Month
              </label>
              <select
                value={calcMonth}
                onChange={(e) => setCalcMonth(e.target.value)}
                className='block rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2000, i).toLocaleString('en', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label='Year'
              type='number'
              min='2020'
              max='2100'
              value={calcYear}
              onChange={(e) => setCalcYear(e.target.value)}
              required
            />
            <Button type='submit' isLoading={calculating}>
              Calculate
            </Button>
            <Button
              type='button'
              variant='outline'
              isLoading={downloadingPnlId === `calc-${calcYear}-${calcMonth}`}
              onClick={() =>
                onDownloadPnl(
                  Number(calcMonth),
                  Number(calcYear),
                  `calc-${calcYear}-${calcMonth}`,
                )
              }
            >
              <Download className='h-4 w-4 mr-1.5' /> P&amp;L Statement (PDF)
            </Button>
            <Button
              type='button'
              variant='secondary'
              onClick={onCloseCalc}
            >
              Cancel
            </Button>
          </form>
        </Card>
      )}

      {warnings.length > 0 && (
        <div className='space-y-2'>
          {warnings.map((w, i) => (
            <div
              key={i}
              className='flex items-start gap-3 rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-3'
            >
              <AlertCircle className='mt-0.5 h-5 w-5 text-yellow-600 shrink-0' />
              <p className='text-sm text-yellow-800'>{w.message}</p>
            </div>
          ))}
        </div>
      )}

      {calcResult && (
        <Card className='border-primary-200 bg-primary-50/40'>
          <div className='flex items-start justify-between gap-4'>
            <div>
              <h3 className='text-sm font-semibold text-gray-900'>
                {formatMonth(calcResult.taxMonth, 'long')} — statutory assessment
              </h3>
              <p className='mt-1 text-xs leading-relaxed text-gray-600'>
                {calcResult.advisory?.note ?? 'Calculation complete.'}
              </p>
            </div>
            <button
              type='button'
              onClick={onDismissResult}
              className='shrink-0 text-xs font-medium text-gray-500 hover:text-gray-800'
              aria-label='Dismiss calculation result'
            >
              Dismiss
            </button>
          </div>

          <dl className='mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4'>
            {calcResult.strategyUsed === 'REVIEW_REQUIRED' ? (
              <div className='col-span-2 sm:col-span-4'>
                <dt className='text-[10px] font-semibold uppercase tracking-wider text-gray-500'>
                  Status
                </dt>
                <dd className='mt-0.5 text-sm font-bold text-amber-700'>
                  Pending review — no statutory rate applied
                </dd>
              </div>
            ) : (
              <div>
                <dt className='text-[10px] font-semibold uppercase tracking-wider text-gray-500'>
                  {calcResult.taxBasis === 'vat'
                    ? 'Net VAT payable'
                    : 'Monthly remittance'}
                </dt>
                <dd className='mt-0.5 text-sm font-bold text-primary-800 tabular-nums'>
                  {formatNaira(Number(calcResult.taxPayable))}
                </dd>
              </div>
            )}
            {calcResult.advisory?.outputVat !== undefined && (
              <div>
                <dt className='text-[10px] font-semibold uppercase tracking-wider text-gray-500'>
                  Output VAT
                </dt>
                <dd className='mt-0.5 text-sm font-semibold text-gray-800 tabular-nums'>
                  {formatNaira(Number(calcResult.advisory.outputVat))}
                </dd>
              </div>
            )}
            {calcResult.advisory?.inputVat !== undefined && (
              <div>
                <dt className='text-[10px] font-semibold uppercase tracking-wider text-gray-500'>
                  Input VAT
                </dt>
                <dd className='mt-0.5 text-sm font-semibold text-gray-800 tabular-nums'>
                  {formatNaira(Number(calcResult.advisory.inputVat))}
                </dd>
              </div>
            )}
            {calcResult.advisory?.annualCitEstimate !== undefined && (
              <div>
                <dt className='text-[10px] font-semibold uppercase tracking-wider text-gray-500'>
                  Annual CIT provision
                </dt>
                <dd className='mt-0.5 text-sm font-semibold text-gray-800 tabular-nums'>
                  {formatNaira(Number(calcResult.advisory.annualCitEstimate))}
                </dd>
              </div>
            )}
            {calcResult.advisory?.annualDevLevyEstimate !== undefined && (
              <div>
                <dt className='text-[10px] font-semibold uppercase tracking-wider text-gray-500'>
                  Annual dev levy
                </dt>
                <dd className='mt-0.5 text-sm font-semibold text-gray-800 tabular-nums'>
                  {formatNaira(Number(calcResult.advisory.annualDevLevyEstimate))}
                </dd>
              </div>
            )}
            {calcResult.advisory?.annualPitEstimate !== undefined && (
              <div>
                <dt className='text-[10px] font-semibold uppercase tracking-wider text-gray-500'>
                  Annual PIT estimate
                </dt>
                <dd className='mt-0.5 text-sm font-semibold text-gray-800 tabular-nums'>
                  {formatNaira(Number(calcResult.advisory.annualPitEstimate))}
                </dd>
              </div>
            )}
          </dl>

          {(calcResult.advisory?.annualCitEstimate !== undefined ||
            calcResult.advisory?.annualPitEstimate !== undefined) && (
            <p className='mt-3 text-[11px] text-gray-500'>
              Annual income-tax provisions are advisory — they are not collected
              monthly. Only the monthly figure above is remitted.
            </p>
          )}
        </Card>
      )}
    </>
  );
}
