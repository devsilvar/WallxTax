/**
 * AddSaleModal — create or edit a sale in a modal (bottom sheet on phones).
 *
 * Form logic moved verbatim from the former inline form in `pages/Sales.tsx`
 * (create POST / edit PUT + conditional classification verify). The modal owns
 * its own state, so typing never re-renders the parent list.
 *
 * Footer contract: the submit button lives in the Modal footer (outside the
 * <form> element) and targets the form via `form="add-sale-form"`.
 */
import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { TrendingUp, Package, Banknote } from 'lucide-react';
import Modal from '@/components/ui/Modal.tsx';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import { useDashboardEvents } from '@/stores/dashboard.store.ts';
import { useCreditStore } from '@/stores/credit.store.ts';
import { paymentTypeLabel } from '@/lib/paymentTypes.ts';
import api, { getErrorMessage } from '@/lib/axios.ts';
import toast from 'react-hot-toast';
import type { SalesTransaction, SaleLineItem, Customer, CustomerCredit, CreateCreditPayload, VoucherLedgerRequest } from '@/types/index.ts';
import SaleItemsEditor from './SaleItemsEditor.tsx';
import VoucherAuthModal from '@/components/customers/VoucherAuthModal.tsx';
import CustomerVoucherCreateModal from '@/components/customers/CustomerVoucherCreateModal.tsx';
import { SaleDvaPendingPicker } from '@/components/sales/SaleDvaPendingPicker.tsx';
import { SaleVoucherSection } from '@/components/sales/SaleVoucherSection.tsx';
import { SaleCashChangeSection, SaleCreditFieldsSection } from '@/components/sales/SalePaymentExtras.tsx';
import { SaleCustomerCrmPicker, SaleCustomerContactCapture } from '@/components/sales/SaleCustomerFields.tsx';
import { useSSE } from '@/hooks/useSSE';
import { formatMoney } from '@/lib/currency';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';

const SOURCES = [
  'bank_transfer',
  'paycode',
  'pos',
  'online_store',
  'cash',
  'invoice',
  'store_voucher',
] as const;
const CREDIT_SOURCE = 'credit' as const;

// 'manual' is retired from the UI (migration 20260904120000_retire_manual_source
// mapped old rows to 'cash') but the backend still accepts it — sourceOptions
// below keeps any retired value selectable when editing a legacy row.

type TransactionClassification = {
  id: string;
  name: string;
  category: string;
  description: string | null;
};

type AddSaleModalProps = {
  isOpen: boolean;
  businessId: string;
  /** When set, the modal is in EDIT mode and pre-fills from this sale */
  editSale: SalesTransaction | null;
  onClose: () => void;
  /** Called after a successful create/update so the parent refetches.
   *  outcome lets the parent decide page-reset (create) vs stay-on-page (edit). */
  onSaved: (outcome: 'created' | 'updated') => void;
};

export default function AddSaleModal({
  isOpen,
  businessId,
  editSale,
  onClose,
  onSaved,
}: AddSaleModalProps) {
  useDisplayCurrency();
  const invalidateDashboard = useDashboardEvents((s) => s.invalidateDashboard);

  // Mode: 'items' (Products / Goods) or 'single' (Service / Flat Amount)
  const [mode, setMode] = useState<'single' | 'items'>('items');
  const [items, setItems] = useState<SaleLineItem[]>([
    { name: '', quantity: 1, unitPrice: 0 },
  ]);

  // Form state (moved from Sales.tsx)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState<string>('cash');
  const [description, setDescription] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [guarantorName, setGuarantorName] = useState('');
  const [guarantorPhone, setGuarantorPhone] = useState('');
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [classification, setClassification] = useState('');
  const [originalClassification, setOriginalClassification] = useState('');
  const [saving, setSaving] = useState(false);

  // Virtual store voucher state
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [voucherCustomer, setVoucherCustomer] = useState<Customer | null>(null);
  const [voucherPin, setVoucherPin] = useState<string | null>(null);
  const [voucherLast4, setVoucherLast4] = useState<string | null>(null);
  const [voucherBalance, setVoucherBalance] = useState<number | null>(null);

  // Cash change-to-voucher state
  const [amountReceived, setAmountReceived] = useState('');
  const [creditChangeToVoucher, setCreditChangeToVoucher] = useState(false);
  const [changeCustomer, setChangeCustomer] = useState<Customer | null>(null);

  // Sales-inline Customer & Voucher creation modal state
  const [showVoucherCreate, setShowVoucherCreate] = useState(false);
  const [pendingVoucherNotice, setPendingVoucherNotice] = useState(false);

  // DVA pending transfer picker state
  const [dvaPending, setDvaPending] = useState<SalesTransaction[]>([]);
  const [loadingDva, setLoadingDva] = useState(false);
  const [linkedDvaSaleId, setLinkedDvaSaleId] = useState<string | null>(null);

  const [classifications, setClassifications] = useState<
    TransactionClassification[]
  >([]);
  const [loadingClassifications, setLoadingClassifications] = useState(false);

  const isEdit = editSale !== null;
  const isCredit = source === 'credit';
  const isVoucher = source === 'store_voucher';

  // Handler when customer & voucher are created inline from sales modal
  const handleCustomerVoucherCreated = (
    newCustomer: Customer,
    voucherRequest: VoucherLedgerRequest | null
  ) => {
    setSelectedCustomerId(newCustomer.id);
    setCustomerName(newCustomer.name);
    if (newCustomer.phone) setCustomerPhone(newCustomer.phone);
    if (newCustomer.email) setCustomerEmail(newCustomer.email);
    if (voucherRequest) {
      setPendingVoucherNotice(true);
      toast.success(
        'Voucher created — Funding pending — awaiting manager authorization & customer verification'
      );
    } else {
      toast.success(
        newCustomer.email
          ? 'Voucher created — PIN sent to email'
          : 'Customer & virtual voucher card created successfully'
      );
    }
  };

  // Editing a legacy 'manual' (or any retired) row: keep that value selectable
  // so a save doesn't silently rewrite history — the backend still accepts it.
  // When creating a new sale, append 'credit' as a selectable payment type.
  const sourceOptions: string[] =
    isEdit &&
    editSale &&
    !(SOURCES as readonly string[]).includes(editSale.source)
      ? [...SOURCES, editSale.source]
      : [...SOURCES, ...(isEdit ? [] : [CREDIT_SOURCE])];

  // Reset-on-open + edit pre-fill (same pattern as SalesImportModal)
  useEffect(() => {
    if (!isOpen) return;
    setVoucherCustomer(null);
    setVoucherPin(null);
    setVoucherLast4(null);
    setVoucherBalance(null);
    setAmountReceived('');
    setCreditChangeToVoucher(false);
    setChangeCustomer(null);
    setPendingVoucherNotice(false);

    if (editSale) {
      setAmount(String(Number(editSale.amount)));
      setSource(editSale.source);
      setDescription(editSale.description || '');
      setCustomerName(editSale.customerName || '');
      setSelectedCustomerId(editSale.customerId ?? null);
      const meta = editSale.metadata as Record<string, unknown> | null | undefined;
      setCustomerPhone(typeof meta?.customerPhone === 'string' ? meta.customerPhone : '');
      setCustomerEmail(typeof meta?.customerEmail === 'string' ? meta.customerEmail : '');
      setDueDate('');
      setGuarantorName('');
      setGuarantorPhone('');
      setTransactionDate(
        new Date(editSale.transactionDate).toISOString().slice(0, 10),
      );
      const currentClass = editSale.finalClassification || '';
      setClassification(currentClass);
      setOriginalClassification(currentClass);

      if (editSale.items && editSale.items.length > 0) {
        setMode('items');
        setItems(
          editSale.items.map((it) => ({
            name: it.name,
            quantity: Number(it.quantity),
            unitPrice: Number(it.unitPrice),
            lineTotal: Number(it.lineTotal ?? it.quantity * it.unitPrice),
            sortOrder: it.sortOrder,
          })),
        );
      } else {
        setMode('single');
        setItems([{ name: '', quantity: 1, unitPrice: 0 }]);
      }
    } else {
      setMode('items');
      setItems([{ name: '', quantity: 1, unitPrice: 0 }]);
      setAmount('');
      setSource('cash');
      setDescription('');
      setSelectedCustomerId(null);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      const d = new Date();
      d.setDate(d.getDate() + 14);
      setDueDate(d.toISOString().slice(0, 10));
      setGuarantorName('');
      setGuarantorPhone('');
      setTransactionDate(new Date().toISOString().slice(0, 10));
      setClassification('');
      setOriginalClassification('');
    }
  }, [isOpen, editSale]);

  // Classifications load when the modal opens (was: on page mount)
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingClassifications(true);
    api
      .get('/transaction-classifications')
      .then((r) => {
        if (!cancelled && r.data.data && Array.isArray(r.data.data)) {
          setClassifications(r.data.data);
        }
      })
      .catch(() => {
        if (!cancelled) toast.error('Failed to load classifications');
      })
      .finally(() => {
        if (!cancelled) setLoadingClassifications(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // DVA pending transfers fetch
  const fetchDvaPending = useCallback(async () => {
    if (!isOpen || editSale || source !== 'bank_transfer' || !businessId) return;
    setLoadingDva(true);
    try {
      const res = await api.get(`/businesses/${businessId}/sales/unverified`, {
        params: { dvaOnly: true, limit: 20 },
      });
      setDvaPending(res.data.data as SalesTransaction[]);
    } catch (err) {
      // Silent fail - picker just stays empty
    } finally {
      setLoadingDva(false);
    }
  }, [isOpen, editSale, source, businessId]);

  useEffect(() => {
    fetchDvaPending();
  }, [fetchDvaPending]);

  useSSE(
    'dva_transfer_received',
    (e: any) => {
      if (e.businessId !== businessId) return;
      fetchDvaPending();
    },
    [businessId, fetchDvaPending]
  );

  // Clear DVA state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setLinkedDvaSaleId(null);
      setDvaPending([]);
    }
  }, [isOpen]);

  const currentTotal =
    mode === 'items'
      ? items.reduce(
          (sum, it) =>
            sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
          0
        )
      : Number(amount) || 0;

  // Senior UX: never let a cashier click "Use voucher" when the math can't work.
  // Server will reject anyway, but disabling here saves a round-trip, an error
  // toast, and the embarrassment of telling the customer "sorry" after they waited.
  const insufficientVoucherFunds =
    isVoucher &&
    voucherCustomer !== null &&
    voucherBalance !== null &&
    currentTotal > 0 &&
    voucherBalance < currentTotal;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);

    // DVA claim path: verify pending transfer instead of creating new sale
    if (source === 'bank_transfer' && linkedDvaSaleId) {
      const body: Record<string, unknown> = {
        classification: classification || 'Product Sale',
        description: description || undefined,
      };
      if (selectedCustomerId) {
        body.customerId = selectedCustomerId;
      } else if (customerName.trim()) {
        body.customerName = customerName.trim();
      }
      if (mode === 'items') {
        const validItems = items.filter((i) => i.name.trim());
        if (validItems.length) {
          body.items = validItems.map((i) => ({
            name: i.name.trim(),
            quantity: Number(i.quantity || 1),
            unitPrice: Number(i.unitPrice || 0),
          }));
        }
      }
      // Single-mode sends no amount/items — server keeps DVA amount
      try {
        await api.post(`/businesses/${businessId}/sales/${linkedDvaSaleId}/verify`, body);
        toast.success(
          selectedCustomerId
            ? 'Bank transfer matched, customer linked & sale confirmed'
            : 'Bank transfer matched and sale confirmed'
        );
        invalidateDashboard('sale_created');
        onSaved('created');
        onClose();
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, 'Failed to verify transfer'));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (isCredit) {
      if (!customerName.trim()) {
        toast.error('Customer name is required for credit sales');
        setSaving(false);
        return;
      }
      const email = customerEmail.trim();
      if (!email) {
        toast.error('Customer email is required for credit sales');
        setSaving(false);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast.error('Enter a valid customer email address');
        setSaving(false);
        return;
      }
      if (!dueDate) {
        toast.error('Payment due date is required for credit sales');
        setSaving(false);
        return;
      }

      const creditPayload: CreateCreditPayload = {
        customerName: customerName.trim(),
        customerEmail: email,
        customerPhone: customerPhone.trim() || undefined,
        issueDate: transactionDate,
        dueDate,
        guarantorName: guarantorName.trim() || undefined,
        guarantorPhone: guarantorPhone.trim() || undefined,
      };

      if (mode === 'items') {
        const validItems = items.filter((i) => i.name.trim().length > 0);
        if (validItems.length === 0) {
          toast.error('Please enter at least one item with a name');
          setSaving(false);
          return;
        }
        creditPayload.items = validItems.map((i) => ({
          name: i.name.trim(),
          quantity: Number(i.quantity || 1),
          unitPrice: Number(i.unitPrice || 0),
        }));
        creditPayload.description = description || undefined;
      } else {
        const numAmount = Number(amount);
        if (isNaN(numAmount) || numAmount <= 0) {
          toast.error('Amount must be greater than 0');
          setSaving(false);
          return;
        }
        creditPayload.totalAmount = numAmount;
        creditPayload.description = description || 'Credit obligation';
      }

      try {
        const res = (await useCreditStore.getState().createCredit(businessId, creditPayload)) as CustomerCredit & {
          meta?: { revenueDeferred?: boolean };
        };
        if (res?.meta?.revenueDeferred) {
          toast.success('Debtor registered — revenue deferred (locked month)');
        } else {
          toast.success('Credit sale recorded — revenue counted, debt tracked in Debtors Book');
        }
        invalidateDashboard('sale_created');
        onSaved('created');
        onClose();
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, 'Failed to record credit sale'));
      } finally {
        setSaving(false);
      }
      return;
    }

    const basePath = `/businesses/${businessId}/sales`;

    const body: Record<string, unknown> = {
      source,
      description: description || undefined,
      customerName: customerName || undefined,
      transactionDate,
    };

    if (mode === 'items') {
      const validItems = items.filter((i) => i.name.trim().length > 0);
      if (validItems.length === 0) {
        toast.error('Please enter at least one item with a name');
        setSaving(false);
        return;
      }
      body.items = validItems.map((i) => ({
        name: i.name.trim(),
        quantity: Number(i.quantity || 1),
        unitPrice: Number(i.unitPrice || 0),
      }));
    } else {
      const numAmount = Number(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        toast.error('Amount must be greater than 0');
        setSaving(false);
        return;
      }
      body.amount = numAmount;
      if (editSale?.items && editSale.items.length > 0) {
        body.items = []; // Clears items on the server
      }
    }

    if (source === 'store_voucher') {
      if (insufficientVoucherFunds) {
        toast.error(
          `Voucher balance ${formatMoney(voucherBalance ?? 0)} is less than sale total ₦${currentTotal.toLocaleString('en-NG', { minimumFractionDigits: 2 })} — not enough funds`
        );
        setSaving(false);
        return;
      }
      if (!voucherCustomer || !voucherPin || !voucherLast4) {
        toast.error('Please authenticate customer store voucher before recording sale');
        setIsVoucherModalOpen(true);
        setSaving(false);
        return;
      }
      body.metadata = {
        voucherCustomerId: voucherCustomer.id,
        voucherPin: voucherPin,
        voucherLast4: voucherLast4,
      };
      body.customerId = voucherCustomer.id;
    } else if (source === 'cash' && creditChangeToVoucher && !isEdit) {
      const receivedNum = Number(amountReceived);
      const changeDue = receivedNum - currentTotal;
      if (changeDue <= 0) {
        toast.error('Amount received must be greater than sale total to credit change');
        setSaving(false);
        return;
      }
      if (!changeCustomer) {
        toast.error('Please select or quick-add the customer to receive change');
        setSaving(false);
        return;
      }
      body.metadata = {
        changeCreditCustomerId: changeCustomer.id,
        changeCreditAmount: changeDue,
      };
      body.customerId = changeCustomer.id;
    } else {
      if (selectedCustomerId) {
        body.customerId = selectedCustomerId;
        body.metadata = {
          ...(body.metadata || {}),
          customerId: selectedCustomerId,
          ...(customerPhone.trim() ? { customerPhone: customerPhone.trim() } : {}),
          ...(customerEmail.trim() ? { customerEmail: customerEmail.trim() } : {}),
        };
      } else if (customerName.trim() && (customerPhone.trim() || customerEmail.trim())) {
        body.metadata = {
          ...(body.metadata || {}),
          ...(customerPhone.trim() ? { customerPhone: customerPhone.trim() } : {}),
          ...(customerEmail.trim() ? { customerEmail: customerEmail.trim() } : {}),
        };
      }
    }

    try {
      if (editSale) {
        if (selectedCustomerId) {
          body.customerId = selectedCustomerId;
        }
        await api.put(`${basePath}/${editSale.id}`, body);

        // Only verify if classification changed
        if (classification && classification !== originalClassification) {
          await api.post(`${basePath}/${editSale.id}/verify`, {
            classification,
          });
        }

        toast.success('Sale updated');
        invalidateDashboard('sale_updated');
        onSaved('updated');
      } else {
        const res = await api.post(basePath, body);
        if (res.data?.meta?.customerAutoCreated) {
          toast.success(`Customer '${customerName.trim() || 'New Customer'}' created and linked`);
        } else if (res.data?.meta?.customerId) {
          toast.success(`Linked to existing '${customerName.trim() || 'Customer'}'`);
        } else {
          toast.success('Sale created');
        }
        invalidateDashboard('sale_created');
        onSaved('created');
      }
      setSelectedCustomerId(null);
      onClose();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      dismissible={!saving}
      mobileSheet={true}
      title={isEdit ? 'Edit Sale' : 'New Sale'}
      subtitle={
        isCredit
          ? 'Record goods or services given on credit'
          : 'Money received from selling'
      }
      icon={<TrendingUp className='h-5 w-5 text-primary-600' />}
      size={mode === 'items' ? 'lg' : 'md'}
      footer={
        <>
          <Button
            variant='secondary'
            onClick={onClose}
            disabled={saving}
            className='rounded-none border-gray-300'
          >
            Cancel
          </Button>
          <Button
            type='submit'
            form='add-sale-form'
            isLoading={saving}
            disabled={insufficientVoucherFunds}
            title={
              insufficientVoucherFunds
                ? `Voucher balance ${formatMoney(voucherBalance ?? 0)} is less than sale total ₦${currentTotal.toLocaleString('en-NG', { minimumFractionDigits: 2 })} — top up or reduce items`
                : undefined
            }
            className='rounded-none disabled:opacity-50 disabled:cursor-not-allowed'
          >
            {isEdit ? 'Update' : isCredit ? 'Record Credit Sale' : insufficientVoucherFunds ? 'Insufficient voucher balance' : 'Create'}
          </Button>
        </>
      }
    >
      <form
        id='add-sale-form'
        onSubmit={handleSubmit}
        className='grid grid-cols-1 gap-4 sm:grid-cols-2'
      >
        {/* Transaction Type Mode Toggle */}
        <div className='sm:col-span-2 space-y-1.5'>
          <label className='block text-xs font-semibold uppercase tracking-wider text-slate-500'>
            Transaction Type
          </label>
          <div className='grid grid-cols-2 p-1 bg-gray-100 rounded-none border border-gray-200 gap-1'>
            <button
              type='button'
              onClick={() => setMode('items')}
              className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-none transition-all ${
                mode === 'items'
                  ? 'bg-white text-primary-700 shadow-sm border border-gray-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className='w-4 h-4' />
              <span>Products / Goods</span>
            </button>
            <button
              type='button'
              onClick={() => setMode('single')}
              className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-none transition-all ${
                mode === 'single'
                  ? 'bg-white text-primary-700 shadow-sm border border-gray-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Banknote className='w-4 h-4' />
              <span>Professional Service</span>
            </button>
          </div>
          <p className='text-[11px] text-slate-500 px-0.5'>
            {mode === 'items'
              ? 'For physical goods sold by quantity and unit price (1 product or many).'
              : 'For services, repairs, consulting, or lump-sum daily totals without item quantities.'}
          </p>
        </div>

        {mode === 'single' ? (
          <Input
            label='Amount (₦)'
            type='number'
            inputMode='decimal'
            step='0.01'
            min='0.01'
            placeholder='0.00'
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={source === 'bank_transfer' && !!linkedDvaSaleId}
            className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
            required
          />
        ) : (
          <div className='sm:col-span-2'>
            <SaleItemsEditor
              items={items}
              onChange={setItems}
              disabled={saving}
            />
          </div>
        )}
        <div className='space-y-1'>
          <label
            htmlFor='sale-source'
            className='block text-xs font-semibold text-gray-700'
          >
            Payment Type
          </label>
          <select
            id='sale-source'
            value={source}
            onChange={(e) => {
              const newSource = e.target.value;
              setSource(newSource);
              if (newSource === 'store_voucher' && !voucherCustomer) {
                setIsVoucherModalOpen(true);
              }
            }}
            className='block w-full rounded-none border border-gray-300 px-3 py-2 text-xs focus:border-gray-900 focus:ring-0 outline-none transition-all'
          >
            {sourceOptions.map((s) => (
              <option key={s} value={s}>
                {paymentTypeLabel(s)}
              </option>
            ))}
          </select>
        </div>

        {/* DVA Pending Transfer Picker - only for new bank_transfer sales */}
        {source === 'bank_transfer' && !editSale && (
          <SaleDvaPendingPicker
            dvaPending={dvaPending}
            loadingDva={loadingDva}
            linkedDvaSaleId={linkedDvaSaleId}
            mode={mode}
            currentTotal={currentTotal}
            onSelectNone={() => {
              setLinkedDvaSaleId(null);
              setCustomerName('');
              if (mode === 'single') setAmount('');
            }}
            onSelectDvaSale={(sale) => {
              const hint =
                (sale.customerHint as string | undefined) ||
                sale.customerName ||
                'Bank Transfer';
              const amt = Number(sale.amount);
              setLinkedDvaSaleId(sale.id);
              setCustomerName(hint);
              if (mode === 'single') {
                setAmount(String(amt));
              }
            }}
          />
        )}

        {isVoucher && (
          <SaleVoucherSection
            voucherCustomer={voucherCustomer}
            voucherLast4={voucherLast4}
            voucherBalance={voucherBalance}
            currentTotal={currentTotal}
            onOpenVoucherModal={() => setIsVoucherModalOpen(true)}
            onClearVoucher={() => {
              setVoucherCustomer(null);
              setVoucherPin(null);
              setVoucherLast4(null);
              setVoucherBalance(null);
            }}
          />
        )}

        {source === 'cash' && !isEdit && (
          <SaleCashChangeSection
            businessId={businessId}
            amountReceived={amountReceived}
            currentTotal={currentTotal}
            creditChangeToVoucher={creditChangeToVoucher}
            changeCustomer={changeCustomer}
            onAmountReceivedChange={setAmountReceived}
            onToggleCreditChange={setCreditChangeToVoucher}
            onSelectChangeCustomer={(c) => {
              setChangeCustomer(c);
              if (c && !customerName) setCustomerName(c.name);
            }}
          />
        )}

        {isCredit && (
          <SaleCreditFieldsSection
            customerEmail={customerEmail}
            customerPhone={customerPhone}
            dueDate={dueDate}
            guarantorName={guarantorName}
            guarantorPhone={guarantorPhone}
            onCustomerEmailChange={setCustomerEmail}
            onCustomerPhoneChange={setCustomerPhone}
            onDueDateChange={setDueDate}
            onGuarantorNameChange={setGuarantorName}
            onGuarantorPhoneChange={setGuarantorPhone}
          />
        )}

        {!isCredit && !isVoucher && (
          <SaleCustomerCrmPicker
            businessId={businessId}
            selectedCustomerId={selectedCustomerId}
            editSale={editSale}
            customerPhone={customerPhone}
            customerEmail={customerEmail}
            pendingVoucherNotice={pendingVoucherNotice}
            onSelectCustomer={(c) => {
              setSelectedCustomerId(c?.id ?? null);
              if (c) {
                setCustomerName(c.name);
                if (c.phone) setCustomerPhone(c.phone);
                if (c.email) setCustomerEmail(c.email);
              } else {
                setCustomerName('');
                setCustomerPhone('');
                setCustomerEmail('');
              }
            }}
            onOpenVoucherCreate={() => setShowVoucherCreate(true)}
          />
        )}

        <Input
          label={
            mode === 'items' ? 'Order Note (Optional)' : 'Service Description'
          }
          placeholder={
            mode === 'items'
              ? 'e.g. Delivered to shop, Balance due on Friday'
              : 'e.g. Haircut & styling, Generator repair, POS daily sales'
          }
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
        />
        <Input
          label={isCredit ? 'Customer Name (Debtor)' : 'Customer Name'}
          placeholder='e.g. Alhaji Musa'
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
          required={isCredit}
        />

        {!isCredit && !isVoucher && !selectedCustomerId && (
          <SaleCustomerContactCapture
            customerPhone={customerPhone}
            customerEmail={customerEmail}
            onCustomerPhoneChange={setCustomerPhone}
            onCustomerEmailChange={setCustomerEmail}
          />
        )}
        <Input
          label='Transaction Date'
          type='date'
          value={transactionDate}
          onChange={(e) => setTransactionDate(e.target.value)}
          className='rounded-none border-gray-300 focus:border-gray-900 focus:ring-0 text-xs'
          required
        />
        {!isCredit && (
          <div className='space-y-1'>
            <label
              htmlFor='sale-classification'
              className='block text-xs font-semibold text-gray-700'
            >
              Classification (Optional)
            </label>
            <select
              id='sale-classification'
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              className='block w-full rounded-none border border-gray-300 px-3 py-2 text-xs focus:border-gray-900 focus:ring-0 outline-none transition-all'
              disabled={loadingClassifications}
            >
              <option value=''>Not classified</option>
              {classifications.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </form>
    </Modal>

    <VoucherAuthModal
      isOpen={isVoucherModalOpen}
      businessId={businessId}
      requiredAmount={currentTotal}
      onClose={() => setIsVoucherModalOpen(false)}
      onAuthorized={({ customerId, customerName: cName, voucherPin: pin, voucherLast4: last4, availableBalance }) => {
        setVoucherCustomer({ id: customerId, businessId, name: cName, isActive: true, createdAt: new Date().toISOString() });
        setCustomerName(cName);
        setVoucherPin(pin);
        setVoucherLast4(last4);
        setVoucherBalance(availableBalance);
      }}
    />

    <CustomerVoucherCreateModal
      isOpen={showVoucherCreate}
      businessId={businessId}
      initialName={customerName}
      initialPhone={customerPhone}
      initialEmail={customerEmail}
      onClose={() => setShowVoucherCreate(false)}
      onCreated={handleCustomerVoucherCreated}
    />
  </>
  );
}
