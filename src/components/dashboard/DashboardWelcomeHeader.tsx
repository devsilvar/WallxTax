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

  return (
    <>
      <div className='animate-slide-up relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-950 p-5 sm:p-6 text-white shadow-xl shadow-purple-950/20 border border-purple-800/40'>
        {/* Ambient background glow accents */}
        <div className='absolute -right-10 -top-10 h-44 w-44 rounded-full bg-purple-500/20 blur-3xl pointer-events-none' />
        <div className='absolute left-1/3 -bottom-10 h-36 w-36 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none' />

        <div className='relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          {/* Left: Identity & Info */}
          <div className='flex items-center gap-4 min-w-0'>
            {/* Business Logo or Time-of-day avatar */}
            <div className='relative shrink-0'>
              {business.logoUrl ? (
                <div className='h-14 w-14 sm:h-16 sm:w-16 rounded-full overflow-hidden border-2 border-white/25 ring-2 ring-white/10 shadow-lg bg-white/10 flex items-center justify-center backdrop-blur-sm'>
                  <img
                    src={business.logoUrl}
                    alt={`${business.businessName} logo`}
                    className='h-full w-full object-cover'
                  />
                </div>
              ) : (
                <div className='h-14 w-14 sm:h-16 sm:w-16 rounded-full border border-white/20 bg-white/10 flex items-center justify-center backdrop-blur-sm shadow-inner'>
                  <TimeOfDayIcon
                    bucket={todBucket}
                    className='h-8 w-8 sm:h-9 sm:w-9 text-purple-200'
                  />
                </div>
              )}
            </div>

            <div className='min-w-0'>
              <p className='text-xs font-medium text-purple-200/90 flex items-center gap-1.5'>
                <span>
                  {getGreetingLabel()}
                  {userName ? `, ${userName}` : ''}
                </span>
              </p>
              <h1 className='mt-0.5 text-xl sm:text-2xl font-bold text-white tracking-tight truncate'>
                {business.businessName}
              </h1>

              {/* Meta Chips Row: Merchant ID · BVN · Tax Health */}
              <div className='mt-2.5 flex flex-wrap items-center gap-2'>
                {/* Merchant ID chip */}
                <button
                  type='button'
                  onClick={() => {
                    navigator.clipboard.writeText(
                      formatMerchantId(business.merchantId),
                    );
                    toast.success('Merchant ID copied');
                  }}
                  title='Click to copy Merchant ID'
                  className='group flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 text-xs text-white hover:bg-white/20 transition-all'
                >
                  <BadgeCheck className='h-3.5 w-3.5 text-purple-200' />
                  <span className='font-mono font-medium tabular-nums text-white'>
                    {formatMerchantId(business.merchantId)}
                  </span>
                  <Copy className='h-3 w-3 text-purple-200/70 opacity-60 group-hover:opacity-100 transition-opacity' />
                </button>

                {/* BVN display chip — owners only */}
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
                      className='group flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 text-xs text-white hover:bg-white/20 transition-all cursor-pointer'
                    >
                      <Shield className='h-3.5 w-3.5 text-emerald-300' />
                      <span className='text-purple-200 text-[11px] font-medium'>
                        BVN:
                      </span>
                      <span className='font-mono font-medium tabular-nums text-white'>
                        {maskBvn(fullBvn, bvnRevealed)}
                      </span>
                      {bvnRevealed ? (
                        <EyeOff className='h-3 w-3 text-purple-200/70 group-hover:text-white transition-colors' />
                      ) : (
                        <Eye className='h-3 w-3 text-purple-200/70 group-hover:text-white transition-colors' />
                      )}
                    </button>
                  ) : (
                    <Link
                      to='/account'
                      className='flex items-center gap-1.5 rounded-full bg-amber-400/15 backdrop-blur-md border border-amber-300/30 px-3 py-1 text-xs text-amber-200 hover:bg-amber-400/25 transition-all'
                      title='Verify your identity'
                    >
                      <Shield className='h-3.5 w-3.5 text-amber-300' />
                      <span className='font-medium text-[11px]'>
                        BVN Unverified
                      </span>
                    </Link>
                  ))}

                {/* Tax Health chip */}
                <div className='flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 text-xs text-white'>
                  <Heart className='h-3.5 w-3.5 text-pink-300' />
                  <span className='text-[11px] text-purple-200 font-medium'>
                    Tax Health:
                  </span>
                  <div className='w-14 h-1.5 rounded-full bg-white/20 overflow-hidden'>
                    <div
                      className={`h-full rounded-full ${health.bg} transition-all duration-1000`}
                      style={{ width: `${health.score}%` }}
                    />
                  </div>
                  <span className='font-bold text-white text-[11px] tabular-nums'>
                    {health.score}%
                  </span>
                </div>

                {/* Subscription Plan Badge */}
                <Link
                  to='/subscription'
                  className='flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 text-xs text-white hover:bg-white/20 transition-all hover:scale-[1.02]'
                  title={`Current Plan: ${subStatus.planName} (${subStatus.formattedCountdown})`}
                >
                  <Crown className='h-3.5 w-3.5 text-amber-300' />
                  <span className='text-[11px] text-purple-200 font-medium'>
                    Plan:
                  </span>
                  <span className='font-bold text-white text-[11px]'>
                    {subStatus.planName}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                      subStatus.isPaid
                        ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/30'
                        : subStatus.isExpired
                          ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                          : 'bg-amber-400/20 text-amber-200 border border-amber-400/30'
                    }`}
                  >
                    {subStatus.formattedCountdown}
                  </span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Actions */}
          <div className='flex items-center gap-2 self-start sm:self-auto shrink-0'>
            <Link to='/sales'>
              <button
                type='button'
                className='flex items-center gap-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/20 transition-all hover:scale-[1.02] active:scale-[0.98]'
              >
                <Plus className='h-3.5 w-3.5' /> Add Sale
              </button>
            </Link>
            <Link to='/debtors'>
              <button
                type='button'
                className='flex items-center gap-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/20 transition-all hover:scale-[1.02] active:scale-[0.98]'
              >
                <BookOpen className='h-3.5 w-3.5 text-purple-200' /> Debtors
              </button>
            </Link>
            <Link to='/tax'>
              <button
                type='button'
                className='flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-purple-950 hover:bg-purple-50 transition-all shadow-md hover:scale-[1.02] active:scale-[0.98]'
              >
                <FileText className='h-3.5 w-3.5 text-purple-700' /> Tax Reports
              </button>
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
