import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import EmptyState from '@/components/ui/EmptyState.tsx';
import CompactMasterRow from '@/components/tax/CompactMasterRow.tsx';
import ExpandedMasterDetailDrawer from '@/components/tax/ExpandedMasterDetailDrawer.tsx';
import TaxCalculateCards from '@/components/tax/TaxCalculateCards.tsx';
import PaymentConfirmationModal from '@/components/PaymentConfirmationModal.tsx';
import FinalizeConfirmationModal from '@/components/FinalizeConfirmationModal.tsx';
import TaxProfileCard from '@/components/TaxProfileCard.tsx';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useDashboardEvents } from '@/stores/dashboard.store.ts';
import api, { getErrorMessage } from '@/lib/axios.ts';
import toast from 'react-hot-toast';
import type {
  TaxReport,
  TaxCalculationResult,
  Pagination,
} from '@/types/index.ts';
function getDueDate(taxMonthStr: string) {
  const d = new Date(taxMonthStr);
  const due = new Date(d.getFullYear(), d.getMonth() + 1, 21);
  return due.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}
function formatShortDate(d: string | Date | undefined | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
function isMonthConcluded(taxMonthStr: string): boolean {
  const d = new Date(taxMonthStr);
  const firstDayOfNextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  const now = new Date();
  const todayOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return todayOnly >= firstDayOfNextMonth;
}
function getFinalizeOpensLabel(taxMonthStr: string): string {
  const d = new Date(taxMonthStr);
  const firstDayOfNextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return firstDayOfNextMonth.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
  });
}

// Tax remittance stays hidden until the NRS payment integration is granted.
// Flip VITE_ENABLE_TAX_PAYMENTS=true to restore the Pay flow.
const TAX_PAYMENTS_ENABLED =
  import.meta.env.VITE_ENABLE_TAX_PAYMENTS === 'true';

// ─── Reports List (previously the whole page) ───────────────

export default function TaxReportsList({
  highlightedReportId,
}: {
  highlightedReportId: string | null;
}) {
  const fetchReportsSeqRef = useRef(0);
  const biz = useBusinessStore((s) => s.activeBusiness);
  const invalidateDashboard = useDashboardEvents((s) => s.invalidateDashboard);
  const [reports, setReports] = useState<TaxReport[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('all');

  // Expanded rows
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  // Calculate form
  const [showCalc, setShowCalc] = useState(false);
  const [calcMonth, setCalcMonth] = useState(String(new Date().getMonth() + 1));
  const [calcYear, setCalcYear] = useState(String(new Date().getFullYear()));
  const [calculating, setCalculating] = useState(false);

  // Warnings from calculation
  const [warnings, setWarnings] = useState<{ type: string; message: string }[]>(
    [],
  );

  // Full calculation response — carries the VAT split and annual provisions
  const [calcResult, setCalcResult] = useState<TaxCalculationResult | null>(
    null,
  );

  // Pre-Payment Confirmation Bill Modal
  const [paymentModalReport, setPaymentModalReport] =
    useState<TaxReport | null>(null);

  // Pre-Finalize Confirmation Modal
  const [finalizeModalReport, setFinalizeModalReport] =
    useState<TaxReport | null>(null);

  // Tax Slip & P&L Statement download state
  const [downloadingSlipId, setDownloadingSlipId] = useState<string | null>(
    null,
  );
  const [downloadingPnlId, setDownloadingPnlId] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const autoPnlTriggeredRef = useRef(false);

  // Highlight-on-scroll ref map
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [flashId, setFlashId] = useState<string | null>(null);

  const taxPath = biz ? `/businesses/${biz.id}/tax` : '';

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyToClipboard = (text: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedRef(text);
    setTimeout(() => setCopiedRef(null), 2000);
    toast.success('Transaction reference copied to clipboard');
  };

  const handleDownloadTaxSlip = async (
    report: TaxReport,
    e?: React.MouseEvent,
  ) => {
    if (e) e.stopPropagation();
    if (!biz) return;
    try {
      setDownloadingSlipId(report.id);
      const res = await api.get(`${taxPath}/reports/${report.id}/slip`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: 'application/pdf' }),
      );
      const link = document.createElement('a');
      link.href = url;
      const monthStr = new Date(report.taxMonth)
        .toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        .replace(/\s+/g, '-');
      const safeBizName = biz.businessName.replace(/[^a-zA-Z0-9]/g, '_');
      link.setAttribute('download', `Tax-Slip-${safeBizName}-${monthStr}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Tax slip downloaded successfully');
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to download tax slip',
      );
    } finally {
      setDownloadingSlipId(null);
    }
  };

  const handleDownloadPnlStatement = async (
    month: number,
    year: number,
    idKey: string,
    e?: React.MouseEvent,
  ) => {
    if (e) e.stopPropagation();
    if (!biz) return;
    try {
      setDownloadingPnlId(idKey);
      const res = await api.get(`${taxPath}/statements/pnl`, {
        params: { month, year },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: 'application/pdf' }),
      );
      const link = document.createElement('a');
      link.href = url;
      const monthStr = new Date(year, month - 1, 1)
        .toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        .replace(/\s+/g, '-');
      const safeBizName = biz.businessName.replace(/[^a-zA-Z0-9]/g, '_');
      link.setAttribute(
        'download',
        `PnL-Statement-${safeBizName}-${monthStr}.pdf`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Profit & Loss statement downloaded successfully');
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message ||
          'Failed to download P&L statement',
      );
    } finally {
      setDownloadingPnlId(null);
    }
  };

  // Auto-download P&L statement when linked from email (?pnlMonth=M&pnlYear=Y)
  useEffect(() => {
    if (!biz || autoPnlTriggeredRef.current) return;
    const pnlMonth = Number(searchParams.get('pnlMonth'));
    const pnlYear = Number(searchParams.get('pnlYear'));
    if (pnlMonth >= 1 && pnlMonth <= 12 && pnlYear >= 2020) {
      autoPnlTriggeredRef.current = true;
      void handleDownloadPnlStatement(
        pnlMonth,
        pnlYear,
        `auto-${pnlYear}-${pnlMonth}`,
      );
      const next = new URLSearchParams(searchParams);
      next.delete('pnlMonth');
      next.delete('pnlYear');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biz, searchParams]);

  const fetchReports = () => {
    if (!biz) return;
    const seq = ++fetchReportsSeqRef.current;
    setIsLoading(true);
    setError(null);
    const params: Record<string, any> = { page, limit: 12 };
    if (filterStatus && filterStatus !== 'all') params.status = filterStatus;
    if (filterYear && filterYear !== 'all') params.year = Number(filterYear);

    api
      .get(`${taxPath}/reports`, { params })
      .then((r) => {
        if (seq !== fetchReportsSeqRef.current) return; // a newer fetchReports call superseded this one
        setReports(r.data.data);
        setPagination(r.data.pagination);
      })
      .catch((e) => {
        if (seq !== fetchReportsSeqRef.current) return;
        setError(getErrorMessage(e, 'Failed to load tax reports.'));
      })
      .finally(() => {
        if (seq === fetchReportsSeqRef.current) setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchReports();
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [biz, page, filterStatus, filterYear]);

  // A calculation result belongs to the business it was run against.
  useEffect(() => {
    setCalcResult(null);
    setWarnings([]);
  }, [biz?.id]);

  // When a report ID is passed in via `?highlight=`, auto-expand it, scroll to it, and flash ring
  useEffect(() => {
    if (!highlightedReportId || isLoading) return;
    const el = cardRefs.current[highlightedReportId];
    if (!el) return;

    setExpandedIds((prev) => new Set([...prev, highlightedReportId]));
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlashId(highlightedReportId);
    const timer = setTimeout(() => setFlashId(null), 2000);
    return () => clearTimeout(timer);
  }, [highlightedReportId, reports, isLoading]);

  const handleCalculate = async (e: FormEvent) => {
    e.preventDefault();
    setCalculating(true);
    try {
      const res = await api.post(`${taxPath}/calculate`, {
        month: Number(calcMonth),
        year: Number(calcYear),
      });
      toast.success('Tax calculated');
      invalidateDashboard('tax_calculated');
      setWarnings(res.data.warnings || []);
      setCalcResult(res.data.data ?? null);
      setShowCalc(false);
      fetchReports();
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Calculation failed');
    } finally {
      setCalculating(false);
    }
  };

  const openFinalizeConfirm = (report: TaxReport, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFinalizeModalReport(report);
  };

  const handleFinalize = async () => {
    if (!finalizeModalReport) return;
    try {
      await api.post(`${taxPath}/reports/${finalizeModalReport.id}/finalize`);
      toast.success('Report finalized with verified live numbers');
      invalidateDashboard('tax_finalized');
      fetchReports();
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to finalize report',
      );
      throw err;
    }
  };

  const handleUnfinalize = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await api.post(`${taxPath}/reports/${id}/unfinalize`);
      toast.success('Report un-finalized');
      fetchReports();
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed');
    }
  };

  const handleReset = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (
      !window.confirm(
        'Are you sure you want to reset this tax report back to draft? Any recorded test payments for this month will be cleared.',
      )
    ) {
      return;
    }
    try {
      await api.post(`${taxPath}/reports/${id}/reset`);
      toast.success('Report reset to draft successfully');
      invalidateDashboard('tax_finalized');
      fetchReports();
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to reset report',
      );
    }
  };

  if (!biz)
    return (
      <p className='py-20 text-center text-gray-400'>
        Select a business first.
      </p>
    );

  const currentYear = new Date().getFullYear();
  const yearOptions = [
    'all',
    String(currentYear),
    String(currentYear - 1),
    String(currentYear - 2),
  ];

  return (
    <div className='space-y-5'>
      {biz && <TaxProfileCard businessId={biz.id} businessName={biz.businessName} />}
      {/* Top Filter & Action Bar */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-3.5 rounded-xl border border-gray-200/80 shadow-2xs'>
        <div className='flex flex-wrap items-center gap-2'>
          {/* Status Filter Pills */}
          <div className='inline-flex rounded-lg bg-gray-100 p-0.5 text-xs font-medium'>
            {[
              { key: 'all', label: 'All' },
              { key: 'completed', label: 'Paid' },
              { key: 'pending', label: 'Pending' },
            ].map((tab) => (
              <button
                key={tab.key}
                type='button'
                onClick={() => {
                  setFilterStatus(tab.key);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-md transition-all ${
                  filterStatus === tab.key
                    ? 'bg-white text-gray-900 shadow-2xs font-semibold'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Year Filter Dropdown */}
          <div className='flex items-center gap-1.5 text-xs text-gray-500 pl-1'>
            <Filter className='h-3.5 w-3.5 text-gray-400' />
            <select
              value={filterYear}
              onChange={(e) => {
                setFilterYear(e.target.value);
                setPage(1);
              }}
              className='rounded-md border border-gray-200 bg-white py-1 px-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary-500'
            >
              <option value='all'>All Years</option>
              {yearOptions
                .filter((y) => y !== 'all')
                .map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <Button
            variant='outline'
            size='sm'
            onClick={() =>
              handleDownloadPnlStatement(
                Number(calcMonth),
                Number(calcYear),
                `toolbar-${calcYear}-${calcMonth}`,
              )
            }
            isLoading={downloadingPnlId === `toolbar-${calcYear}-${calcMonth}`}
            className='border-purple-200 text-purple-900 hover:bg-purple-50 text-xs font-semibold'
            title='Download Profit & Loss Statement PDF for the selected month'
          >
            <Download className='h-3.5 w-3.5 mr-1.5 text-purple-700' />
            Download P&amp;L Statement (PDF)
          </Button>
          <Button onClick={() => setShowCalc(!showCalc)} size='sm'>
            <Calculator className='h-4 w-4 mr-1.5' /> Calculate Tax
          </Button>
        </div>
      </div>

      <TaxCalculateCards
        showCalc={showCalc}
        calcMonth={calcMonth}
        setCalcMonth={setCalcMonth}
        calcYear={calcYear}
        setCalcYear={setCalcYear}
        calculating={calculating}
        downloadingPnlId={downloadingPnlId}
        warnings={warnings}
        calcResult={calcResult}
        onCalculate={handleCalculate}
        onDownloadPnl={handleDownloadPnlStatement}
        onCloseCalc={() => setShowCalc(false)}
        onDismissResult={() => setCalcResult(null)}
      />

      {error ? (
        <ErrorState message={error} onRetry={fetchReports} />
      ) : isLoading ? (
        <div className='py-16 text-center text-gray-400'>
          Loading tax reports...
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={Calculator}
          message='No tax reports found. Calculate your first tax report above.'
        />
      ) : (
        <div className='space-y-2.5'>
          {reports.map((r) => {
            const isFlashing = flashId === r.id;
            const isExpanded = expandedIds.has(r.id);
            const isPaid = r.paymentStatus === 'completed' || r.isLocked;
            const ref = r.latestPayment?.transactionReference;

            return (
              <div
                key={r.id}
                ref={(el) => {
                  cardRefs.current[r.id] = el;
                }}
                className={`rounded-xl border transition-all duration-200 overflow-hidden bg-white ${
                  isFlashing
                    ? 'ring-2 ring-primary-500 shadow-md border-primary-300'
                    : isExpanded
                      ? 'border-gray-300 shadow-xs'
                      : 'border-gray-200/90 hover:border-gray-300 hover:shadow-2xs'
                }`}
              >
                <CompactMasterRow
                  report={r}
                  isExpanded={isExpanded}
                  isPaid={isPaid}
                  refCode={ref}
                  copiedRef={copiedRef}
                  monthConcluded={isMonthConcluded(r.taxMonth)}
                  dueDateLabel={getDueDate(r.taxMonth)}
                  finalizeOpensLabel={getFinalizeOpensLabel(r.taxMonth)}
                  paidDateLabel={
                    r.latestPayment?.paymentDate
                      ? formatShortDate(r.latestPayment.paymentDate)
                      : null
                  }
                  downloadingPnlId={downloadingPnlId}
                  downloadingSlipId={downloadingSlipId}
                  taxPaymentsEnabled={TAX_PAYMENTS_ENABLED}
                  onToggleExpand={() => toggleExpand(r.id)}
                  onCopyRef={copyToClipboard}
                  onDownloadPnl={handleDownloadPnlStatement}
                  onDownloadSlip={handleDownloadTaxSlip}
                  onFinalize={openFinalizeConfirm}
                  onPay={setPaymentModalReport}
                />

                {isExpanded && (
                  <ExpandedMasterDetailDrawer
                    report={r}
                    isPaid={isPaid}
                    refCode={ref}
                    copiedRef={copiedRef}
                    monthConcluded={isMonthConcluded(r.taxMonth)}
                    dueDateLabel={getDueDate(r.taxMonth)}
                    finalizeOpensLabel={getFinalizeOpensLabel(r.taxMonth)}
                    settledDateLabel={formatShortDate(
                      r.latestPayment?.paymentDate || r.lockedAt,
                    )}
                    downloadingSlipId={downloadingSlipId}
                    downloadingPnlId={downloadingPnlId}
                    onCopyRef={copyToClipboard}
                    onDownloadSlip={handleDownloadTaxSlip}
                    onDownloadPnl={handleDownloadPnlStatement}
                    onUnfinalize={handleUnfinalize}
                    onPay={setPaymentModalReport}
                    onFinalize={openFinalizeConfirm}
                    onReset={handleReset}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pre-Payment Assessment & PIN Confirmation Modal */}
      <PaymentConfirmationModal
        isOpen={Boolean(paymentModalReport)}
        onClose={() => setPaymentModalReport(null)}
        report={paymentModalReport}
        business={biz}
        onSuccess={() => {
          fetchReports();
        }}
      />

      {/* Pre-Finalize Confirmation Modal */}
      <FinalizeConfirmationModal
        isOpen={Boolean(finalizeModalReport)}
        onClose={() => setFinalizeModalReport(null)}
        report={finalizeModalReport}
        taxPath={taxPath}
        onConfirm={handleFinalize}
      />

      {pagination && pagination.totalPages > 1 && (
        <div className='flex items-center justify-between pt-2'>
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
