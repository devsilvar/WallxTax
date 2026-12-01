import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Archive,
  ArchiveRestore,
  Trash2,
  Lock,
  SlidersHorizontal,
  History,
} from 'lucide-react';
import toast from 'react-hot-toast';

import Button from '@/components/ui/Button.tsx';
import { extractLocalNigerianDigits } from '@/components/ui/PhoneInput.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import { TableSkeleton } from '@/components/ui/Skeleton.tsx';
import NoBusinessPrompt from '@/components/NoBusinessPrompt.tsx';

import { useBusinessStore } from '@/stores/business.store.ts';
import { useCustomerStore } from '@/stores/customer.store.ts';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate';
import { getErrorMessage } from '@/lib/axios.ts';
import api from '@/lib/axios.ts';
import {
  TopUpVoucherModal,
  AdjustBalanceModal,
  ChangePinModal,
  VoucherHistoryModal,
} from '@/components/customers/VoucherActionModals.tsx';
import CustomerProfileHeaderCard from '@/components/customers/CustomerProfileHeaderCard.tsx';
import CustomerKpiStrip from '@/components/customers/CustomerKpiStrip.tsx';
import CustomerOverviewTab from '@/components/customers/CustomerOverviewTab.tsx';
import CustomerSalesTab from '@/components/customers/CustomerSalesTab.tsx';
import CustomerInvoicesTab from '@/components/customers/CustomerInvoicesTab.tsx';
import CustomerCreditObligationsTab from '@/components/customers/CustomerCreditObligationsTab.tsx';
import CustomerStoreCardTab from '@/components/customers/CustomerStoreCardTab.tsx';
import EditCustomerModal from '@/components/customers/EditCustomerModal.tsx';
import DeleteCustomerModal from '@/components/customers/DeleteCustomerModal.tsx';
import type { UpdateCustomerPayload, SalesTransaction, Invoice, CustomerHistoryQuery } from '@/types/index.ts';

/* ─── Main Component ───────────────────────────────────────── */

export default function CustomerDetail() {
  const { customerId } = useParams<{ customerId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'overview';

  const activeBusiness = useBusinessStore((s) => s.activeBusiness);
  const myRole = activeBusiness?.myRole;
  const isManagerOrOwner = myRole === 'owner' || myRole === 'manager';
  const { blockIfNeeded } = useSubscriptionWriteGate();

  const {
    activeCustomer,
    activeCard,
    activeKpis,
    detailLoading,
    detailError,
    history,
    historyPagination,
    historyLoading,
    fetchCustomer,
    fetchHistory,
    updateCustomer,
    archiveCustomer,
    unarchiveCustomer,
    deleteCustomer,
    clearActiveCustomer,
  } = useCustomerStore();

  // History filter
  const [historyType, setHistoryType] = useState<CustomerHistoryQuery['type'] | 'all'>('all');
  const [historyPage, setHistoryPage] = useState<number>(1);

  // Tab-specific loaded data
  const [salesData, setSalesData] = useState<SalesTransaction[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [invoicesData, setInvoicesData] = useState<Invoice[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);

  // Modals state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Voucher action modals state
  const [isChangePinOpen, setIsChangePinOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);

  // Copy state
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Edit form state
  const [editForm, setEditForm] = useState<UpdateCustomerPayload>({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    taxId: '',
    notes: '',
    voucherBonusPct: null,
  });

  // Initial fetch
  useEffect(() => {
    if (!activeBusiness?.id || !customerId) return;
    fetchCustomer(activeBusiness.id, customerId).catch(() => {});
    return () => {
      clearActiveCustomer();
    };
  }, [activeBusiness?.id, customerId, fetchCustomer, clearActiveCustomer]);

  // Sync edit form on customer load
  useEffect(() => {
    if (!activeCustomer) return;
    setEditForm({
      name: activeCustomer.name,
      email: activeCustomer.email || '',
      phone: activeCustomer.phone || '',
      address: activeCustomer.address || '',
      city: activeCustomer.city || '',
      state: activeCustomer.state || '',
      taxId: activeCustomer.taxId || '',
      notes: activeCustomer.notes || '',
      voucherBonusPct: activeCustomer.voucherBonusPct ?? null,
    });
  }, [activeCustomer]);

  // Fetch history when tab is overview
  useEffect(() => {
    if (!activeBusiness?.id || !customerId || currentTab !== 'overview') return;
    fetchHistory(activeBusiness.id, customerId, {
      page: historyPage,
      limit: 20,
      type: historyType === 'all' ? undefined : historyType,
    }).catch(() => {});
  }, [activeBusiness?.id, customerId, currentTab, historyPage, historyType, fetchHistory]);

  // Fetch sales when sales tab is selected
  useEffect(() => {
    if (!activeBusiness?.id || !customerId || currentTab !== 'sales') return;
    setSalesLoading(true);
    api
      .get(`/businesses/${activeBusiness.id}/sales`, {
        params: { customerId, limit: 50 },
      })
      .then((res) => {
        setSalesData(res.data.data || []);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Failed to load sales'));
      })
      .finally(() => setSalesLoading(false));
  }, [activeBusiness?.id, customerId, currentTab]);

  // Fetch invoices when invoices tab is selected
  useEffect(() => {
    if (!activeBusiness?.id || !customerId || currentTab !== 'invoices') return;
    setInvoicesLoading(true);
    api
      .get(`/businesses/${activeBusiness.id}/invoices`, {
        params: { search: activeCustomer?.name, limit: 50 },
      })
      .then((res) => {
        const invs = (res.data.data || []) as Invoice[];
        setInvoicesData(invs.filter((i) => i.customerId === customerId || i.customerName === activeCustomer?.name));
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Failed to load invoices'));
      })
      .finally(() => setInvoicesLoading(false));
  }, [activeBusiness?.id, customerId, currentTab, activeCustomer?.name]);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success(`Copied ${field} to clipboard`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleTabChange = (tab: string) => {
    setSearchParams({ tab });
  };

  const handleToggleArchive = async () => {
    if (!activeBusiness?.id || !activeCustomer || !isManagerOrOwner) return;
    if (blockIfNeeded()) return;

    const willArchive = activeCustomer.isActive;
    const actionPromise = willArchive
      ? archiveCustomer(activeBusiness.id, activeCustomer.id)
      : unarchiveCustomer(activeBusiness.id, activeCustomer.id);

    try {
      await actionPromise;
      toast.success(willArchive ? 'Customer archived successfully' : 'Customer restored to active');
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to update customer status'));
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id || !activeCustomer || !isManagerOrOwner) return;
    if (blockIfNeeded()) return;

    const trimmedName = editForm.name?.trim();
    if (!trimmedName) {
      toast.error('Customer name is required');
      return;
    }

    const trimmedPhone = editForm.phone?.trim();
    if (trimmedPhone) {
      const localDigits = extractLocalNigerianDigits(trimmedPhone);
      if (localDigits.length < 10) {
        toast.error('Phone number must contain at least 10 digits');
        return;
      }
    }

    const trimmedEmail = editForm.email?.trim();
    if (trimmedEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        toast.error('Please enter a valid email address');
        return;
      }
    }

    let parsedBonus: number | null | undefined = undefined;
    if (
      editForm.voucherBonusPct !== null &&
      editForm.voucherBonusPct !== undefined &&
      editForm.voucherBonusPct !== ('' as unknown)
    ) {
      const numBonus = Number(editForm.voucherBonusPct);
      if (isNaN(numBonus) || numBonus < 0 || numBonus > 10) {
        toast.error('Voucher bonus must be between 0% and 10%');
        return;
      }
      parsedBonus = numBonus;
    } else {
      parsedBonus = null;
    }

    // Helper to compute dirty string field (omits if unchanged, null if explicitly cleared from prior non-empty value)
    const computeDirtyString = (currentVal: string | null | undefined, formVal: string | null | undefined) => {
      const curNorm = currentVal?.trim() || null;
      const formNorm = formVal?.trim() || null;
      if (formNorm === curNorm) return undefined;
      return formNorm === null ? null : formNorm;
    };

    const dirtyPayload: UpdateCustomerPayload = {
      name: trimmedName,
    };

    const dirtyEmail = computeDirtyString(activeCustomer.email, editForm.email);
    if (dirtyEmail !== undefined) dirtyPayload.email = dirtyEmail;

    const dirtyPhone = computeDirtyString(activeCustomer.phone, editForm.phone);
    if (dirtyPhone !== undefined) dirtyPayload.phone = dirtyPhone;

    const dirtyAddress = computeDirtyString(activeCustomer.address, editForm.address);
    if (dirtyAddress !== undefined) dirtyPayload.address = dirtyAddress;

    const dirtyCity = computeDirtyString(activeCustomer.city, editForm.city);
    if (dirtyCity !== undefined) dirtyPayload.city = dirtyCity;

    const dirtyState = computeDirtyString(activeCustomer.state, editForm.state);
    if (dirtyState !== undefined) dirtyPayload.state = dirtyState;

    const dirtyTaxId = computeDirtyString(activeCustomer.taxId, editForm.taxId);
    if (dirtyTaxId !== undefined) dirtyPayload.taxId = dirtyTaxId;

    const dirtyNotes = computeDirtyString(activeCustomer.notes, editForm.notes);
    if (dirtyNotes !== undefined) dirtyPayload.notes = dirtyNotes;

    const curBonus =
      activeCustomer.voucherBonusPct !== null && activeCustomer.voucherBonusPct !== undefined
        ? Number(activeCustomer.voucherBonusPct)
        : null;
    if (parsedBonus !== curBonus) {
      dirtyPayload.voucherBonusPct = parsedBonus;
    }

    setIsSaving(true);
    try {
      await updateCustomer(activeBusiness.id, activeCustomer.id, dirtyPayload);
      toast.success('Customer details updated');
      setIsEditModalOpen(false);
      await fetchCustomer(activeBusiness.id, activeCustomer.id);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to update customer'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeBusiness?.id || !activeCustomer || !isManagerOrOwner) return;
    if (blockIfNeeded()) return;

    setIsDeleting(true);
    try {
      await deleteCustomer(activeBusiness.id, activeCustomer.id);
      toast.success('Customer deleted');
      window.location.href = '/customers';
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to delete customer'));
      setIsDeleteModalOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!activeBusiness) {
    return <NoBusinessPrompt />;
  }

  if (detailLoading) {
    return (
      <div className="space-y-6 animate-fade-in p-4 sm:p-6 lg:p-8">
        <div className="flex items-center space-x-4">
          <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-lg" />
          <div className="h-10 w-48 bg-gray-200 animate-pulse rounded-lg" />
        </div>
        <div className="h-44 bg-gray-100 animate-pulse rounded-2xl" />
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (detailError || !activeCustomer) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <Link
          to="/customers"
          className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Customers
        </Link>
        <ErrorState
          message={detailError || 'Customer not found'}
          onRetry={() => activeBusiness?.id && customerId && fetchCustomer(activeBusiness.id, customerId)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50/50 to-white">
      <div className="space-y-6 pb-16 animate-fade-in p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        {/* ─── Breadcrumb & Top Bar ────────────────────────────── */}
        <div className="flex items-center justify-between">
          <Link
            to="/customers"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-white/60 transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Customers</span>
          </Link>

          {isManagerOrOwner && (
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {activeCard && (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (blockIfNeeded()) return;
                      setIsChangePinOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs"
                  >
                    <Lock className="h-3.5 w-3.5 text-blue-600" />
                    <span className="hidden sm:inline">Change PIN</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (blockIfNeeded()) return;
                      setIsAdjustOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-purple-600" />
                    <span className="hidden sm:inline">Adjust Balance</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    subscriptionExempt={true}
                    onClick={() => setIsHistoryOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs"
                  >
                    <History className="h-3.5 w-3.5 text-gray-500" />
                    <span className="hidden md:inline">Voucher History</span>
                  </Button>
                </>
              )}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Edit</span>
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleToggleArchive}
                className={`inline-flex items-center gap-1.5 text-xs ${
                  activeCustomer.isActive ? 'text-gray-600 hover:text-amber-700' : 'text-emerald-700 hover:text-emerald-800'
                }`}
              >
                {activeCustomer.isActive ? (
                  <>
                    <Archive className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Archive</span>
                  </>
                ) : (
                  <>
                    <ArchiveRestore className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Restore</span>
                  </>
                )}
              </Button>
              {activeKpis?.orderCount === 0 && activeKpis?.totalInvoices === 0 && activeKpis?.totalCredits === 0 && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="inline-flex items-center text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}
        </div>

        <CustomerProfileHeaderCard
          customer={activeCustomer}
          kpis={activeKpis}
          businessId={activeBusiness?.id}
          businessDefaultBonusPct={activeBusiness?.voucherBonusPct}
          isManagerOrOwner={isManagerOrOwner}
          copiedField={copiedField}
          onCopyField={copyToClipboard}
          onBonusSaved={() => {
            if (activeBusiness?.id && activeCustomer?.id) {
              fetchCustomer(activeBusiness.id, activeCustomer.id);
            }
          }}
        />

        <CustomerKpiStrip kpis={activeKpis} card={activeCard} />

        {/* ─── Tabs Navigation ─────────────────────────────────── */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 -mb-px">
          {[
            { id: 'overview', label: 'Timeline & History' },
            { id: 'sales', label: `Sales (${activeKpis?.orderCount ?? 0})` },
            { id: 'invoices', label: `Invoices (${activeKpis?.totalInvoices ?? 0})` },
            { id: 'credits', label: `Credit Obligations (${activeKpis?.totalCredits ?? 0})` },
            { id: 'vouchers', label: 'Store Card' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`py-3.5 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                currentTab === tab.id
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {currentTab === 'overview' && (
        <CustomerOverviewTab
          history={history}
          historyPagination={historyPagination}
          historyLoading={historyLoading}
          historyType={historyType}
          onSelectType={(type) => {
            setHistoryType(type);
            setHistoryPage(1);
          }}
          onPrevPage={() => setHistoryPage((p) => Math.max(1, p - 1))}
          onNextPage={() => setHistoryPage((p) => p + 1)}
        />
      )}

      {currentTab === 'sales' && (
        <CustomerSalesTab salesData={salesData} salesLoading={salesLoading} />
      )}

      {currentTab === 'invoices' && (
        <CustomerInvoicesTab
          invoicesData={invoicesData}
          invoicesLoading={invoicesLoading}
        />
      )}

      {currentTab === 'credits' && (
        <CustomerCreditObligationsTab kpis={activeKpis} />
      )}

      {currentTab === 'vouchers' && (
        <CustomerStoreCardTab
          businessId={activeBusiness.id}
          businessName={activeBusiness.businessName}
          businessDefaultBonusPct={activeBusiness.voucherBonusPct}
          myRole={myRole}
          isManagerOrOwner={isManagerOrOwner}
          customer={activeCustomer}
          card={activeCard}
          onTopUp={() => {
            if (blockIfNeeded()) return;
            setIsTopUpOpen(true);
          }}
          onAdjust={() => {
            if (blockIfNeeded()) return;
            setIsAdjustOpen(true);
          }}
          onHistory={() => setIsHistoryOpen(true)}
          onBonusSaved={() => {
            if (activeBusiness?.id && activeCustomer?.id) {
              fetchCustomer(activeBusiness.id, activeCustomer.id);
            }
          }}
        />
      )}

      {/* ─── Edit & Delete Customer Modals ────────────────────── */}
      <EditCustomerModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        editForm={editForm}
        setEditForm={setEditForm}
        isSaving={isSaving}
        onSubmit={handleSaveEdit}
        storeVoucherBonusPct={activeBusiness?.voucherBonusPct}
      />

      <DeleteCustomerModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        customerName={activeCustomer.name}
        isDeleting={isDeleting}
        onConfirm={handleDelete}
      />

      {/* ─── Voucher Action Modals ────────────────────────────── */}
      <TopUpVoucherModal
        isOpen={isTopUpOpen}
        businessId={activeBusiness.id}
        customer={activeCustomer}
        onClose={() => setIsTopUpOpen(false)}
        onSuccess={() => {
          fetchCustomer(activeBusiness.id, activeCustomer.id);
        }}
      />

      <AdjustBalanceModal
        isOpen={isAdjustOpen}
        businessId={activeBusiness.id}
        customer={activeCustomer}
        onClose={() => setIsAdjustOpen(false)}
        onSuccess={() => {
          fetchCustomer(activeBusiness.id, activeCustomer.id);
        }}
      />

      <ChangePinModal
        isOpen={isChangePinOpen}
        businessId={activeBusiness.id}
        customer={activeCustomer}
        onClose={() => setIsChangePinOpen(false)}
        onSuccess={() => {
          fetchCustomer(activeBusiness.id, activeCustomer.id);
        }}
      />

      <VoucherHistoryModal
        isOpen={isHistoryOpen}
        businessId={activeBusiness.id}
        customer={activeCustomer}
        onClose={() => setIsHistoryOpen(false)}
      />
      </div>
    </div>
  );
}
