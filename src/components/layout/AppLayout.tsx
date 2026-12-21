import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import Sidebar from './Sidebar.tsx';
import NotificationBell from './NotificationBell.tsx';
import MessageBell from './MessageBell.tsx';
import UserMenu from './UserMenu.tsx';
import CurrencySwitcher from './CurrencySwitcher.tsx';
import CurrencySwitchVeil from './CurrencySwitchVeil.tsx';
import RouteTransitionLoader from './RouteTransitionLoader.tsx';
import CommandPalette from '@/components/CommandPalette.tsx';
import { MobileTabBar } from '@/components/mobile/MobileTabBar.tsx';
import { MoreNavSheet } from '@/components/mobile/MoreNavSheet.tsx';
import { QuickActionSheet } from '@/components/mobile/QuickActionSheet.tsx';
import ReviewPromptModal from '@/components/ReviewPromptModal.tsx';
import OptimizedLogo from '@/components/ui/OptimizedLogo.tsx';
import SubscriptionGraceBanner from '@/components/subscription/SubscriptionGraceBanner.tsx';
import TrialWelcomeModal from '@/components/TrialWelcomeModal';
import { resolvePageTitle } from '@/lib/pageTitles.ts';
import { canonicalTier } from '@/hooks/useSubscriptionStatus.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCurrencyStore } from '@/stores/currency.store';
import { useModalQueueStore, currentModal } from '@/stores/modal-queue.store.ts';

// Mac users get ⌘K, everyone else gets Ctrl+K. Detected once at module load — the
// platform doesn't change mid-session.
const IS_MAC =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform);
const SHORTCUT_LABEL = IS_MAC ? '⌘K' : 'Ctrl K';

export default function AppLayout({
  children,
}: {
  children?: React.ReactNode;
} = {}) {
  const location = useLocation();
  const currentRouteKey = `${location.pathname}${location.search}`;
  const mainContentRef = useRef<HTMLElement>(null);
  const [quickActionsRoute, setQuickActionsRoute] = useState<string | null>(null);
  const [moreNavRoute, setMoreNavRoute] = useState<string | null>(null);
  const quickActionsOpen = quickActionsRoute === currentRouteKey;
  const moreNavOpen = moreNavRoute === currentRouteKey;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [trialWelcomeReady, setTrialWelcomeReady] = useState(false);
  const [welcomeBusinessName, setWelcomeBusinessName] = useState('');
  const user = useAuthStore((s) => s.user);
  // isLoading alone misses the gap between login and fetchBusinesses firing
  // (logout's clear() resets isLoading to false), so also treat "never
  // fetched" as loading — the skeleton then covers the whole cold window.
  const businessLoading = useBusinessStore(
    (s) => s.isLoading || (s.businesses.length === 0 && s.lastFetchedAt === null),
  );
  const modalQueueRegistered = useModalQueueStore((s) => s.registered);
  const registerTrial = useModalQueueStore((s) => s.register);
  const notifyTrialClosed = useModalQueueStore((s) => s.notifyClosed);
  const trialWelcomeVisible =
    trialWelcomeReady && currentModal(modalQueueRegistered) === 'trialWelcome';

  // Safety net: if the component unmounts (logout/navigation) while the
  // modal is queued but not yet shown, drop the registration so it can't
  // block the queue for the next mount.
  useEffect(() => {
    return () => {
      if (trialWelcomeReady) {
        useModalQueueStore.getState().unregister('trialWelcome');
      }
    };
  }, [trialWelcomeReady]);

  // Check for pending trial welcome modal (1 minute after business creation).
  // Fixed: previous version returned the clearTimeout handle to an inner
  // function instead of the effect itself, so the timer leaked past logout
  // and fired the modal on a dead session (the "blip back to dashboard"
  // with 60-Day Trial modal).
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const businessCreatedAt = sessionStorage.getItem('businessCreatedAt');
    const businessName = sessionStorage.getItem('businessCreatedName');

    if (businessCreatedAt && businessName) {
      const createdTime = parseInt(businessCreatedAt, 10);
      const elapsed = Date.now() - createdTime;
      const oneMinute = 60000;

      if (elapsed >= oneMinute) {
        // Guard: don't pop a trial modal after an explicit logout
        // that happened while this effect was waiting to fire.
        if (!useAuthStore.getState().isAuthenticated) return;
        setWelcomeBusinessName(businessName);
        setTrialWelcomeReady(true);
        registerTrial('trialWelcome');
        sessionStorage.removeItem('businessCreatedAt');
        sessionStorage.removeItem('businessCreatedName');
      } else {
        const remainingTime = oneMinute - elapsed;
        timer = setTimeout(() => {
          if (!useAuthStore.getState().isAuthenticated) return;
          setWelcomeBusinessName(businessName);
          setTrialWelcomeReady(true);
          registerTrial('trialWelcome');
          sessionStorage.removeItem('businessCreatedAt');
          sessionStorage.removeItem('businessCreatedName');
        }, remainingTime);
      }
    } else {
      const hasSeenWelcome = localStorage.getItem('hasSeenTrialWelcome');
      // Backend is the clock — trialEndsAt is set on admin Save Plan Changes
      // (or startFreeTrial). No wallx_trial_started_at mirror.
      const hasTrial =
        !!user?.trialEndsAt &&
        new Date(user.trialEndsAt).getTime() > Date.now();
      const tier = canonicalTier(user?.subscriptionTier);
      const isFreeTier = tier === 'free';

      if (hasTrial && isFreeTier && !hasSeenWelcome && user) {
        timer = setTimeout(() => {
          if (!useAuthStore.getState().isAuthenticated) return;
          setWelcomeBusinessName('Your Business');
          setTrialWelcomeReady(true);
          registerTrial('trialWelcome');
          localStorage.setItem('hasSeenTrialWelcome', 'true');
        }, 2000);
      }
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [user, registerTrial]);

  // When pathname or tab changes, reset scroll to top
  const currentTab = new URLSearchParams(location.search).get('tab');
  useLayoutEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      mainContentRef.current.scrollTop = 0;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname, currentTab]);

  useEffect(() => {
    document.body.classList.add('has-mobile-tabbar');
    return () => {
      document.body.classList.remove('has-mobile-tabbar');
    };
  }, []);

  // Global Cmd/Ctrl+K → open palette. Escape inside the palette is handled there.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    void useCurrencyStore.getState().fetchRates(true);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && useAuthStore.getState().isAuthenticated) {
        void useCurrencyStore.getState().fetchRates();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const pageTitle = resolvePageTitle(location.pathname);

  // While the business list is still in flight, activeBusiness is null and
  // every fail-closed permission check fails — rendering the shell then
  // flashes a "no business" sidebar + reduced nav before the real data
  // lands. Hold a neutral loading shell instead so the layout appears
  // fully-formed in one step.
  if (businessLoading) {
    return (
      <div className='flex h-screen h-dvh bg-gray-100/50' aria-busy='true' data-testid='app-layout-loading'>
        <aside className='hidden lg:flex h-screen w-[260px] flex-col bg-white border-r border-gray-100 shrink-0 px-5 py-5 gap-4'>
          <div className='h-8 w-32 rounded-lg bg-gray-100 animate-pulse' />
          <div className='h-11 w-full rounded-xl bg-gray-100 animate-pulse' />
          {[...Array(6)].map((_, i) => (
            <div key={i} className='h-9 w-full rounded-xl bg-gray-50 animate-pulse' />
          ))}
        </aside>
        <div className='flex min-w-0 flex-1 flex-col overflow-hidden'>
          <header className='shrink-0 flex items-center justify-between border-b border-gray-200 bg-white px-3 sm:px-6 pb-3 pt-header-safe'>
            <div className='h-6 w-40 rounded-md bg-gray-100 animate-pulse' />
            <div className='flex items-center gap-2'>
              {[...Array(4)].map((_, i) => (
                <div key={i} className='h-9 w-9 rounded-full bg-gray-100 animate-pulse' />
              ))}
            </div>
          </header>
          <main className='flex-1 p-6'>
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
              {[...Array(4)].map((_, i) => (
                <div key={i} className='h-28 rounded-xl bg-white border border-gray-100 animate-pulse' />
              ))}
            </div>
            <div className='mt-4 h-64 rounded-xl bg-white border border-gray-100 animate-pulse' />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className='flex h-screen h-dvh bg-gray-100/50'>
      <Sidebar />

      <div className='flex min-w-0 flex-1 flex-col overflow-hidden'>
        {/* Top bar */}
        <header className='shrink-0 flex items-center justify-between border-b border-gray-200 bg-white px-3 sm:px-6 pb-3 pt-header-safe'>
          <div className='flex items-center gap-2.5 sm:gap-3 min-w-0'>
            <OptimizedLogo size='md' className='w-8 shrink-0' />
            {pageTitle && (
              <h2 className='text-base font-semibold text-gray-900 hidden sm:block truncate'>
                {pageTitle}
              </h2>
            )}
          </div>
          <div className='flex items-center gap-1.5 sm:gap-2 shrink-0'>
            <button
              type='button'
              onClick={() => setPaletteOpen(true)}
              aria-label='Open search and quick actions'
              className='hidden md:flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-400 transition-colors hover:border-gray-300 hover:bg-white hover:text-gray-600'
            >
              <Search className='h-4 w-4' aria-hidden='true' />
              <span>Search…</span>
              <kbd className='ml-2 inline-flex items-center rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-500'>
                {SHORTCUT_LABEL}
              </kbd>
            </button>
            {/* Mobile: just the icon — palette is keyboard-driven, but tap-to-open still works */}
            <button
              type='button'
              onClick={() => setPaletteOpen(true)}
              aria-label='Open search'
              className='md:hidden flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-10 sm:w-10 items-center justify-center rounded-lg hover:bg-gray-100 transition-colors'
            >
              <Search className='h-5 w-5 text-gray-600' />
            </button>
            <CurrencySwitcher />
            <MessageBell />
            <NotificationBell />
            <UserMenu />
          </div>
        </header>

        <SubscriptionGraceBanner />

        {/* Main content */}
        <main
          ref={mainContentRef}
          className='relative min-h-0 flex-1 overflow-y-auto overscroll-contain-y scroll-pb-tabbar'
        >
          <CurrencySwitchVeil />
          <Suspense fallback={<RouteTransitionLoader />}>
            <div className='mx-auto max-w-6xl px-3 sm:px-4 lg:px-6 pt-4 pb-tabbar-safe lg:py-6'>
              {children || <Outlet />}
            </div>
          </Suspense>
        </main>
      </div>

      <MobileTabBar
        moreOpen={moreNavOpen}
        onOpenQuickActions={() => {
          setMoreNavRoute(null);
          setQuickActionsRoute(currentRouteKey);
        }}
        onOpenMore={() => {
          setQuickActionsRoute(null);
          setMoreNavRoute(currentRouteKey);
        }}
      />

      <QuickActionSheet
        isOpen={quickActionsOpen}
        onClose={() => setQuickActionsRoute(null)}
      />

      <MoreNavSheet
        isOpen={moreNavOpen}
        onClose={() => setMoreNavRoute(null)}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
      <ReviewPromptModal />
      <TrialWelcomeModal
        isOpen={trialWelcomeVisible}
        onClose={() => {
          setTrialWelcomeReady(false);
          notifyTrialClosed('trialWelcome');
          // Mark as seen so it doesn't show again
          localStorage.setItem('hasSeenTrialWelcome', 'true');
        }}
        businessName={welcomeBusinessName}
        userName={user?.fullName || user?.email?.split('@')[0]}
        trigger='business_creation'
        createdAt={user?.createdAt}
      />
    </div>
  );
}
