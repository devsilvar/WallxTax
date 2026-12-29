import {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
  lazy,
  Suspense,
} from 'react';
import { Link } from 'react-router-dom';
import CreateBusinessModal from '@/components/CreateBusinessModal.tsx';
import FreeWelcomeModal from '@/components/FreeWelcomeModal.tsx';
import PendingActivationModal from '@/components/PendingActivationModal.tsx';
import DashboardSkeleton from '@/pages/Dashboard.skeleton.tsx';
import {
  SalesExpenseChartSkeleton,
} from '@/components/dashboard/DashboardMinis.tsx';
import { DashboardKpiCards } from '@/components/dashboard/DashboardKpiCards.tsx';
import { DashboardReceivables } from '@/components/dashboard/DashboardReceivables.tsx';
import { DashboardCurrentMonthCard } from '@/components/dashboard/DashboardCurrentMonthCard.tsx';
import { DashboardTodayStrip } from '@/components/dashboard/DashboardTodayStrip.tsx';
import { DashboardSalesTargetCard } from '@/components/dashboard/DashboardSalesTargetCard.tsx';
import { DashboardTrendsTable } from '@/components/dashboard/DashboardTrendsTable.tsx';
import { DashboardRecentLists } from '@/components/dashboard/DashboardRecentLists.tsx';
import { DashboardRecentDebtors } from '@/components/dashboard/DashboardRecentDebtors.tsx';
import { DashboardRecentReports } from '@/components/dashboard/DashboardRecentReports.tsx';
import { DashboardWelcomeHeader } from '@/components/dashboard/DashboardWelcomeHeader.tsx';
import { STALE, isFresh } from '@/lib/cache.ts';
import { useDashboardEvents } from '@/stores/dashboard.store.ts';
import {
  AlertCircle,
  ArrowRight,
  Plus,
  Zap,
  Users,
  ChevronRight,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useCreditStore } from '@/stores/credit.store.ts';
import { useModalQueueStore, currentModal } from '@/stores/modal-queue.store.ts';
import { canonicalTier, useSubscriptionStatus } from '@/hooks/useSubscriptionStatus';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate';
import api from '@/lib/axios.ts';
import type { TaxReport, SalesTransaction, Expense, BusinessTaxPolicy } from '@/types/index.ts';
import type { DashboardData } from '@/pages/Dashboard.helpers.tsx';
import {
 getTimeBucket,
 resolveGreetingName,
 getHealthScore,
} from '@/pages/Dashboard.helpers.tsx';
import {
 dashboardCache,
 nextBundleSeq,
 currentBundleSeq,
 fetchDashboardBundle,
} from '@/lib/dashboardCache.ts';
import { formatNaira } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';

// Recharts is ~100kB gzipped and this is the post-login landing page. Keeping
// the chart out of the dashboard chunk lets the KPI strip, trends and activity
// lists paint before the charting library has downloaded and parsed. Needs the
// local <Suspense> at the render site — previously the only boundary above this was
// App.tsx's full-screen loader; although AppLayout now localises route transitions
// with a dark rolling veil, this component-level boundary isolates the heavy chart
// chunk so dashboard KPIs paint immediately without triggering a layout veil.
const SalesExpenseChart = lazy(
  () => import('@/components/dashboard/SalesExpenseChart.tsx'),
);
const TaxProfileMigrationBanner = lazy(
  () => import('@/components/TaxProfileMigrationBanner.tsx'),
);

// ─── Component ──────────────────────────────────────────────

export default function Dashboard() {
  useDisplayCurrency();
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);
  const businesses = useBusinessStore((s) => s.businesses);
  const businessStoreLoading = useBusinessStore((s) => s.isLoading);
  const user = useAuthStore((s) => s.user);
  const subStatus = useSubscriptionStatus();

  const isOwnerAccount =
    businesses.length > 0
      ? businesses.some((b) => b.myRole === 'owner' || b.userId === user?.id)
      : user?.isOwnerAccount !== false;

  // Seed from cache so the first render has data on warm visits — no spinner.
  const seed = activeBusiness ? dashboardCache.get(activeBusiness.id) : null;

  const [dashboard, setDashboard] = useState<DashboardData | null>(
    seed?.data.dashboard ?? null,
  );
  const [recentSales, setRecentSales] = useState<SalesTransaction[]>(
    seed?.data.recentSales ?? [],
  );
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>(
    seed?.data.recentExpenses ?? [],
  );
  const [recentReports, setRecentReports] = useState<TaxReport[]>(
    seed?.data.recentReports ?? [],
  );
  const [taxPolicy, setTaxPolicy] = useState<BusinessTaxPolicy | null>(null);
  const [isLoading, setIsLoading] = useState(!seed);

  useEffect(() => {
    if (!activeBusiness?.id) {
      setTaxPolicy(null);
      return;
    }
    let isMounted = true;
    api
      .get(`/businesses/${activeBusiness.id}/tax-policy`)
      .then((res) => {
        if (isMounted) setTaxPolicy(res.data?.data ?? null);
      })
      .catch(() => {
        if (isMounted) setTaxPolicy(null);
      });
    return () => {
      isMounted = false;
    };
  }, [activeBusiness?.id]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateBiz, setShowCreateBiz] = useState(false);
  const { blockIfNeeded } = useSubscriptionWriteGate();

  const paywallPendingPlan = useMemo(() => {
    const serverPending = (user as any)?.pendingPlan as string | null | undefined;
    if (serverPending) return serverPending;
    // Server is source of truth once loaded. Only fall back to localStorage
    // before fetchMe (user null) or while hasPendingSubmission is still
    // undefined (fetch in-flight). Once server says hasPendingSubmission===false
    // we must NOT resurrect a stale signupPlan from a previous session.
    const serverLoaded = user != null && (user as any)?.hasPendingSubmission !== undefined;
    if (serverLoaded) return null;
    const local = localStorage.getItem('signupPlan');
    return local && local !== 'free' ? local : null;
  }, [user]);
  const paywallTier = canonicalTier(user?.subscriptionTier);
  // A trial only exists on the free tier. Paid users keep a future trialEndsAt
  // from their pre-upgrade days; reading that alone would keep the trial banner
  // and paywall logic alive after a quarterly/annual purchase.
  const paywallHasTrial =
    paywallTier === 'free' &&
    !!user?.trialEndsAt &&
    new Date(user.trialEndsAt).getTime() > Date.now();
  const showPaywall = !!paywallPendingPlan && paywallTier === 'free' && !paywallHasTrial;

  // Once server confirms activation (tier !== free) or trial start, evict any
  // stale signupPlan so it doesn't survive a logout/login on the same device.
  // logout() also clears it; this is the happy-path eviction for the current session.
  useEffect(() => {
    if (!user) return;
    const sp = localStorage.getItem('signupPlan');
    if (!sp || sp === 'free') return;
    if (paywallTier !== 'free' || paywallHasTrial) {
      localStorage.removeItem('signupPlan');
    }
  }, [user, paywallTier, paywallHasTrial]);

  // Free Plan Welcome Modal state — queued, suppressed while paywalled
  const [freeWelcomeReady, setFreeWelcomeReady] = useState(false);
  const modalQueueRegistered = useModalQueueStore((s) => s.registered);
  const registerFreeWelcome = useModalQueueStore((s) => s.register);
  const notifyFreeWelcomeClosed = useModalQueueStore((s) => s.notifyClosed);
  const freeWelcomeVisible =
    freeWelcomeReady && currentModal(modalQueueRegistered) === 'freeWelcome';

  useEffect(() => {
    if (showPaywall) return;
    if (activeBusiness && sessionStorage.getItem('justCreatedFirstBiz') === 'true') {
      sessionStorage.removeItem('justCreatedFirstBiz');
      setFreeWelcomeReady(true);
      registerFreeWelcome('freeWelcome');
    }
  }, [activeBusiness, showPaywall, registerFreeWelcome]);

  // Safety net: drop the registration if we unmount while still queued
  // (not yet shown) — otherwise the entry would block the queue forever.
  useEffect(() => {
    return () => {
      if (useModalQueueStore.getState().registered.freeWelcome) {
        useModalQueueStore.getState().unregister('freeWelcome');
      }
    };
  }, []);

  // Sections the last load was permitted to read but failed to fetch. Drives
  // the error banner and the fatal-error state — see fetchSection().
  const [loadErrors, setLoadErrors] = useState<string[]>(
    seed?.data.failedSections ?? [],
  );
  // Bumped by the retry button to re-run the mount effect. Paired with
  // forceRefetchRef so a retry still refetches even when the cached frame is
  // younger than STALE.short.
  const [retryNonce, setRetryNonce] = useState(0);
  const forceRefetchRef = useRef(false);

  // Credit / Debtors Store
  const creditSummary = useCreditStore((s) => s.summary);
  const creditSummaryError = useCreditStore((s) => s.summaryError);
  const recentCredits = useCreditStore((s) => s.credits);
  const fetchCreditSummary = useCreditStore((s) => s.fetchSummary);
  const fetchCredits = useCreditStore((s) => s.fetchCredits);

  // Subscribe to dashboard invalidation events

  const invalidationCounter = useDashboardEvents((s) => s.invalidationCounter);

  // Ref for debouncing refetch calls
  const refetchTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  // Controller for the bundle load currently in flight. Aborting it is what
  // stops the previous business's responses from landing on this one — and
  // saves the bandwidth, which matters on metered mobile connections.
  const bundleAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!activeBusiness) return;

    const bid = activeBusiness.id;

    // A retry must hit the network even if the cached frame is younger than
    // STALE.short. Consume the flag once, on this run only.
    const forced = forceRefetchRef.current;
    forceRefetchRef.current = false;

    const cached = dashboardCache.get(bid);
    const hasFresh = cached && isFresh(cached.fetchedAt, STALE.short);

    // Hydrate state from the cache for the new business id (covers business
    // switches where seed was for the previous active business).
    if (cached) {
      setDashboard(cached.data.dashboard);
      setRecentSales(cached.data.recentSales);
      setRecentExpenses(cached.data.recentExpenses);
      setRecentReports(cached.data.recentReports);
      setLoadErrors(cached.data.failedSections);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    // Skip the network if we just fetched — the user is likely tab-flipping.
    if (hasFresh && !forced) return;

    // Cold load: full skeleton. Warm-but-stale: keep showing data, just hint
    // with the refreshing pill.
    if (cached) setIsRefreshing(true);

    bundleAbortRef.current?.abort();
    const controller = new AbortController();
    bundleAbortRef.current = controller;
    const seq = nextBundleSeq();

    fetchCreditSummary(bid);
    fetchCredits(bid, { limit: 5 });

    fetchDashboardBundle(bid, activeBusiness.myPermissions, controller.signal)
      .then((bundle) => {
        // Drop the response if a newer load superseded it, or if the user
        // navigated to a different business while it was in flight. Writing it
        // anyway is how business A's figures used to overwrite business B's.
        if (seq !== currentBundleSeq()) return;
        if (useBusinessStore.getState().activeBusiness?.id !== bid) return;

        dashboardCache.set(bid, { data: bundle, fetchedAt: Date.now() });
        setDashboard(bundle.dashboard);
        setRecentSales(bundle.recentSales);
        setRecentExpenses(bundle.recentExpenses);
        setRecentReports(bundle.recentReports);
        setLoadErrors(bundle.failedSections);
      })
      .catch((err) => {
        // fetchSection resolves rather than rejects, so this only fires on a
        // defect in the bundler itself. Never blank the screen for it.
        if (import.meta.env.DEV) {
          console.error('[Dashboard] bundle failed:', err);
        }
      })
      .finally(() => {
        if (seq !== currentBundleSeq()) return;
        if (useBusinessStore.getState().activeBusiness?.id !== bid) return;
        setIsLoading(false);
        setIsRefreshing(false);
      });

    return () => {
      controller.abort();
      if (bundleAbortRef.current === controller) bundleAbortRef.current = null;
    };
  }, [activeBusiness, retryNonce]);

  // Debounced refetch helper — prevents excessive API calls when multiple
  // mutations happen rapidly (e.g., bulk import, rapid manual entries).
  // Waits 500ms after the last invalidation before refetching.
  const debouncedRefetch = useCallback((bid: string) => {
    // Clear any pending refetch
    if (refetchTimeoutRef.current) {
      clearTimeout(refetchTimeoutRef.current);
    }

    // Schedule new refetch in 500ms
    refetchTimeoutRef.current = setTimeout(() => {
      // The user may have switched businesses inside the debounce window.
      // Refetching the old one would burn the request and raise a spinner for
      // data we are not going to display.
      const currentBiz = useBusinessStore.getState().activeBusiness;
      if (currentBiz?.id !== bid) return;

      if (import.meta.env.DEV) {
        console.log('[Dashboard] Refetching due to invalidation');
      }

      setIsRefreshing(true);

      bundleAbortRef.current?.abort();
      const controller = new AbortController();
      bundleAbortRef.current = controller;
      const seq = nextBundleSeq();

      fetchCreditSummary(bid);
      fetchCredits(bid, { limit: 5 });

      fetchDashboardBundle(bid, currentBiz.myPermissions, controller.signal)
        .then((bundle) => {
          if (seq !== currentBundleSeq()) return;
          if (useBusinessStore.getState().activeBusiness?.id !== bid) return;

          dashboardCache.set(bid, { data: bundle, fetchedAt: Date.now() });
          setDashboard(bundle.dashboard);
          setRecentSales(bundle.recentSales);
          setRecentExpenses(bundle.recentExpenses);
          setRecentReports(bundle.recentReports);
          setLoadErrors(bundle.failedSections);
        })
        .catch((err) => {
          if (import.meta.env.DEV) {
            console.error('[Dashboard] Refetch failed:', err);
          }
          // Soft failure — keep showing cached data. fetchSection has already
          // recorded which sections failed, so loadErrors drives the banner.
        })
        .finally(() => {
          if (seq !== currentBundleSeq()) return;
          setIsRefreshing(false);
        });
    }, 500);
  }, []);

  // Explicit user retry after a load failure. Forces the network even when the
  // cached frame is still fresh, but keeps that frame on screen meanwhile so
  // the page doesn't collapse back to a skeleton.
  const handleRetry = useCallback(() => {
    forceRefetchRef.current = true;
    setLoadErrors([]);
    setRetryNonce((n) => n + 1);
  }, []);

  // Refetch dashboard when invalidation counter changes (data mutations)
  useEffect(() => {
    if (!activeBusiness) return;
    if (invalidationCounter === 0) return; // Skip initial mount

    debouncedRefetch(activeBusiness.id);

    // Cleanup debounce timer on unmount
    return () => {
      if (refetchTimeoutRef.current) {
        clearTimeout(refetchTimeoutRef.current);
      }
    };
  }, [invalidationCounter, activeBusiness, debouncedRefetch]);

  // Everything that failed to load this round, across the bundle and the
  // receivables call. Empty means either everything loaded, or everything
  // loaded that this role is allowed to read.
  const failedLabels = useMemo(() => {
    const failed = new Set(loadErrors);
    if (creditSummaryError) failed.add('receivables');
    return Array.from(failed);
  }, [loadErrors, creditSummaryError]);

  // A section that failed but rendered zeros is the dangerous case: it reads
  // as "you owe nothing" to an SME deciding whether to file. These flags let
  // each block say "unknown" instead.
  const salesFailed = failedLabels.includes('recent sales');
  const expensesFailed = failedLabels.includes('recent expenses');
  const receivablesUnknown = creditSummary === null;

  // Wait for businesses to load first — don't show empty state before we know if any exist.
  if (businessStoreLoading) {
    return <DashboardSkeleton />;
  }

  // No active business means user has no businesses yet.
  if (!activeBusiness) {
    return (
      <div className='flex flex-col items-center justify-center py-32 animate-fade-in'>
        <div className='relative mb-8'>
          <div className='absolute inset-0 rounded-2xl bg-primary-200 blur-2xl opacity-40 animate-pulse-soft' />
          <div className='relative rounded-2xl bg-gradient-to-br from-primary-50 to-white p-8 border border-primary-100 shadow-sm animate-float'>
            <Plus className='h-10 w-10 text-primary-400' />
          </div>
        </div>
        <p className='text-xl font-bold text-gray-900'>Welcome to WallXERP</p>
        <p className='text-sm text-gray-400 mt-2 mb-8 text-center max-w-sm'>
          {isOwnerAccount
            ? 'Create your first business to start tracking sales, expenses, and tax compliance.'
            : 'You do not have any active business invitations yet. Please contact your organization administrator.'}
        </p>
        {isOwnerAccount && (
          <>
            <Button onClick={() => {
              if (blockIfNeeded()) return;
              setShowCreateBiz(true);
            }}>Get Started</Button>
            <CreateBusinessModal
              isOpen={showCreateBiz}
              onClose={() => setShowCreateBiz(false)}
            />
          </>
        )}
      </div>
    );
  }

  // Cold load only — no cached frame to show. Once we have any data (even
  // stale), we render it and let the refreshing pill communicate freshness.
  if (isLoading && !dashboard) {
    return <DashboardSkeleton />;
  }

  // The load finished and we have nothing at all to show. Rendering the normal
  // dashboard here would present every figure as a genuine zero, which for a
  // tax product is worse than an honest error.
  if (!dashboard && failedLabels.length > 0) {
    return (
      <div className='flex flex-col items-center justify-center py-24 animate-fade-in'>
        <div className='relative mb-6'>
          <div className='absolute inset-0 rounded-2xl bg-rose-200 blur-2xl opacity-40 animate-pulse-soft' />
          <div className='relative rounded-2xl bg-gradient-to-br from-rose-50 to-white p-8 border border-rose-100 shadow-sm'>
            <AlertCircle className='h-9 w-9 text-rose-400' />
          </div>
        </div>
        <p className='text-lg font-bold text-gray-900'>
          Couldn&apos;t load your dashboard
        </p>
        <p className='text-sm text-gray-500 mt-2 mb-8 text-center max-w-sm'>
          We couldn&apos;t reach {activeBusiness.businessName}&apos;s records
          {failedLabels.length > 0 ? ` (${failedLabels.join(', ')})` : ''}. Your
          figures haven&apos;t changed — this is a connection problem, not an
          empty account.
        </p>
        <div className='flex items-center gap-3'>
          <Button onClick={handleRetry} isLoading={isRefreshing} subscriptionExempt={true}>
            Try again
          </Button>
          <Link to='/sales'>
            <Button variant='secondary' subscriptionExempt={true}>Go to Sales</Button>
          </Link>
        </div>
      </div>
    );
  }

  const lt = dashboard?.lifetime;
  const currentMonth = dashboard?.currentMonth;
  const health = getHealthScore(lt, dashboard?.unpaidCount ?? 0);

  const userName = resolveGreetingName(user, activeBusiness);
  const todBucket = getTimeBucket(new Date().getHours());

  // ─── Render ─────────────────────────────────────────────

  return (
    <div className='space-y-6 relative'>
      {/* Refreshing pill — shown while a background revalidation is in flight.
          Cached data is already on screen; this just hints at "we're checking
          for updates" so the user knows not to panic if a number ticks. */}
      {isRefreshing && (
        <div className='pointer-events-none fixed top-16 lg:top-4 right-4 z-40 animate-fade-in'>
          <div className='flex items-center gap-2 rounded-full border border-primary-200/70 bg-white/90 backdrop-blur-sm px-3 py-1.5 shadow-sm'>
            <div className='h-3 w-3 rounded-full border-2 border-primary-200 border-t-primary-500 animate-spin' />
            <span className='text-[11px] font-medium text-primary-600'>
              Refreshing…
            </span>
          </div>
        </div>
      )}

      {/* Partial load failure — some sections came back empty. Say so, rather
          than letting the blank ones read as real zeros. */}
      {failedLabels.length > 0 && dashboard && (
        <div
          role='alert'
          className='animate-scale-in flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-200/70 bg-rose-50/70 px-4 py-3'
        >
          <div className='flex items-start gap-2.5 min-w-0'>
            <div className='flex h-6 w-6 items-center justify-center rounded-md bg-rose-100/80 shrink-0'>
              <AlertCircle className='h-3.5 w-3.5 text-rose-600' />
            </div>
            <div className='min-w-0'>
              <p className='text-xs font-semibold text-rose-900'>
                Couldn&apos;t load {failedLabels.join(', ')}
              </p>
              <p className='text-[11px] text-rose-700/90 mt-0.5'>
                Figures marked &ldquo;&mdash;&rdquo; are unknown, not zero.
                Retry before relying on this page for tax.
              </p>
            </div>
          </div>
          <Button
            size='sm'
            variant='secondary'
            subscriptionExempt={true}
            onClick={handleRetry}
            isLoading={isRefreshing}
            className='self-start sm:self-auto shrink-0'
          >
            Retry
          </Button>
        </div>
      )}

      {/* Pending Team Invitations Alert Banner */}
      {!!user?.pendingInvitationCount && user.pendingInvitationCount > 0 && (
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200/80 shadow-xs animate-fade-in'>
          <div className='flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs shrink-0'>
              <Users className='h-5 w-5' />
            </div>
            <div>
              <p className='text-xs font-bold text-amber-900'>
                You have {user.pendingInvitationCount} pending team invitation
                {user.pendingInvitationCount > 1 ? 's' : ''}
              </p>
              <p className='text-[11px] text-amber-700 mt-0.5'>
                Another business has invited you to collaborate. Review and
                accept to join their team.
              </p>
            </div>
          </div>
          <Link
            to='/invite'
            className='inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 active:scale-[0.98] transition-all self-start sm:self-auto shrink-0 shadow-xs'
          >
            Review & Accept <ChevronRight className='h-3.5 w-3.5' />
          </Link>
        </div>
      )}

      {/* Tax Assessment Prompt Banner (NTA 2025) */}
      <Suspense fallback={null}>
        <TaxProfileMigrationBanner />
      </Suspense>

      {/* ── Welcome Header (Stunning Purple Gradient) ────── */}
      <DashboardWelcomeHeader
        business={activeBusiness}
        user={user}
        userName={userName}
        health={health}
        subStatus={subStatus}
        isOwnerAccount={isOwnerAccount}
        todBucket={todBucket}
      />

      {/* ── Today strip (daily sales/expenses/net) ───────── */}
      <DashboardTodayStrip business={activeBusiness} />

      {/* ── Monthly sales target progress ────────────────── */}
      <DashboardSalesTargetCard business={activeBusiness} />

      {/* ── Alert: Unpaid Reports (Compact) ───────── */}
      {(dashboard?.unpaidCount ?? 0) > 0 && (
        <div className='animate-scale-in flex items-center justify-between rounded-xl bg-gradient-to-r from-amber-50 via-orange-50/40 to-amber-50 border border-amber-200/50 px-4 py-2.5 hover:border-amber-300/80 transition-colors duration-200'>
          <div className='flex items-center gap-2.5'>
            <div className='flex h-6 w-6 items-center justify-center rounded-md bg-amber-100/80'>
              <AlertCircle className='h-3.5 w-3.5 text-amber-600' />
            </div>
            <p className='text-xs text-amber-800 font-medium'>
              <span className='font-bold'>{dashboard!.unpaidCount}</span> unpaid
              report{dashboard!.unpaidCount > 1 ? 's' : ''} awaiting payment
            </p>
          </div>
          <Link
            to='/tax'
            className='group text-xs font-semibold text-amber-700 hover:text-amber-900 flex items-center gap-1 transition-colors'
          >
            Pay now{' '}
            <ArrowRight className='h-3 w-3 transition-transform group-hover:translate-x-0.5' />
          </Link>
        </div>
      )}

      {/* ── Alert: Overdue Debtors ─────────────────────────── */}
      {(creditSummary?.overdueAmount ?? 0) > 0 && (
        <div className='animate-scale-in flex items-center justify-between rounded-xl border border-rose-200/60 bg-rose-50/60 px-4 py-2.5 transition-colors duration-200'>
          <p className='text-xs text-rose-700 font-medium'>
            <span className='inline-block h-1.5 w-1.5 rounded-full bg-rose-500 mr-2 align-middle' />
            <span className='font-bold'>
              {formatNaira(creditSummary!.overdueAmount)}
            </span>{' '}
            in overdue receivables
          </p>
          <Link
            to='/debtors?status=overdue'
            className='group text-[11px] font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1 transition-colors'
          >
            Review
            <ArrowRight className='h-3 w-3 transition-transform group-hover:translate-x-0.5' />
          </Link>
        </div>
      )}

      {/* ── Tax & Compliance Metrics ──────────────────────── */}
      <DashboardKpiCards dashboard={dashboard} taxPolicy={taxPolicy} />

      {/* ── Receivables Overview ────────────────────────────── */}
      <DashboardReceivables
        summary={creditSummary}
        unknown={receivablesUnknown}
      />

      {/* ── Financial Overview & Cashflow Trends ─────── */}
      {/* Local Suspense on purpose: the boundary above this is App.tsx's,
          whose fallback is a full-screen loader. The chart is the most
          expensive thing on the page, so it gets a height-matched placeholder
          and lets the rest of the dashboard paint first. */}
      <Suspense fallback={<SalesExpenseChartSkeleton />}>
        <SalesExpenseChart className='stagger-children' />
      </Suspense>

      {/* ── Current Month + Trends ──────────────────── */}
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-5 stagger-children'>
        {/* Current Month */}
        <DashboardCurrentMonthCard
          currentMonth={currentMonth}
          taxPolicy={taxPolicy}
          vatChargeableConfig={dashboard?.taxConfig?.vatChargeable}
          daysInMonth={new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()}
          dayOfMonth={new Date().getDate()}
        />

        {/* Monthly Trends */}
        <DashboardTrendsTable trends={dashboard?.trends || []} />
      </div>

      {/* ── Recent Sales + Expenses ─────────────────── */}
      <DashboardRecentLists
        sales={recentSales}
        expenses={recentExpenses}
        salesFailed={salesFailed}
        expensesFailed={expensesFailed}
        onRetry={handleRetry}
      />

      {/* ── Recent Debtors ─────────────────────────────────── */}
      <DashboardRecentDebtors credits={recentCredits} />

      {/* ── Recent Tax Reports ──────────────────────── */}
      <DashboardRecentReports reports={recentReports} />

      {/* ── Footer ──────────────────────────────────── */}
      {dashboard?.taxConfig && (
        <div className='flex items-center justify-center gap-3 py-3'>
          <div className='h-px flex-1 bg-gray-100' />
          <div className='flex items-center gap-1.5 text-gray-400'>
            <Zap className='h-3 w-3 text-gray-300' />
            <p className='text-[11px] font-medium whitespace-nowrap'>
              {dashboard.taxConfig.authority} ·{' '}
              {(dashboard.taxConfig.vatExempt ?? (taxPolicy ? !taxPolicy.vat.chargeable : false))
                ? '0% (Exempt)'
                : `${dashboard.taxConfig.currentRate}%`}{' '}
              ·{' '}
              {dashboard.taxConfig.currency}
            </p>
          </div>
          <div className='h-px flex-1 bg-gray-100' />
        </div>
      )}

      {showPaywall ? (
        <PendingActivationModal isOpen requestedPlan={paywallPendingPlan!} />
      ) : (
        <FreeWelcomeModal
          isOpen={freeWelcomeVisible}
          onClose={() => {
            setFreeWelcomeReady(false);
            notifyFreeWelcomeClosed('freeWelcome');
          }}
          businessName={activeBusiness?.businessName}
        />
      )}
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────
