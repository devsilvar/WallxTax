import { HandCoins } from 'lucide-react';
import Input from '@/components/ui/Input.tsx';
import CustomerAutocomplete from '@/components/customers/CustomerAutocomplete.tsx';
import type { Customer } from '@/types/index.ts';

export function SaleCashChangeSection({
  businessId,
  amountReceived,
  currentTotal,
  creditChangeToVoucher,
  changeCustomer,
  onAmountReceivedChange,
  onToggleCreditChange,
  onSelectChangeCustomer,
}: {
  businessId: string;
  amountReceived: string;
  currentTotal: number;
  creditChangeToVoucher: boolean;
  changeCustomer: Customer | null;
  onAmountReceivedChange: (value: string) => void;
  onToggleCreditChange: (checked: boolean) => void;
  onSelectChangeCustomer: (customer: Customer | null) => void;
}) {
  return (
    <div className='sm:col-span-2 p-3 bg-gray-50 border border-gray-200 rounded space-y-2.5'>
      <Input
        label='Amount Received from Customer (₦)'
        type='number'
        inputMode='decimal'
        placeholder='e.g. 5000'
        value={amountReceived}
        onChange={(e) => onAmountReceivedChange(e.target.value)}
        className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
      />
      {Number(amountReceived) > currentTotal && (
        <div className='p-2.5 bg-emerald-50 border border-emerald-200 rounded space-y-2'>
          <div className='flex items-center justify-between'>
            <span className='text-xs font-bold text-emerald-900'>
              Change Due: ₦
              {(Number(amountReceived) - currentTotal).toLocaleString('en-NG', {
                minimumFractionDigits: 2,
              })}
            </span>
            <label className='flex items-center gap-1.5 text-xs font-semibold text-emerald-800 cursor-pointer'>
              <input
                type='checkbox'
                checked={creditChangeToVoucher}
                onChange={(e) => onToggleCreditChange(e.target.checked)}
                className='rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500'
              />
              <span>Credit change to store voucher</span>
            </label>
          </div>
          {creditChangeToVoucher && (
            <div className='pt-1'>
              <CustomerAutocomplete
                businessId={businessId}
                selectedCustomer={changeCustomer}
                onSelectCustomer={onSelectChangeCustomer}
                label='Customer to Receive Change'
                required
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SaleCreditFieldsSection({
  customerEmail,
  customerPhone,
  dueDate,
  guarantorName,
  guarantorPhone,
  onCustomerEmailChange,
  onCustomerPhoneChange,
  onDueDateChange,
  onGuarantorNameChange,
  onGuarantorPhoneChange,
}: {
  customerEmail: string;
  customerPhone: string;
  dueDate: string;
  guarantorName: string;
  guarantorPhone: string;
  onCustomerEmailChange: (value: string) => void;
  onCustomerPhoneChange: (value: string) => void;
  onDueDateChange: (value: string) => void;
  onGuarantorNameChange: (value: string) => void;
  onGuarantorPhoneChange: (value: string) => void;
}) {
  return (
    <div className='sm:col-span-2 space-y-3 p-3.5 bg-emerald-50/70 border border-emerald-200'>
      <div className='flex items-start gap-2.5'>
        <HandCoins className='h-4 w-4 text-emerald-700 shrink-0 mt-0.5' />
        <div>
          <p className='text-xs font-bold text-emerald-900'>
            ✓ Revenue Counted at Point of Sale
          </p>
          <p className='text-[11px] text-emerald-800 leading-relaxed mt-0.5'>
            This credit sale will be recorded as revenue for the issue date's
            month and tracked in your Debtors Book. Repayments will only update
            the debt balance — no duplicate sales.
          </p>
        </div>
      </div>
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1'>
        <Input
          label='Customer Email *'
          type='email'
          placeholder='customer@example.com'
          value={customerEmail}
          onChange={(e) => onCustomerEmailChange(e.target.value)}
          className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
          required
        />
        <Input
          label='Debtor Phone (for WhatsApp Reminders)'
          placeholder='e.g. 08012345678'
          value={customerPhone}
          onChange={(e) => onCustomerPhoneChange(e.target.value)}
          className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
        />
        <Input
          label='Payment Due Date'
          type='date'
          value={dueDate}
          onChange={(e) => onDueDateChange(e.target.value)}
          className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
          required
        />
        <Input
          label='Guarantor / Surety Name (Optional)'
          placeholder='e.g. Alhaji Ibrahim or Partner Name'
          value={guarantorName}
          onChange={(e) => onGuarantorNameChange(e.target.value)}
          className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
        />
        <Input
          label='Guarantor Phone (Optional)'
          placeholder='e.g. 08098765432'
          value={guarantorPhone}
          onChange={(e) => onGuarantorPhoneChange(e.target.value)}
          className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
        />
      </div>
    </div>
  );
}
