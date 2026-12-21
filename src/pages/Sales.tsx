import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Upload,
  Download,
} from 'lucide-react';
import SalesImportModal from '@/pages/SalesImportModal.tsx';
import AddSaleModal from '@/components/AddSaleModal.tsx';
import ReportExportModal from '@/components/ReportExportModal.tsx';
import SalesReceivablesBanner from '@/components/sales/SalesReceivablesBanner.tsx';
import SalesTabs from '@/components/sales/SalesTabs.tsx';
import SalesMonthlySummaryCard from '@/components/sales/SalesMonthlySummaryCard.tsx';
import SalesFiltersBar from '@/components/sales/SalesFiltersBar.tsx';
import SalesMonthlyTable from '@/components/sales/SalesMonthlyTable.tsx';
import SalesDailyPanel from '@/components/sales/SalesDailyPanel.tsx';
import {
  type SalesSummary,
  type DailySalesSummary,
} from '@/components/sales/salesShared.tsx';
import TransactionDetailPanel, { type TransactionDetailData } from '@/components/TransactionDetailPanel.tsx';

const LazyUnverified = lazy(() => import('./UnverifiedTransactions.tsx'));

import Button from '@/components/ui/Button.tsx';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate';
import { useSSE } from '@/hooks/useSSE';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCreditStore } from '@/stores/credit.store.ts';
import api, { getErrorMessage } from '@/lib/axios.ts';
import toast from 'react-hot-toast';
import type { SalesTransaction, Pagination } from '@/types/index.ts';
import NoBusinessPrompt from '@/components/NoBusinessPrompt.tsx';

// ─── Component ──────────────────────────────────────────────

export default function Sales() {
  const { writesBlocked, blockIfNeeded } = useSubscriptionWriteGate();
  const biz = useBusinessStore((s) => s.activeBusiness);
  const creditSummary = useCreditStore((s) => s.summary);
  const fetchCreditSummary = useCreditStore((s) => s.fetchSummary);
  const fetchSalesSeqRef = useRef(0);
  const fetchSummarySeqRef = useRef(0);
  const fetchDailySeqRef = useRef(0);
  const [sales, setSales] = useState<SalesTransaction[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [filterSearch, setFilterSearch] = useState('');
  const [filterMinAmount, setFilterMinAmount] = useState('');
  const [filterMaxAmount, setFilterMaxAmount] = useState('');
  const [filterSource, setFilterSource] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [editSale, setEditSale] = useState<SalesTransaction | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionDetailData | null>(null);

  // Summary state

  const now = new Date();
  const [summaryMonth, setSummaryMonth] = useState(now.getMonth() + 1);
  const [summaryYear, setSummaryYear] = useState(now.getFullYear());
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // ─── Daily view state (default tab) ─────────────────────────
  const todayStr = now.toISOString().slice(0, 10);
  const [dailyDate, setDailyDate] = useState(todayStr);
  const [daily, setDaily] = useState<DailySalesSummary | null>(null);
  const [dailyLoading, setDailyLoading] = useState(false);

  const basePath = biz ? `/businesses/${biz.id}/sales` : '';

  const hasActiveFilters = !!(
    filterSearch ||
    filterMinAmount ||
    filterMaxAmount ||
    filterSource ||
    filterStatus ||
    filterStartDate ||
    filterEndDate
  );

  const clearFilters = () => {
    setFilterSearch('');
    setFilterMinAmount('');
    setFilterMaxAmount('');
    setFilterSource('');
    setFilterStatus('');
    setFilterStartDate('');
    setFilterEndDate('');
    setPage(1);
  };

  const fetchSales = () => {
    if (!biz) return;
    const seq = ++fetchSalesSeqRef.current;
    setIsLoading(true);
    setError(null);
    const params: Record<string, string | number> = { page, limit: 15 };
    if (filterSearch.trim()) params.search = filterSearch.trim();
    if (filterMinAmount) params.minAmount = filterMinAmount;
    if (filterMaxAmount) params.maxAmount = filterMaxAmount;
    if (filterSource) params.source = filterSource;
    if (filterStatus) params.status = filterStatus;
    if (filterStartDate) params.startDate = filterStartDate;
    if (filterEndDate) params.endDate = filterEndDate;
    api
      .get(basePath, { params })
      .then((r) => {
        if (seq !== fetchSalesSeqRef.current) return; // a newer fetchSales call superseded this one
        setSales(r.data.data);
        setPagination(r.data.pagination);
      })
      .catch((e) => {
        if (seq !== fetchSalesSeqRef.current) return;
        setError(getErrorMessage(e, 'Failed to load sales.'));
      })
      .finally(() => {
        if (seq === fetchSalesSeqRef.current) setIsLoading(false);
      });
  };

  const fetchSummary = () => {
    if (!biz) return;
    const seq = ++fetchSummarySeqRef.current;
    setSummaryLoading(true);
    api
      .get(`${basePath}/summary`, {
        params: { month: summaryMonth, year: summaryYear },
      })
      .then((r) => {
        if (seq !== fetchSummarySeqRef.current) return;
        setSummary(r.data.data);
      })
      .catch(() => {
        if (seq !== fetchSummarySeqRef.current) return;
        setSummary(null);
      })
      .finally(() => {
        if (seq === fetchSummarySeqRef.current) setSummaryLoading(false);
      });
  };

  useEffect(() => {
    fetchSales();
  }, [
    biz,
    page,
    filterSearch,
    filterMinAmount,
    filterMaxAmount,
    filterSource,
    filterStatus,
    filterStartDate,
    filterEndDate,
  ]);
  useEffect(() => {
    fetchSummary();
  }, [biz, summaryMonth, summaryYear]);
  useEffect(() => {
    if (biz?.id) fetchCreditSummary(biz.id);
  }, [biz?.id, fetchCreditSummary]);

  // ─── Tabs (Daily, Monthly, Unverified Inflows) — URL-backed ──
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const tab: 'daily' | 'monthly' | 'unverified' =
    rawTab === 'unverified' ? 'unverified' : rawTab === 'monthly' ? 'monthly' : 'daily';
  const setTab = (t: 'daily' | 'monthly' | 'unverified') =>
    setSearchParams(t === 'daily' ? {} : { tab: t }, { replace: true });

  const wantsNewSale = searchParams.get('new') === 'true';
  useEffect(() => {
    if (!wantsNewSale || !biz) return;
    const next = new URLSearchParams(searchParams);
    next.delete('new');
    setSearchParams(next, { replace: true });
    if (blockIfNeeded()) return;
    setEditSale(null);
    setShowAddModal(true);
  }, [wantsNewSale, biz, searchParams, setSearchParams, blockIfNeeded]);

  const fetchDaily = () => {
    if (!biz) return;
    const seq = ++fetchDailySeqRef.current;
    setDailyLoading(true);
    api
      .get(`${basePath}/daily`, { params: { date: dailyDate } })
      .then((r) => {
        if (seq !== fetchDailySeqRef.current) return;
        setDaily(r.data.data);
      })
      .catch(() => {
        if (seq !== fetchDailySeqRef.current) return;
        setDaily(null);
      })
      .finally(() => {
        if (seq === fetchDailySeqRef.current) setDailyLoading(false);
      });
  };

  useEffect(() => {
    fetchDaily();
  }, [biz, dailyDate]);

  const activeBusinessId = biz?.id;

  useSSE(
    'bulk_import_completed',
    (e: any) => {
      if (e.businessId !== activeBusinessId) return;
      toast.success(`✅ Imported ${e.importedCount} of ${e.totalRows} sales`);
      fetchSales();
      fetchDaily();
      fetchSummary();
    },
    [activeBusinessId]
  );

  useSSE(
    'dva_transfer_received',
    (e: any) => {
      if (e.businessId !== activeBusinessId) return;
      fetchSales();
      fetchDaily();
      fetchSummary();
    },
    [activeBusinessId]
  );

  // Keep "today's" boxes live while the daily tab is open (60s cadence).
  useEffect(() => {
    if (tab !== 'daily' || dailyDate !== todayStr || !biz) return;
    const t = setInterval(fetchDaily, 60_000);
    return () => clearInterval(t);
  }, [tab, dailyDate, biz]);

  const shiftDay = (delta: number) => {
    const d = new Date(`${dailyDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + delta);
    setDailyDate(d.toISOString().slice(0, 10));
  };

  const openEdit = async (s: SalesTransaction) => {
    if (biz && (s.itemsCount ?? 0) > 0 && (!s.items || s.items.length === 0)) {
      try {
        const res = await api.get(`/businesses/${biz.id}/sales/${s.id}`);
        if (res.data?.data) {
          setEditSale(res.data.data);
          setShowAddModal(true);
          return;
        }
      } catch (e) {
        // Fallback to s
      }
    }
    setEditSale(s);
    setShowAddModal(true);
  };

  const handleSaveComplete = (outcome: 'created' | 'updated') => {
    if (outcome === 'created') setPage(1);
    fetchSales();
    fetchSummary();
    fetchDaily();
    if (biz?.id) fetchCreditSummary(biz.id);
  };

  // handleDelete disabled — sales entries are permanent per business rule
  // const handleDelete = async (id: string) => {
  //   if (!confirm('Delete this sale?')) return;
  //   try {
  //     await api.delete(`${basePath}/${id}`);
  //     toast.success('Sale deleted');
  //     invalidateDashboard('sale_deleted');
  //     fetchSales();
  //     fetchSummary();
  //     fetchDaily();
  //   } catch (err: unknown) {
  //     const apiErr = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error;
  //     toast.error(apiErr?.message || 'Failed');
  //   }
  // };

  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);

  const handleDownloadReceipt = async (s: SalesTransaction | { id: string; referenceId?: string | null; source?: string }) => {
    if (!biz) return;
    try {
      setDownloadingReceiptId(s.id);
      const endpoint = s.source === 'bank_transfer'
        ? `/businesses/${biz.id}/receipts/dva-transfers/${s.id}`
        : `/businesses/${biz.id}/receipts/sales/${s.id}`;
      const res = await api.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Receipt-${s.referenceId || s.id.slice(-8)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Receipt downloaded successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to download receipt');
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const openTransactionDetail = async (sale: SalesTransaction) => {
    setSelectedTransaction({
      id: sale.id,
      type: 'sales_transaction',
      amount: sale.amount,
      status: sale.status,
      date: sale.transactionDate,
      referenceId: sale.referenceId,
      description: sale.description,
      customerName: sale.customerName,
      source: sale.source,
      businessId: biz!.id,
      items: sale.items,
      invoice: sale.invoice,
      creditOrigin: sale.creditOrigin,
      creditPayment: sale.creditPayment,
      accrualLinked: sale.accrualLinked,
      needsVerification: sale.needsVerification,
      dvaOrigin: sale.dvaOrigin,
      verifiedAt: sale.verifiedAt,
    });

    if (biz && (sale.itemsCount ?? 0) > 0 && (!sale.items || sale.items.length === 0)) {
      try {
        const res = await api.get(`/businesses/${biz.id}/sales/${sale.id}`);
        if (res.data?.data?.items) {
          setSelectedTransaction((prev) =>
            prev && prev.id === sale.id
              ? { ...prev, items: res.data.data.items }
              : prev
          );
        }
      } catch (e) {
        // Fallback
      }
    }
  };

  // Month navigation
  const prevMonth = () => {
    if (summaryMonth === 1) {
      setSummaryMonth(12);
      setSummaryYear(summaryYear - 1);
    } else setSummaryMonth(summaryMonth - 1);
  };
  const nextMonth = () => {
    if (summaryMonth === 12) {
      setSummaryMonth(1);
      setSummaryYear(summaryYear + 1);
    } else setSummaryMonth(summaryMonth + 1);
  };
  const monthLabel = new Date(summaryYear, summaryMonth - 1).toLocaleDateString(
    'en-NG',
    { month: 'long', year: 'numeric' },
  );

  if (!biz) return <NoBusinessPrompt />;

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-xl sm:text-2xl font-bold text-gray-900'>Sales</h1>
          <p className='mt-1 font-body text-sm text-gray-500'>
            Manage your sales transactions.
          </p>
        </div>
        <div className='flex flex-wrap gap-2 self-start sm:self-auto'>
          <Button variant='secondary' subscriptionExempt={true} onClick={() => setShowReportModal(true)}>
            <Download className='h-4 w-4' /> PDF Report
          </Button>
          <Button variant='secondary' onClick={() => setShowImport(true)}>
            <Upload className='h-4 w-4' /> Import from Excel
          </Button>
          <Button
            onClick={() => {
              setEditSale(null);
              setShowAddModal(true);
            }}
          >
            <Plus className='h-4 w-4' /> Add Sale
          </Button>
        </div>
      </div>

      {creditSummary && creditSummary.totalOutstanding > 0 && (
        <SalesReceivablesBanner
          totalOutstanding={creditSummary.totalOutstanding}
          overdueAmount={creditSummary.overdueAmount}
          activeDebtors={creditSummary.activeDebtors}
        />
      )}

      <SalesTabs tab={tab} onSelectTab={setTab} />

      {tab === 'unverified' ? (
        <Suspense
          fallback={
            <div className='py-12 text-center text-sm font-body text-gray-400'>
              Loading unverified transactions...
            </div>
          }
        >
          <LazyUnverified embedded={true} />
        </Suspense>
      ) : (
        <>
          {tab === 'monthly' && (
        <>
      <SalesMonthlySummaryCard
        monthLabel={monthLabel}
        summaryLoading={summaryLoading}
        summary={summary}
        onPrevMonth={prevMonth}
        onNextMonth={nextMonth}
      />

      <SalesFiltersBar
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        pagination={pagination}
        filterSearch={filterSearch}
        onFilterSearchChange={(val) => {
          setFilterSearch(val);
          setPage(1);
        }}
        filterSource={filterSource}
        onFilterSourceChange={(val) => {
          setFilterSource(val);
          setPage(1);
        }}
        filterStatus={filterStatus}
        onFilterStatusChange={(val) => {
          setFilterStatus(val);
          setPage(1);
        }}
        filterMinAmount={filterMinAmount}
        onFilterMinAmountChange={(val) => {
          setFilterMinAmount(val);
          setPage(1);
        }}
        filterMaxAmount={filterMaxAmount}
        onFilterMaxAmountChange={(val) => {
          setFilterMaxAmount(val);
          setPage(1);
        }}
        filterStartDate={filterStartDate}
        onFilterStartDateChange={(val) => {
          setFilterStartDate(val);
          setPage(1);
        }}
        filterEndDate={filterEndDate}
        onFilterEndDateChange={(val) => {
          setFilterEndDate(val);
          setPage(1);
        }}
      />

      <SalesMonthlyTable
        error={error}
        isLoading={isLoading}
        sales={sales}
        downloadingReceiptId={downloadingReceiptId}
        writesBlocked={writesBlocked}
        onRetry={fetchSales}
        onSelectSale={openTransactionDetail}
        onDownloadReceipt={handleDownloadReceipt}
        onAddSale={() => {
          if (blockIfNeeded()) return;
          setEditSale(null);
          setShowAddModal(true);
        }}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        onEditSale={(s) => {
          if (blockIfNeeded()) return;
          openEdit(s);
        }}
      />
      </>
      )}

      {tab === 'daily' && (
        <SalesDailyPanel
          dailyDate={dailyDate}
          todayStr={todayStr}
          dailyLoading={dailyLoading}
          daily={daily}
          downloadingReceiptId={downloadingReceiptId}
          writesBlocked={writesBlocked}
          onShiftDay={shiftDay}
          onChangeDate={setDailyDate}
          onSelectSale={(t) => openTransactionDetail(t as unknown as SalesTransaction)}
          onDownloadReceipt={handleDownloadReceipt}
          onEditSale={(t) => {
            if (blockIfNeeded()) return;
            openEdit(t as unknown as SalesTransaction);
          }}
        />
      )}
        </>
      )}

      {/* Import modal — mounted once per page so it retains step state
          between opens until explicitly closed. */}
      {biz && (
        <SalesImportModal
          isOpen={showImport}
          businessId={biz.id}
          onClose={() => setShowImport(false)}
          onImported={() => {
            // After import, jump to page 1 and clear date filters so the user
            // actually sees the new rows — date filters often exclude imports
            // dated outside the current window, and pagination hides them
            // when the user wasn't on page 1. The fetchSales/fetchSummary
            // calls below cover the case where page+filters were already at
            // their reset values (no state change → no useEffect refire).
            setPage(1);
            setFilterStartDate('');
            setFilterEndDate('');
            fetchSales();
            fetchSummary();
            fetchDaily();
            if (biz?.id) fetchCreditSummary(biz.id);
          }}
        />
      )}

      {/* Add/Edit Sale modal — mounted once per page, state resets on open */}
      {biz && (
        <AddSaleModal
          isOpen={showAddModal}
          businessId={biz.id}
          editSale={editSale}
          onClose={() => setShowAddModal(false)}
          onSaved={handleSaveComplete}
        />
      )}

      {/* Transaction Detail Panel */}
      <TransactionDetailPanel
        isOpen={Boolean(selectedTransaction)}
        onClose={() => setSelectedTransaction(null)}
        transaction={selectedTransaction}
        onVerifySuccess={() => {
          fetchSales();
          fetchSummary();
          fetchDaily();
        }}
      />

      {/* Sales PDF Report Export Modal */}
      {biz && (
        <ReportExportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          type="sales"
          businessId={biz.id}
          businessName={biz.businessName}
        />
      )}

      {/* Pagination */}
      {tab !== 'unverified' && pagination && pagination.totalPages > 1 && (
        <div className='flex items-center justify-between'>
          <span className='font-body text-xs text-gray-400'>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className='flex gap-2'>
            <Button
              variant='secondary'
              size='sm'
              disabled={!pagination.hasPrev}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft className='h-4 w-4' />
            </Button>
            <Button
              variant='secondary'
              size='sm'
              disabled={!pagination.hasNext}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight className='h-4 w-4' />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
