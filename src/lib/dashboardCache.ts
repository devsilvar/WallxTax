import api from '@/lib/axios.ts';
import type {
 DashboardBundle,
 CachedBundle,
} from '@/pages/Dashboard.helpers.tsx';

/**
 * Module-level cache — one bundle of data per business. The dashboard fires
 * 5 requests in parallel on mount; caching the bundle by businessId means
 * switching businesses then switching back is instant.
 * Stale-while-revalidate: serve cached frame on mount, refetch in background
 * if older than STALE.short (30s).
 *
 * Survives navigation (Dashboard → Sales → Dashboard) but not a hard reload —
 * that's fine; the cache is a nicety, not durable state.
 */
export const dashboardCache = new Map<string, CachedBundle>();

/**
 * Monotonic token for dashboard bundle loads. A response may only be written
 * to state while its token is still the newest — this is what stops a slow
 * request belonging to a business the user has already navigated away from
 * landing on top of the current one. Module-scoped, matching the
 * sequence-guard idiom already used in credit.store.ts and business.store.ts.
 */
export let bundleSeq = 0;

export function nextBundleSeq(): number {
 bundleSeq += 1;
 return bundleSeq;
}

export function currentBundleSeq(): number {
 return bundleSeq;
}

/**
 * axios surfaces an aborted request as ERR_CANCELED. We abort in-flight
 * dashboard requests on business switch and unmount, so a cancellation is a
 * consequence of navigation — never report it to the user as a load failure.
 */
export function isCanceled(err: unknown): boolean {
 const e = err as { code?: string; name?: string } | null;
 return e?.code === 'ERR_CANCELED' || e?.name === 'CanceledError';
}

export async function fetchDashboardBundle(
 bid: string,
 _perms?: Record<string, boolean>,
 signal?: AbortSignal,
): Promise<DashboardBundle> {
 try {
 const res = await api.get(`/businesses/${bid}/tax/dashboard-bundle?months=6`, { signal });
 const bundle = res?.data?.data;
 return {
 dashboard: bundle?.dashboard ?? null,
 recentSales: bundle?.recentSales ?? [],
 recentExpenses: bundle?.recentExpenses ?? [],
 recentReports: bundle?.recentReports ?? [],
 failedSections: bundle?.failedSections ?? [],
 };
 } catch (err) {
 if (isCanceled(err)) {
 return {
 dashboard: null,
 recentSales: [],
 recentExpenses: [],
 recentReports: [],
 failedSections: [],
 };
 }
 if (import.meta.env.DEV) {
 console.error('[Dashboard] bundle request failed', err);
 }
 return {
 dashboard: null,
 recentSales: [],
 recentExpenses: [],
 recentReports: [],
 failedSections: ['tax summary', 'recent sales', 'recent expenses', 'recent reports'],
 };
 }
}
