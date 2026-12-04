/**
 * useSubscriptionStatus Hook — WallXERP
 *
 * Provides real-time subscription lifecycle state for the authenticated user,
 * including trial progress, 2-day read-only grace period, and feature access.
 *
 * @author WallX Engineering Team
 */

import { useMemo, useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';

export type SubscriptionTier = 'free' | 'starter' | 'business' | 'scale';

export interface SubscriptionStatus {
  tier: SubscriptionTier;
  planName: string;
  isPaid: boolean;
  isTrial: boolean;
  hasAccess: boolean;
  isReadOnlyGrace: boolean;
  isExpired: boolean;
  canWrite: boolean;
  expiresAt: Date | null;
  daysRemaining: number;
  graceHoursRemaining: number;
  formattedCountdown: string;
  isInherited: boolean;
  ownerName: string | null;
  ownerEmail: string | null;
}

const TIER_DISPLAY_NAMES: Record<SubscriptionTier, string> = {
  free: 'Free Trial',
  starter: 'Starter',
  business: 'Business',
  scale: 'Scale-Up',
};

/**
 * Legacy tier spellings that must resolve to a catalog key. `scale_up` was
 * written by an earlier admin override path; treating it as unknown would
 * render the subscriber as a free trial.
 */
const TIER_ALIASES: Record<string, SubscriptionTier> = {
  scale_up: 'scale',
  scaleup: 'scale',
  free_trial: 'free',
  trial: 'free',
  // Billing-cycle words written by legacy signup/approval paths must resolve to
  // a real tier — otherwise the dashboard renders a paying user as "Free Trial".
  monthly: 'starter',
  quarterly: 'business',
  annual: 'scale',
  yearly: 'scale',
};

const CANONICAL_TIERS: SubscriptionTier[] = ['free', 'starter', 'business', 'scale'];

/** Reduce any stored tier string (including legacy aliases) to a catalog key.
 *  Sole tier normalizer in the app — do not re-derive this elsewhere. */
export function canonicalTier(raw: string | null | undefined): SubscriptionTier {
  const normalized = (raw || 'free').toLowerCase().trim();
  const aliased = TIER_ALIASES[normalized] ?? normalized;
  return CANONICAL_TIERS.includes(aliased as SubscriptionTier)
    ? (aliased as SubscriptionTier)
    : 'free';
}

import { TRIAL_DAYS, GRACE_DAYS } from '@/config/subscription';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_HOUR = 60 * 60 * 1000;
const FETCH_COOLDOWN_MS = 30_000;

let inFlightFetchMe: Promise<unknown> | null = null;
let lastFetchMeAt = 0;
let lastFetchedUserId: string | null = null;
let lastFetchMeFn: unknown = null;

const tickSubscribers = new Set<() => void>();
let sharedTimerId: ReturnType<typeof setInterval> | null = null;
let sharedListenersAttached = false;

function triggerSharedFetchMe(): void {
  const { user, fetchMe } = useAuthStore.getState();
  if (!user || typeof fetchMe !== 'function') return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

  const now = Date.now();
  const sameContext = lastFetchedUserId === user.id && lastFetchMeFn === fetchMe;
  if (sameContext && (inFlightFetchMe || now - lastFetchMeAt < FETCH_COOLDOWN_MS)) {
    return;
  }

  lastFetchedUserId = user.id;
  lastFetchMeFn = fetchMe;
  lastFetchMeAt = now;

  try {
    const promise = Promise.resolve(fetchMe());
    inFlightFetchMe = promise;
    void promise.finally(() => {
      if (inFlightFetchMe === promise) {
        inFlightFetchMe = null;
      }
    });
  } catch {
    inFlightFetchMe = null;
  }
}

function subscribeSharedSubscriptionClock(onTick: () => void): () => void {
  tickSubscribers.add(onTick);

  if (sharedTimerId === null) {
    sharedTimerId = setInterval(() => {
      // Re-pull the user on the same tick so an admin activation (or expiry)
      // reaches an already-open dashboard without a manual reload. The shared
      // fetch is cooldown-guarded, so this is at most one request per 30s.
      triggerSharedFetchMe();
      tickSubscribers.forEach((cb) => cb());
    }, 60_000);
  }

  if (!sharedListenersAttached && typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('focus', triggerSharedFetchMe);
    document.addEventListener('visibilitychange', triggerSharedFetchMe);
    sharedListenersAttached = true;
  }

  return () => {
    tickSubscribers.delete(onTick);
    if (tickSubscribers.size === 0) {
      if (sharedTimerId !== null) {
        clearInterval(sharedTimerId);
        sharedTimerId = null;
      }
      if (sharedListenersAttached && typeof window !== 'undefined' && typeof document !== 'undefined') {
        window.removeEventListener('focus', triggerSharedFetchMe);
        document.removeEventListener('visibilitychange', triggerSharedFetchMe);
        sharedListenersAttached = false;
      }
    }
  };
}

export function useSubscriptionStatus(): SubscriptionStatus {
  const user = useAuthStore((s) => s.user);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (user) {
      triggerSharedFetchMe();
    }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return subscribeSharedSubscriptionClock(() => setTick((t) => t + 1));
  }, []);

  return useMemo(() => {
    if (!user) {
      return {
        tier: 'free',
        planName: 'Free Trial',
        isPaid: false,
        isTrial: true,
        hasAccess: true,
        isReadOnlyGrace: false,
        isExpired: false,
        canWrite: true,
        expiresAt: null,
        daysRemaining: 60,
        graceHoursRemaining: 0,
        formattedCountdown: '60 Days Left',
        isInherited: false,
        ownerName: null,
        ownerEmail: null,
      };
    }

    // Admin users bypass all subscription checks - unlimited access
    if (user.role === 'admin') {
      return {
        tier: 'free' as SubscriptionTier, // Use 'free' as the tier type
        planName: 'System Administrator',
        isPaid: true,
        isTrial: false,
        hasAccess: true,
        isReadOnlyGrace: false,
        isExpired: false,
        canWrite: true,
        expiresAt: null,
        daysRemaining: 999,
        graceHoursRemaining: 0,
        formattedCountdown: 'Active',
        isInherited: false,
        ownerName: null,
        ownerEmail: null,
      };
    }

    const isInherited = Boolean(user.isSubscriptionInherited);
    const ownerName = user.subscriptionOwner?.name || null;
    const ownerEmail = user.subscriptionOwner?.email || null;

    const tier = canonicalTier(user.subscriptionTier);

    const isPaid = tier !== 'free';
    const planName = TIER_DISPLAY_NAMES[tier] || 'Free Trial';
    const now = new Date();
    const graceMs = GRACE_DAYS * MS_PER_DAY;

    // 1. Paid Tiers
    if (isPaid) {
      if (!user.subscriptionExpiresAt) {
        // Grandfathered / indefinite paid plan
        return {
          tier,
          planName,
          isPaid: true,
          isTrial: false,
          hasAccess: true,
          isReadOnlyGrace: false,
          isExpired: false,
          canWrite: true,
          expiresAt: null,
          daysRemaining: 999,
          graceHoursRemaining: 0,
          formattedCountdown: 'Active',
          isInherited,
          ownerName,
          ownerEmail,
        };
      }

      const expiresAt = new Date(user.subscriptionExpiresAt);
      const remainingMs = expiresAt.getTime() - now.getTime();

      if (remainingMs > 0) {
        const days = Math.ceil(remainingMs / MS_PER_DAY);
        return {
          tier,
          planName,
          isPaid: true,
          isTrial: false,
          hasAccess: true,
          isReadOnlyGrace: false,
          isExpired: false,
          canWrite: true,
          expiresAt,
          daysRemaining: days,
          graceHoursRemaining: 0,
          formattedCountdown: days === 1 ? '1 day left' : `${days} days left`,
          isInherited,
          ownerName,
          ownerEmail,
        };
      }

      // Past paid expiry — check grace window
      const graceRemainingMs = expiresAt.getTime() + graceMs - now.getTime();
      if (graceRemainingMs > 0) {
        const hours = Math.ceil(graceRemainingMs / MS_PER_HOUR);
        return {
          tier,
          planName,
          isPaid: true,
          isTrial: false,
          hasAccess: true,
          isReadOnlyGrace: true,
          isExpired: true,
          canWrite: false,
          expiresAt,
          daysRemaining: 0,
          graceHoursRemaining: hours,
          formattedCountdown: `Grace period (${hours}h left)`,
          isInherited,
          ownerName,
          ownerEmail,
        };
      }

      // Fully expired paid plan
      return {
        tier,
        planName,
        isPaid: true,
        isTrial: false,
        hasAccess: false,
        isReadOnlyGrace: false,
        isExpired: true,
        canWrite: false,
        expiresAt,
        daysRemaining: 0,
        graceHoursRemaining: 0,
        formattedCountdown: 'Expired',
        isInherited,
        ownerName,
        ownerEmail,
      };
    }

    // 2. Free Trial Tier — inherited staff must mirror the Owner's clock.
    // Using the staff's own `createdAt + TRIAL_DAYS` would resurrect a fresh 60-day
    // trial and hide the Owner's remaining 22 days (reported bug). For
    // isInherited we derive from subscriptionCreatedAt (Owner's createdAt)
    // and mirror the backend's max(stored, derived) bump logic.
    let trialEndsAt: Date;
    if (isInherited) {
      const ownerCreatedRaw = (user as any).subscriptionCreatedAt as string | undefined;
      if (user.trialEndsAt) {
        const stored = new Date(user.trialEndsAt);
        if (ownerCreatedRaw) {
          const derived = new Date(new Date(ownerCreatedRaw).getTime() + TRIAL_DAYS * MS_PER_DAY);
          trialEndsAt = stored.getTime() > derived.getTime() ? stored : derived;
        } else {
          trialEndsAt = stored;
        }
      } else if (ownerCreatedRaw) {
        trialEndsAt = new Date(new Date(ownerCreatedRaw).getTime() + TRIAL_DAYS * MS_PER_DAY);
      } else {
        // Defensive: server should have sent subscriptionCreatedAt for inherited
        // users — fall back to stored trialEndsAt rather than staff createdAt.
        trialEndsAt = new Date(user.trialEndsAt as string);
      }
    } else if (user.trialEndsAt) {
      const stored = new Date(user.trialEndsAt);
      const derived = new Date(new Date(user.createdAt || now).getTime() + TRIAL_DAYS * MS_PER_DAY);
      trialEndsAt = stored.getTime() > derived.getTime() ? stored : derived;
    } else {
      const created = new Date(user.createdAt || now);
      trialEndsAt = new Date(created.getTime() + TRIAL_DAYS * MS_PER_DAY);
    }

    const trialRemainingMs = trialEndsAt.getTime() - now.getTime();

    if (trialRemainingMs > 0) {
      const days = Math.ceil(trialRemainingMs / MS_PER_DAY);
      return {
        tier: 'free',
        planName: 'Free Trial',
        isPaid: false,
        isTrial: true,
        hasAccess: true,
        isReadOnlyGrace: false,
        isExpired: false,
        canWrite: true,
        expiresAt: trialEndsAt,
        daysRemaining: days,
        graceHoursRemaining: 0,
        formattedCountdown: days === 1 ? '1 day left' : `${days} days left`,
        isInherited,
        ownerName,
        ownerEmail,
      };
    }

    // Past trial — check 2-day read-only grace period
    const graceRemainingMs = trialEndsAt.getTime() + graceMs - now.getTime();
    if (graceRemainingMs > 0) {
      const hours = Math.ceil(graceRemainingMs / MS_PER_HOUR);
      return {
        tier: 'free',
        planName: 'Free Trial',
        isPaid: false,
        isTrial: true,
        hasAccess: true,
        isReadOnlyGrace: true,
        isExpired: true,
        canWrite: false,
        expiresAt: trialEndsAt,
        daysRemaining: 0,
        graceHoursRemaining: hours,
        formattedCountdown: `Grace period (${hours}h left)`,
        isInherited,
        ownerName,
        ownerEmail,
      };
    }

    // Completely expired
    return {
      tier: 'free',
      planName: 'Free Trial',
      isPaid: false,
      isTrial: true,
      hasAccess: false,
      isReadOnlyGrace: false,
      isExpired: true,
      canWrite: false,
      expiresAt: trialEndsAt,
      daysRemaining: 0,
      graceHoursRemaining: 0,
      formattedCountdown: 'Expired',
      isInherited,
      ownerName,
      ownerEmail,
    };
  }, [user]);
}
