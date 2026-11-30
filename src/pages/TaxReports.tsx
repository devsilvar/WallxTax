import { Suspense, lazy } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import {
  ChartSkeleton,
  TaxReportsTabs,
  type TaxReportsTabKey,
} from '@/components/tax/TaxReportsTabs.tsx';
import TaxReportsList from '@/components/tax/TaxReportsList.tsx';

const LazyTaxAnalytics = lazy(() => import('./TaxAnalytics.tsx'));
const LazyPayments = lazy(() => import('./Payments.tsx'));

// ─── Shell ──────────────────────────────────────────────────
// Owns the header + tab switcher. Tab state is URL-backed (?tab=analytics),
// so bookmarking, back-button, and bar-click-to-jump all "just work".

type TabKey = TaxReportsTabKey;

// Tax remittance stays hidden until the NRS payment integration is granted.
// Flip VITE_ENABLE_TAX_PAYMENTS=true to restore the Pay flow.
const TAX_PAYMENTS_ENABLED =
  import.meta.env.VITE_ENABLE_TAX_PAYMENTS === 'true';

export default function TaxReports() {
  useDisplayCurrency();
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab');
  const tab: TabKey =
    rawTab === 'analytics' || rawTab === 'payments' ? rawTab : 'reports';
  const highlight = params.get('highlight');

  const setTab = (next: TabKey) => {
    const p = new URLSearchParams(params);
    if (next !== 'reports') p.set('tab', next);
    else p.delete('tab');
    p.delete('highlight'); // manual tab change clears any drill-through highlight
    setParams(p, { replace: true });
  };

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>Tax Reports</h1>
        <p className='mt-1 font-body text-sm text-gray-500'>
          {TAX_PAYMENTS_ENABLED
            ? 'Calculate, finalize, and pay your monthly tax — with a visual history view.'
            : 'Calculate and finalize your monthly tax — with a visual history view.'}
        </p>
      </div>

      <TaxReportsTabs value={tab} onChange={setTab} />

      {tab === 'reports' ? (
        <TaxReportsList highlightedReportId={highlight} />
      ) : tab === 'analytics' ? (
        <Suspense fallback={<ChartSkeleton />}>
          <LazyTaxAnalytics />
        </Suspense>
      ) : (
        <Suspense
          fallback={
            <div className='py-12 text-center text-gray-400 font-body text-sm'>
              Loading payment receipts...
            </div>
          }
        >
          <LazyPayments embedded={true} />
        </Suspense>
      )}
    </div>
  );
}
