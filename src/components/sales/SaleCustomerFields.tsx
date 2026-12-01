import { AlertCircle, UserPlus } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import PhoneInput from '@/components/ui/PhoneInput.tsx';
import CustomerAutocomplete from '@/components/customers/CustomerAutocomplete.tsx';
import { useCustomerStore } from '@/stores/customer.store.ts';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate.ts';
import type { Customer, SalesTransaction } from '@/types/index.ts';

export function SaleCustomerCrmPicker({
  businessId,
  selectedCustomerId,
  editSale,
  customerPhone,
  customerEmail,
  pendingVoucherNotice,
  onSelectCustomer,
  onOpenVoucherCreate,
}: {
  businessId: string;
  selectedCustomerId: string | null;
  editSale: SalesTransaction | null;
  customerPhone: string;
  customerEmail: string;
  pendingVoucherNotice: boolean;
  onSelectCustomer: (customer: Customer | null) => void;
  onOpenVoucherCreate: () => void;
}) {
  const customers = useCustomerStore((s) => s.customers);
  const { writesBlocked, blockIfNeeded } = useSubscriptionWriteGate();

  const resolvedSelectedCustomer = selectedCustomerId
    ? (customers.find((c) => c.id === selectedCustomerId) ??
      (editSale?.customerId === selectedCustomerId && editSale.customerName
        ? ({
            id: selectedCustomerId,
            name: editSale.customerName,
            phone: customerPhone || null,
            email: customerEmail || null,
          } as Customer)
        : null))
    : null;

  return (
    <div className='sm:col-span-2'>
      <CustomerAutocomplete
        businessId={businessId}
        selectedCustomer={resolvedSelectedCustomer}
        onSelectCustomer={onSelectCustomer}
        label='Customer (CRM & Virtual Card)'
        placeholder='Search by customer name or phone… or tap to pick'
      />
      {!selectedCustomerId && (
        <div className='mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-emerald-50/70 border border-emerald-200/90 rounded-md'>
          <div className='flex items-center gap-2'>
            <UserPlus className='w-4 h-4 text-emerald-600 flex-shrink-0' />
            <div>
              <p className='text-xs font-semibold text-emerald-950'>
                Need to register this customer or issue a voucher?
              </p>
              <p className='text-[11px] text-emerald-700'>
                Works with any payment type — even Bank Transfer
              </p>
            </div>
          </div>
          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={writesBlocked}
            onClick={() => {
              if (blockIfNeeded()) return;
              onOpenVoucherCreate();
            }}
            className='text-xs bg-white text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 border-emerald-300 font-medium whitespace-nowrap'
          >
            <UserPlus className='w-3.5 h-3.5 mr-1' />
            ＋ New Customer & Voucher
          </Button>
        </div>
      )}
      {selectedCustomerId && pendingVoucherNotice && (
        <div className='mt-2 p-2.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-md flex items-center gap-2'>
          <AlertCircle className='w-4 h-4 text-amber-600 flex-shrink-0' />
          <span>
            <strong className='font-semibold'>Funding pending:</strong> Awaiting
            manager authorization & customer verification. Your sale will record
            with this customer using your selected payment method.
          </span>
        </div>
      )}
    </div>
  );
}

export function SaleCustomerContactCapture({
  customerPhone,
  customerEmail,
  onCustomerPhoneChange,
  onCustomerEmailChange,
}: {
  customerPhone: string;
  customerEmail: string;
  onCustomerPhoneChange: (phone: string) => void;
  onCustomerEmailChange: (email: string) => void;
}) {
  return (
    <div className='sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-gray-50 border border-gray-200'>
      <div>
        <label className='block text-xs font-semibold text-gray-700 mb-1'>
          Customer Phone (Auto-Capture)
        </label>
        <PhoneInput
          value={customerPhone}
          onChange={onCustomerPhoneChange}
          placeholder='0803 123 4567'
        />
      </div>
      <Input
        label='Customer Email (Optional)'
        type='email'
        placeholder='customer@example.com'
        value={customerEmail}
        onChange={(e) => onCustomerEmailChange(e.target.value)}
        className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
      />
    </div>
  );
}
