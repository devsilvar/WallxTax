import type { SalesTransaction } from '@/types/index.ts';

interface SaleDvaPendingPickerProps {
  dvaPending: SalesTransaction[];
  loadingDva: boolean;
  linkedDvaSaleId: string | null;
  mode: 'single' | 'items';
  currentTotal: number;
  onSelectNone: () => void;
  onSelectDvaSale: (sale: SalesTransaction) => void;
}

export function SaleDvaPendingPicker({
  dvaPending,
  loadingDva,
  linkedDvaSaleId,
  mode,
  currentTotal,
  onSelectNone,
  onSelectDvaSale,
}: SaleDvaPendingPickerProps) {
  const selectedSale = linkedDvaSaleId
    ? dvaPending.find((s) => s.id === linkedDvaSaleId)
    : undefined;

  return (
    <div className='sm:col-span-2'>
      <div className='space-y-2'>
        <div className='flex items-center gap-2'>
          <label className='block text-xs font-semibold text-gray-700'>
            🔗 Link to pending bank transfer
          </label>
          {loadingDva && (
            <span className='text-[10px] text-gray-500'>Loading...</span>
          )}
        </div>
        {dvaPending.length === 0 && !loadingDva ? (
          <div className='p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600'>
            <p className='font-medium'>
              ○ No pending transfer — sale will be recorded as manual
            </p>
            <p className='text-[11px] text-gray-500 mt-1'>
              Waiting for the bank alert? The pending transfer will appear here
              automatically when it arrives.
            </p>
          </div>
        ) : (
          <div className='space-y-2 max-h-60 overflow-y-auto'>
            <label className='flex items-start gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors'>
              <input
                type='radio'
                name='dva-picker'
                checked={!linkedDvaSaleId}
                onChange={onSelectNone}
                className='mt-0.5'
              />
              <div className='flex-1'>
                <div className='text-xs font-medium text-gray-700'>
                  No pending transfer — record as manual
                </div>
                <div className='text-[11px] text-gray-500 mt-0.5'>
                  Enter amount and details manually
                </div>
              </div>
            </label>
            {dvaPending.map((sale) => {
              const isSelected = linkedDvaSaleId === sale.id;
              const hint =
                (sale.customerHint as string | undefined) ||
                sale.customerName ||
                'Bank Transfer';
              const amt = Number(sale.amount);
              const time = new Date(sale.transactionDate).toLocaleTimeString(
                'en-NG',
                { hour: '2-digit', minute: '2-digit' },
              );
              const ref = (sale.referenceId || '').slice(-6);
              return (
                <label
                  key={sale.id}
                  className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-blue-50 border-blue-500'
                      : 'bg-white border-gray-200 hover:border-gray-400'
                  }`}
                >
                  <input
                    type='radio'
                    name='dva-picker'
                    checked={isSelected}
                    onChange={() => onSelectDvaSale(sale)}
                    className='mt-0.5'
                  />
                  <div className='flex-1 min-w-0'>
                    <div className='text-sm font-bold text-gray-900'>
                      ₦{amt.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                    </div>
                    <div className='text-xs text-gray-600 mt-1'>
                      {hint} · {time} {ref && `· ref_${ref}`}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
        {linkedDvaSaleId && mode === 'single' && (
          <div className='p-2 bg-blue-50 border border-blue-200 rounded text-[11px] text-blue-700'>
            Amount locked to bank transfer — this sale will record at the bank
            amount
          </div>
        )}
        {linkedDvaSaleId && mode === 'items' && (
          <div className='p-2 bg-blue-50 border border-blue-200 rounded text-[11px] text-blue-700'>
            Bank: ₦
            {selectedSale
              ? Number(selectedSale.amount).toLocaleString('en-NG', {
                  minimumFractionDigits: 2,
                })
              : '0.00'}
            {' · '}
            Basket: ₦
            {currentTotal.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            {Math.abs(Number(selectedSale?.amount || 0) - currentTotal) >
              0.01 && (
              <span className='ml-1 text-amber-700'>
                · Δ{' '}
                {currentTotal - Number(selectedSale?.amount || 0) > 0
                  ? '+'
                  : ''}
                ₦
                {Math.abs(
                  currentTotal - Number(selectedSale?.amount || 0),
                ).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
