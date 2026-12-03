import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Plus,
  FileText,
  Copy,
  BadgeCheck,
  Eye,
  EyeOff,
  Shield,
  BookOpen,
  Crown,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PinModal from '@/components/PinModal.tsx';
import api from '@/lib/axios.ts';
import {
  formatMerchantId,
  maskBvn,
  TimeOfDayIcon,
  getGreetingLabel,
  getHealthScore,
  type TimeBucket,
} from '@/pages/Dashboard.helpers.tsx';
import type { useSubscriptionStatus } from '@/hooks/useSubscriptionStatus';
import type { Business, User } from '@/types/index.ts';

interface DashboardWelcomeHeaderProps {
  business: Business;
  user: User | null;
  userName: string | null;
  health: ReturnType<typeof getHealthScore>;
  subStatus: ReturnType<typeof useSubscriptionStatus>;
  isOwnerAccount: boolean;
  todBucket: TimeBucket;
}

export function DashboardWelcomeHeader({
  business,
  user,
  userName,
  health,
  subStatus,
  isOwnerAccount,
  todBucket,
}: DashboardWelcomeHeaderProps) {
  // BVN reveal state (PIN-authenticated, in-memory session only)
  const [showPinModal, setShowPinModal] = useState(false);
  const [bvnRevealed, setBvnRevealed] = useState(false);
  const [fullBvn, setFullBvn] = useState<string | null>(null);
  const [revealingBvn, setRevealingBvn] = useState(false);

  const handleRevealBvn = async (stepUpToken: string) => {
    setRevealingBvn(true);
    try {
      const res = await api.post<{ success: boolean; data: { bvn: string } }>(
        '/auth/reveal-bvn',
        {
          stepUpToken,
        },
      );
      if (res.data.success && res.data.data?.bvn) {
        setFullBvn(res.data.data.bvn);
        setBvnRevealed(true);
        toast.success('BVN revealed');
      }
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { data?: { error?: { message?: string } } };
      };
      toast.error(
        apiErr?.response?.data?.error?.message || 'Failed to reveal BVN',
      );
    } finally {
      setRevealingBvn(false);
    }
  };

  const handleToggleBvn = () => {
    if (bvnRevealed) {
      setBvnRevealed(false);
    } else if (fullBvn) {
      setBvnRevealed(true);
    } else {
      setShowPinModal(true);
    }
  };

  const countdownToneClass = subStatus.isPaid
    ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/30'
    : subStatus.isExpired
      ? 'bg-rose-500/25 text-rose-100 border border-rose-300/30'
      : 'bg-amber-400/20 text-amber-100 border border-amber-300/30';

  return (
    <>
      <div className='animate-slide-up relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-900 via-indigo-950 to-purple-950 p-4 sm:p-6 text-white shadow-lg shadow-purple-950/20 border border-white/10'>
        {/* Subtle ambient accent */}
        <div className='pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-purple-400/15 blur-3xl' />
        <div className='pointer-events-none absolute left-1/3 -bottom-12 h-36 w-36 rounded-full bg-indigo-400/15 blur-2xl' />

        <div className='relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
          {/* Identity & Metadata */}
          <div className='min-w-0 flex-1 space-y-3.5 sm:space-y-3'>
            <div className='flex items-center gap-3 sm:gap-4 min-w-0'>
              {/* Business Logo or Time-of-day crest */}
              <div className='relative shrink-0'>
                {business.logoUrl ? (
                  <div className='h-12 w-12 sm:h-14 sm:w-14 rounded-full overflow-hidden border border-white/25 ring-2 ring-white/10 shadow-md bg-white/10 flex items-center justify-center backdrop-blur-sm'>
                    <img
                      src={business.logoUrl}
                      alt={`${business.businessName} logo`}
                      className='h-full w-full object-cover'
                    />
                  </div>
                ) : (
                  <div className='h-12 w-12 sm:h-14 sm:w-14 rounded-full border border-white/20 bg-white/10 flex items-center justify-center backdrop-blur-sm shadow-inner'>
                    <TimeOfDayIcon
                      bucket={todBucket}
                      className='h-7 w-7 sm:h-8 sm:w-8 text-purple-200'
                    />
                  </div>
                )}
              </div>

              <div className='min-w-0 flex-1'>
                <p className='text-xs font-medium text-purple-200 truncate'>
                  {getGreetingLabel()}
                  {userName ? `, ${userName}` : ''}
                </p>
                <h1 className='mt-0.5 text-xl sm:text-2xl font-bold text-white tracking-tight truncate'>
                  {business.businessName}
                </h1>
              </div>
            </div>

            {/* Structured Bento on <sm, compact inline pills on sm+ */}
            <div className='grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center'>
              <div
                className={`grid gap-2 sm:contents ${
                  isOwnerAccount ? 'grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {/* Merchant ID tile / chip */}
                <button
                  type='button'
                  onClick={() => {
                    navigator.clipboard.writeText(
                      formatMerchantId(business.merchantId),
                    );
                    toast.success('Merchant ID copied');
                  }}
                  title='Click to copy Merchant ID'
                  className='group min-h-[44px] sm:min-h-0 flex items-center justify-between sm:justify-start gap-2 sm:gap-1.5 rounded-xl sm:rounded-full bg-white/[0.09] backdrop-blur-md border border-white/15 px-3 py-2 sm:py-1 text-left text-xs text-white hover:bg-white/[0.16] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80'
                >
                  <div className='min-w-0 sm:flex sm:items-center sm:gap-1.5'>
                    <span className='block text-[10px] font-medium uppercase tracking-wider text-purple-200 sm:hidden'>
                      Merchant ID
                    </span>
                    <div className='flex items-center gap-1.5'>
                      <BadgeCheck className='hidden sm:block h-3.5 w-3.5 shrink-0 text-purple-200' />
                      <span className='font-mono text-xs font-semibold tabular-nums text-white truncate'>
                        {formatMerchantId(business.merchantId)}
                      </span>
                    </div>
                  </div>
                  <Copy className='h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0 text-purple-200 opacity-80 group-hover:opacity-100 transition-opacity' />
                </button>

                {/* BVN display tile / chip — owners only */}
                {isOwnerAccount &&
                  (user?.bvnVerifiedAt ? (
                    <button
                      type='button'
                      onClick={handleToggleBvn}
                      disabled={revealingBvn}
                      title={
                        bvnRevealed
                          ? 'Click to hide BVN'
                          : 'Click to reveal BVN (PIN required)'
                      }
                      className='group min-h-[44px] sm:min-h-0 flex items-center justify-between sm:justify-start gap-2 sm:gap-1.5 rounded-xl sm:rounded-full bg-white/[0.09] backdrop-blur-md border border-white/15 px-3 py-2 sm:py-1 text-left text-xs text-white hover:bg-white/[0.16] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80'
                    >
                      <div className='min-w-0 sm:flex sm:items-center sm:gap-1.5'>
                        <div className='flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-purple-200 sm:text-[11px] sm:normal-case sm:tracking-normal'>
                          <Shield className='h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-emerald-300' />
                          <span>
                            BVN<span className='hidden sm:inline'>:</span>
                          </span>
                        </div>
                        <span className='block font-mono text-xs font-semibold tabular-nums text-white truncate'>
                          {maskBvn(fullBvn, bvnRevealed)}
                        </span>
                      </div>
                      {bvnRevealed ? (
                        <EyeOff className='h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0 text-purple-200 group-hover:text-white transition-colors' />
                      ) : (
                        <Eye className='h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0 text-purple-200 group-hover:text-white transition-colors' />
                      )}
                    </button>
                  ) : (
                    <Link
                      to='/account'
                      className='min-h-[44px] sm:min-h-0 flex items-center justify-between sm:justify-start gap-2 sm:gap-1.5 rounded-xl sm:rounded-full bg-amber-400/15 backdrop-blur-md border border-amber-300/30 px-3 py-2 sm:py-1 text-left text-xs text-amber-100 hover:bg-amber-400/25 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200'
                      title='Verify your identity'
                    >
                      <div className='min-w-0 sm:flex sm:items-center sm:gap-1.5'>
                        <span className='block text-[10px] font-medium uppercase tracking-wider text-amber-200 sm:hidden'>
                          Identity
                        </span>
                        <div className='flex items-center gap-1.5'>
                          <Shield className='h-3.5 w-3.5 shrink-0 text-amber-300' />
                          <span className='font-semibold text-xs sm:text-[11px] truncate'>
                            BVN Unverified
                          </span>
                        </div>
                      </div>
                      <ChevronRight className='h-3.5 w-3.5 shrink-0 text-amber-200 sm:hidden' />
                    </Link>
                  ))}
              </div>

              {/* Tax Health + Plan card on <sm, unwrapped pills on sm+ */}
              <div className='rounded-xl bg-white/[0.09] backdrop-blur-md border border-white/15 p-3 space-y-2.5 sm:contents sm:p-0 sm:space-y-0'>
                {/* Tax Health */}
                <div className='flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2 sm:rounded-full sm:bg-white/10 sm:backdrop-blur-md sm:border sm:border-white/15 sm:px-3 sm:py-1 text-xs text-white'>
                  <div className='flex items-center justify-between gap-2 sm:contents'>
                    <div className='flex items-center gap-1.5'>
                      <Heart className='h-3.5 w-3.5 shrink-0 text-pink-300' />
                      <span className='text-xs sm:text-[11px] font-medium text-purple-100 sm:text-purple-200'>
                        Tax Health<span className='hidden sm:inline'>:</span>
                      </span>
                      <span className='rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-purple-100 sm:hidden'>
                        {health.label}
                      </span>
                    </div>
                    <span className='font-bold text-white text-xs sm:text-[11px] tabular-nums sm:order-3'>
                      {health.score}%
                    </span>
                  </div>
                  <div className='h-2 sm:h-1.5 w-full sm:w-14 rounded-full bg-white/15 sm:bg-white/20 overflow-hidden sm:order-2'>
                    <div
                      className={`h-full rounded-full ${health.bg} transition-all duration-1000`}
                      style={{ width: `${health.score}%` }}
                    />
                  </div>
                </div>

                {/* Subscription Plan */}
                <Link
                  to='/subscription'
                  className='flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 min-h-[36px] text-xs text-white hover:opacity-95 sm:min-h-0 sm:justify-start sm:gap-1.5 sm:rounded-full sm:bg-white/10 sm:backdrop-blur-md sm:border sm:border-white/15 sm:px-3 sm:py-1 sm:hover:bg-white/20 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80'
                  title={`Current Plan: ${subStatus.planName} (${subStatus.formattedCountdown})`}
                >
                  <div className='flex items-center gap-1.5 min-w-0'>
                    <Crown className='h-3.5 w-3.5 shrink-0 text-amber-300' />
                    <span className='text-xs sm:text-[11px] text-purple-200 font-medium'>
                      Plan:
                    </span>
                    <span className='font-bold text-white text-xs sm:text-[11px] truncate'>
                      {subStatus.planName}
                    </span>
                  </div>
                  <div className='flex items-center gap-1.5 shrink-0'>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] sm:rounded sm:px-1.5 sm:text-[9px] font-semibold uppercase tracking-wider ${countdownToneClass}`}
                    >
                      {subStatus.formattedCountdown}
                    </span>
                    <ChevronRight className='h-3.5 w-3.5 text-purple-200 sm:hidden' />
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Actions (desktop & tablet; small screens use the bottom circle + Quick Actions sheet) */}
          <div className='hidden sm:flex sm:flex-wrap sm:items-center gap-2 lg:shrink-0'>
            <Link
              to='/sales'
              className='flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.12] backdrop-blur-md border border-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80'
            >
              <Plus className='h-3.5 w-3.5 shrink-0' /> Add Sale
            </Link>
            <Link
              to='/debtors'
              className='flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.12] backdrop-blur-md border border-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80'
            >
              <BookOpen className='h-3.5 w-3.5 shrink-0 text-purple-200' /> Debtors
            </Link>
            <Link
              to='/tax'
              className='flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-purple-950 hover:bg-purple-50 transition-all shadow-sm active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80'
            >
              <FileText className='h-3.5 w-3.5 shrink-0 text-purple-700' /> Tax Reports
            </Link>
          </div>
        </div>
      </div>

      {/* ── BVN Reveal PIN Modal ───────────────────────── */}
      <PinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={handleRevealBvn}
        title='Reveal BVN'
        subtitle='Enter your 4-digit transaction PIN to view your full BVN.'
      />
    </>
  );
}
