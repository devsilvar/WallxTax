import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Receipt,
  AlertCircle,
  // Trash2 removed — delete buttons disabled per business rule
  Pencil,
  ChevronLeft,
  ChevronRight,
  Upload,
  CalendarDays,
  FileText,
  Download,
} from 'lucide-react';
import SalesImportModal from '@/pages/SalesImportModal.tsx';
import AddSaleModal from '@/components/AddSaleModal.tsx';
import ReportExportModal from '@/components/ReportExportModal.tsx';
import Card from '@/components/ui/Card.tsx';
import SalesReceivablesBanner from '@/components/sales/SalesReceivablesBanner.tsx';
import SalesTabs from '@/components/sales/SalesTabs.tsx';
import SalesMonthlySummaryCard from '@/components/sales/SalesMonthlySummaryCard.tsx';
import SalesFiltersBar from '@/components/sales/SalesFiltersBar.tsx';
import {
  DAILY_SOURCES,
  statusBadge,
  sourceLabel,
  type SalesSummary,
  type DailySalesSummary,
} from '@/components/sales/salesShared.tsx';
import TransactionDetailPanel, { type TransactionDetailData } from '@/components/TransactionDetailPanel.tsx';

const LazyUnverified = lazy(() => import('./UnverifiedTransactions.tsx'));

import Button from '@/components/ui/Button.tsx';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate';
import { useSSE } from '@/hooks/useSSE';
import { TableSkeleton } from '@/components/ui/Skeleton.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import EmptyState from '@/components/ui/EmptyState.tsx';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCreditStore } from '@/stores/credit.store.ts';
import api, { getErrorMessage } from '@/lib/axios.ts';
import toast from 'react-hot-toast';
import type { SalesTransaction, Pagination } from '@/types/index.ts';
import { paymentTypeLabel } from '@/lib/paymentTypes.ts';
import NoBusinessPrompt from '@/components/NoBusinessPrompt.tsx';
import { formatNaira, formatDate } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';

// ─── Component ──────────────────────────────────────────────

export default function Sales() {
  useDisplayCurrency();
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

      {/* Table */}
      {error && <ErrorState message={error} onRetry={fetchSales} />}

      {!error && isLoading && <TableSkeleton rows={6} columns={6} />}

      {!error && !isLoading && sales.length === 0 && (
        <EmptyState icon={Receipt} message='No sales found.' />
      )}

      {!error && !isLoading && sales.length > 0 && (
        <>
          {/* Desktop table */}
          <div className='hidden md:block rounded-md border border-gray-200 bg-white shadow-sm overflow-x-auto'>
            <table className='w-full'>
              <thead>
                <tr className='border-b border-gray-100 text-left text-xs font-medium uppercase tracking-wider text-gray-400'>
                  <th className='px-4 py-3'>Date</th>
                  <th className='px-4 py-3'>Description</th>
                  <th className='px-4 py-3'>Payment Type</th>
                  <th className='px-4 py-3 text-right'>Amount</th>
                  <th className='px-4 py-3'>Status</th>
                  <th className='px-4 py-3 text-right'>Actions</th>
                </tr>
              </thead>
              <tbody className='font-body text-sm'>
                {sales.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => openTransactionDetail(s)}
                    className='border-b border-gray-50 hover:bg-gray-50 cursor-pointer'
                  >
                    <td className='px-4 py-3 text-gray-600'>
                      {formatDate(s.transactionDate)}
                    </td>
                    <td className='px-4 py-3 text-gray-700'>
                      <div className='flex items-center gap-1.5 flex-wrap'>
                        <span>{s.description || '—'}</span>
                        {(s.itemsCount ?? 0) > 0 && (
                          <span className='inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-50 text-primary-700'>
                            · {s.itemsCount} {s.itemsCount === 1 ? 'item type' : 'item types'}
                          </span>
                        )}
                        {s.needsVerification && (
                          <span className='inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300'>
                            <AlertCircle className='h-3 w-3 text-amber-600' />
                            Unverified
                          </span>
                        )}
                      </div>
                    </td>
                    <td className='px-4 py-3 capitalize text-gray-600'>
                      {sourceLabel(s.source)}
                    </td>
                    <td className='px-4 py-3 text-right font-semibold text-gray-900'>
                      {formatNaira(Number(s.amount))}
                    </td>
                    <td className='px-4 py-3'>{statusBadge(s.status)}</td>
                    <td className='px-4 py-3 text-right' onClick={(e) => e.stopPropagation()}>
                      <div className='flex items-center justify-end gap-1'>
                        <button
                          onClick={() => handleDownloadReceipt(s)}
                          disabled={downloadingReceiptId === s.id}
                          className='rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors'
                          title='Download Receipt (PDF)'
                        >
                          <FileText className='h-4 w-4' />
                        </button>
                        <button
                          onClick={() => {
                            if (blockIfNeeded()) return;
                            openEdit(s);
                          }}
                          disabled={writesBlocked}
                          className='rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
                          title={writesBlocked ? 'Upgrade your plan to enable this action' : 'Edit Sale'}
                        >
                          <Pencil className='h-4 w-4' />
                        </button>
                        {/* Delete button disabled — sales entries are permanent
                        <button
                          onClick={() => handleDelete(s.id)}
                          className='rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500'
                          title='Delete Sale'
                        >
                          <Trash2 className='h-4 w-4' />
                        </button>
                        */}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card list */}
          <div className='md:hidden space-y-3'>
            {sales.map((s) => (
              <Card 
                key={s.id} 
                className='p-4 cursor-pointer hover:shadow-md transition-shadow'
                onClick={() => openTransactionDetail(s)}
              >
                <div className='flex items-start justify-between gap-3'>
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <span className='font-semibold text-gray-900'>
                        {formatNaira(Number(s.amount))}
                      </span>
                      {statusBadge(s.status)}
                    </div>
                    <div className='mt-1 text-sm text-gray-600 truncate flex items-center gap-1.5'>
                      <span>{s.description || '—'}</span>
                      {(s.itemsCount ?? 0) > 0 && (
                        <span className='inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-50 text-primary-700'>
                          · {s.itemsCount} {s.itemsCount === 1 ? 'item type' : 'item types'}
                        </span>
                      )}
                    </div>
                    <p className='mt-1 text-xs text-gray-400'>
                      {formatDate(s.transactionDate)} ·{' '}
                      <span className='capitalize'>
                        {sourceLabel(s.source)}
                      </span>
                    </p>
                  </div>
                  <div className='flex items-center gap-1 shrink-0' onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleDownloadReceipt(s)}
                      disabled={downloadingReceiptId === s.id}
                      className='rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors'
                      title='Download Receipt (PDF)'
                    >
                      <FileText className='h-4 w-4' />
                    </button>
                    <button
                      onClick={() => {
                        if (blockIfNeeded()) return;
                        openEdit(s);
                      }}
                      disabled={writesBlocked}
                      className='rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
                      title={writesBlocked ? 'Upgrade your plan to enable this action' : 'Edit Sale'}
                    >
                      <Pencil className='h-4 w-4' />
                    </button>
                    {/* Delete button disabled — sales entries are permanent
                    <button
                      onClick={() => handleDelete(s.id)}
                      className='rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500'
                      title='Delete Sale'
                    >
                      <Trash2 className='h-4 w-4' />
                    </button>
                    */}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
      </>
      )}

      {tab === 'daily' && (
        <Card>
          {/* Date navigation */}
          <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
            <h2 className='flex items-center gap-2 text-lg font-semibold text-gray-900'>
              <CalendarDays className='h-5 w-5 text-primary-500' />
              Daily Summary
            </h2>
            <div className='flex items-center gap-1'>
              <button
                onClick={() => shiftDay(-1)}
                className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                aria-label='Previous day'
              >
                <ChevronLeft className='h-4 w-4' />
              </button>
              <input
                type='date'
                value={dailyDate}
                max={todayStr}
                onChange={(e) => setDailyDate(e.target.value)}
                className='rounded-lg border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
              />
              <button
                onClick={() => shiftDay(1)}
                disabled={dailyDate >= todayStr}
                className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-40'
                aria-label='Next day'
              >
                <ChevronRight className='h-4 w-4' />
              </button>
              {dailyDate !== todayStr && (
                <button
                  onClick={() => setDailyDate(todayStr)}
                  className='ml-1 rounded-lg px-2 py-1 text-xs font-medium text-primary-600 hover:bg-primary-50'
                >
                  Today
                </button>
              )}
            </div>
          </div>

          {dailyLoading && !daily ? (
            <div className='py-6 text-center text-sm text-gray-400'>
              Loading daily summary...
            </div>
          ) : !daily ? (
            <div className='py-6 text-center text-sm text-gray-400'>
              Could not load daily summary.
            </div>
          ) : (
            <div className='space-y-4'>
              {/* Boxes strip — Total Today + one box per payment type.
                  ₦0 types stay visible (dimmed) so the layout is stable. */}
              <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8'>
                <div className='col-span-2 rounded-lg bg-primary-50 px-4 py-3 sm:col-span-4 lg:col-span-1'>
                  <p className='font-body text-xs uppercase tracking-wider text-primary-600'>
                    Total {daily.date === todayStr ? 'Today' : ''}
                  </p>
                  <p className='mt-1 text-lg font-bold text-primary-700 sm:text-xl'>
                    {formatNaira(Number(daily.totalSales))}
                  </p>
                </div>
                {DAILY_SOURCES.map((src) => {
                  const entry = daily.sourceBreakdown.find(
                    (sb) => sb.source === src,
                  );
                  const total = Number(entry?.total ?? 0);
                  const count = entry?.count ?? 0;
                  const dim = total === 0;
                  return (
                    <div
                      key={src}
                      className={`rounded-lg bg-gray-50 px-4 py-3 ${dim ? 'opacity-60' : ''}`}
                      title={`${paymentTypeLabel(src)} — ${count} transaction${count === 1 ? '' : 's'}`}
                    >
                      <p className='truncate font-body text-xs uppercase tracking-wider text-gray-500'>
                        {paymentTypeLabel(src)}
                      </p>
                      <p
                        className={`mt-1 text-base font-bold sm:text-lg ${dim ? 'text-gray-400' : 'text-gray-800'}`}
                      >
                        {formatNaira(total)}
                      </p>
                      <p className='text-xs text-gray-400'>
                        {count} txn{count === 1 ? '' : 's'}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Register — every row is dated the selected day, any status
                  (pending sales show with their status badge, not hidden). */}
              {daily.transactions.length === 0 ? (
                <div className='py-6 text-center'>
                  <Receipt className='mx-auto h-8 w-8 text-gray-300' />
                  <p className='mt-2 font-body text-sm text-gray-400'>
                    No sales recorded for this day.
                  </p>
                </div>
              ) : (
                <div className='overflow-x-auto rounded-md border border-gray-200'>
                  <table className='w-full'>
                    <thead>
                      <tr className='border-b border-gray-100 text-left text-xs font-medium uppercase tracking-wider text-gray-400'>
                        <th className='px-4 py-3'>Date</th>
                        <th className='px-4 py-3'>Description</th>
                        <th className='px-4 py-3'>Customer</th>
                        <th className='px-4 py-3'>Payment Type</th>
                        <th className='px-4 py-3'>Status</th>
                        <th className='px-4 py-3 text-right'>Amount</th>
                        <th className='px-4 py-3'></th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-gray-50'>
                      {daily.transactions.map((t) => (
                        <tr
                          key={t.id}
                          className='cursor-pointer text-sm text-gray-700 hover:bg-gray-50'
                          onClick={() =>
                            openTransactionDetail(
                              t as unknown as SalesTransaction,
                            )
                          }
                        >
                          <td className='whitespace-nowrap px-4 py-3'>
                            {formatDate(t.transactionDate)}
                          </td>
                          <td className='max-w-[200px] truncate px-4 py-3'>
                            <div className='flex items-center gap-1.5 flex-wrap'>
                              <span>{t.description || '—'}</span>
                              {(t.itemsCount ?? 0) > 0 && (
                                <span className='inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-50 text-primary-700'>
                                  · {t.itemsCount} {t.itemsCount === 1 ? 'item type' : 'item types'}
                                </span>
                              )}
                              {(t as any).needsVerification && (
                                <span className='inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300'>
                                  <AlertCircle className='h-3 w-3 text-amber-600' />
                                  Unverified
                                </span>
                              )}
                            </div>
                          </td>
                          <td className='px-4 py-3'>{t.customerName || '—'}</td>
                          <td className='whitespace-nowrap px-4 py-3'>
                            {paymentTypeLabel(t.source)}
                          </td>
                          <td className='px-4 py-3'>{statusBadge(t.status)}</td>
                          <td className='whitespace-nowrap px-4 py-3 text-right font-medium'>
                            {formatNaira(Number(t.amount))}
                          </td>
                          <td className='px-4 py-3'>
                            <div
                              className='flex items-center gap-1'
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => handleDownloadReceipt(t)}
                                disabled={downloadingReceiptId === t.id}
                                className='rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors'
                                title='Download Receipt (PDF)'
                              >
                                <FileText className='h-4 w-4' />
                              </button>
                              <button
                                onClick={() => {
                                  if (blockIfNeeded()) return;
                                  openEdit(t as unknown as SalesTransaction);
                                }}
                                disabled={writesBlocked}
                                className='rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
                                title={writesBlocked ? 'Upgrade your plan to enable this action' : 'Edit Sale'}
                              >
                                <Pencil className='h-4 w-4' />
                              </button>
                              {/* Delete button disabled — sales entries are permanent
                              <button
                                onClick={() => handleDelete(t.id)}
                                className='rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500'
                                title='Delete Sale'
                              >
                                <Trash2 className='h-4 w-4' />
                              </button>
                              */}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </Card>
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
