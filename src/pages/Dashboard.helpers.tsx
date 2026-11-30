import type {
 User,
 Business,
 TaxReport,
 SalesTransaction,
 Expense,
} from '@/types/index.ts';

// ─── Merchant ID display format ─────────────────────────────
// Stored form (DB): `PMTW` + 7 digits, e.g. `PMTW0000001`.
// User-facing form: `PMT-0000001` — shorter and delimited per product ask.
// We format on display only; the stored value stays the source of truth.
export function formatMerchantId(id: string | null | undefined): string {
 if (!id) return 'PMT-0000000';
 const digits = id.replace(/^PMTW/i, '').replace(/^PMT-?/i, '');
 return `PMT-${digits}`;
}

// ─── BVN masking helper ─────────────────────────────────────
// Shows: ••••••• 1234 when masked, full 11 digits when revealed
export function maskBvn(bvn: string | null, revealed: boolean): string {
 if (revealed && bvn) return bvn;
 if (bvn) return `•••••••${bvn.slice(-4)}`;
 return '•••••••••••';
}

// ─── Types ──────────────────────────────────────────────────

export interface DashboardData {
 currentMonth: TaxReport | null;
 trends: TrendItem[];
 lifetime: {
 totalSales: number;
 totalExpenses: number;
 totalTaxPayable: number;
 reportsCount: number;
 };
 unpaidCount: number;
 taxConfig: {
 currentRate: number;
 currency: string;
 authority: string;
 vatChargeable?: boolean;
 vatExempt?: boolean;
 vatReason?: string | null;
 source?: 'PROFILE' | 'DEFAULT';
 };
}

export interface TrendItem {
 taxMonth: string;
 totalSales: number;
 totalExpenses: number;
 grossProfit: number;
 taxPayable: number;
 taxRate: number;
 profitMargin: number;
 paymentStatus: string;
 isFinalized: boolean;
 isLocked: boolean;
}

export interface DashboardBundle {
 dashboard: DashboardData | null;
 recentSales: SalesTransaction[];
 recentExpenses: Expense[];
 recentReports: TaxReport[];
 /**
 * Labels for sections this user's role is allowed to read but whose request
 * failed. A non-empty list means the numbers on screen are incomplete and
 * must not be presented as a real balance.
 */
 failedSections: string[];
}

export interface CachedBundle {
 data: DashboardBundle;
 fetchedAt: number;
}

// ─── Helpers ────────────────────────────────────────────────

export function formatDate(dateStr: string): string {
 return new Date(dateStr).toLocaleDateString('en-NG', {
 day: 'numeric',
 month: 'short',
 year: 'numeric',
 });
}

export function formatMonth(dateStr: string): string {
 return new Date(dateStr).toLocaleDateString('en-NG', {
 month: 'short',
 year: 'numeric',
 });
}

export function getCreditDueStatus(dueDateStr: string, status: string) {
 if (status === 'paid') {
 return {
 label: 'Settled',
 color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
 };
 }
 if (status === 'written_off') {
 return {
 label: 'Written Off',
 color: 'text-gray-600 bg-gray-100 border-gray-200',
 };
 }

 const now = new Date();
 now.setHours(0, 0, 0, 0);
 const due = new Date(dueDateStr);
 due.setHours(0, 0, 0, 0);

 const diffTime = due.getTime() - now.getTime();
 const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

 if (diffDays < 0) {
 const overdueDays = Math.abs(diffDays);
 return {
 label: `${overdueDays}d overdue`,
 color: 'text-rose-700 bg-rose-50 border-rose-200 font-semibold',
 };
 }
 if (diffDays === 0) {
 return {
 label: 'Due today',
 color: 'text-amber-700 bg-amber-50 border-amber-200 font-semibold',
 };
 }
 return {
 label: `Due in ${diffDays}d`,
 color: 'text-gray-700 bg-gray-50 border-gray-200',
 };
}

export function statusDot(status: string, onDark = false) {
 const colorMap: Record<string, string> = {
 pending: 'bg-amber-400',
 processing: 'bg-blue-400',
 completed: 'bg-emerald-400',
 failed: 'bg-red-400',
 confirmed: 'bg-emerald-400',
 reversed: 'bg-red-400',
 };
 const labelMap: Record<string, string> = {
 pending: onDark
 ? 'text-amber-200 bg-amber-400/20 border-amber-300/30'
 : 'text-amber-600 bg-amber-50 border-amber-100',
 processing: onDark
 ? 'text-blue-200 bg-blue-400/20 border-blue-300/30'
 : 'text-blue-600 bg-blue-50 border-blue-100',
 completed: onDark
 ? 'text-emerald-200 bg-emerald-400/20 border-emerald-300/30'
 : 'text-emerald-600 bg-emerald-50 border-emerald-100',
 failed: onDark
 ? 'text-rose-200 bg-rose-400/20 border-rose-300/30'
 : 'text-red-600 bg-red-50 border-red-100',
 confirmed: onDark
 ? 'text-emerald-200 bg-emerald-400/20 border-emerald-300/30'
 : 'text-emerald-600 bg-emerald-50 border-emerald-100',
 reversed: onDark
 ? 'text-rose-200 bg-rose-400/20 border-rose-300/30'
 : 'text-red-600 bg-red-50 border-red-100',
 };
 return (
 <span
 className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${labelMap[status] || (onDark ? 'text-white/90 bg-white/10 border-white/15' : 'text-gray-500 bg-gray-50 border-gray-100')}`}
 >
 <span
 className={`h-1.5 w-1.5 rounded-full animate-pulse-soft ${colorMap[status] || 'bg-gray-400'}`}
 />
 {status}
 </span>
 );
}

// Time-of-day icon. We render a small inline SVG instead of an emoji so the
// glyph is consistent across OS/browsers (emoji fonts vary wildly) and we can
// theme it to the gradient banner. Five buckets: pre-dawn, sunrise, midday,
// golden hour, night.
export type TimeBucket = 'predawn' | 'sunrise' | 'midday' | 'sunset' | 'night';

export function getTimeBucket(hour: number): TimeBucket {
 if (hour < 5) return 'night';
 if (hour < 8) return 'sunrise';
 if (hour < 16) return 'midday';
 if (hour < 20) return 'sunset';
 return 'night';
}

export function TimeOfDayIcon({
 bucket,
 className = 'h-7 w-7',
}: {
 bucket: TimeBucket;
 className?: string;
}) {
 // Two-stop radial gradient that varies by bucket. The orb sits on a thin
 // horizon line for sunrise / sunset, suspended for midday and night.
 const orbStops: Record<TimeBucket, [string, string]> = {
 predawn: ['#FDE68A', '#F59E0B'],
 sunrise: ['#FCD34D', '#F97316'],
 midday: ['#FEF3C7', '#FBBF24'],
 sunset: ['#FCA5A5', '#EF4444'],
 night: ['#E0E7FF', '#A78BFA'],
 };
 const [stop1, stop2] = orbStops[bucket];
 const gradId = `tod-${bucket}`;

 // Horizon visible only for sunrise / sunset.
 const showHorizon = bucket === 'sunrise' || bucket === 'sunset';
 // Stars only at night.
 const showStars = bucket === 'night';
 // Crescent cutout transforms the orb into a moon at night.
 const isMoon = bucket === 'night';

 return (
 <svg
 viewBox='0 0 32 32'
 fill='none'
 xmlns='http://www.w3.org/2000/svg'
 aria-hidden='true'
 className={className}
 >
 <defs>
 <radialGradient id={gradId} cx='50%' cy='50%' r='50%'>
 <stop offset='0%' stopColor={stop1} />
 <stop offset='100%' stopColor={stop2} />
 </radialGradient>
 {/* Soft outer halo */}
 <radialGradient id={`${gradId}-halo`} cx='50%' cy='50%' r='50%'>
 <stop offset='0%' stopColor={stop2} stopOpacity='0.35' />
 <stop offset='100%' stopColor={stop2} stopOpacity='0' />
 </radialGradient>
 </defs>

 {/* Halo glow */}
 <circle
 cx='16'
 cy={showHorizon ? 18 : 15}
 r='13'
 fill={`url(#${gradId}-halo)`}
 />

 {/* Sun rays — only for sunrise and midday */}
 {(bucket === 'sunrise' || bucket === 'midday') && (
 <g
 stroke={stop2}
 strokeWidth='1.25'
 strokeLinecap='round'
 opacity={bucket === 'midday' ? 0.85 : 0.7}
 >
 <line x1='16' y1='3' x2='16' y2='6' />
 <line
 x1='16'
 y1={bucket === 'midday' ? '24' : '22'}
 x2='16'
 y2={bucket === 'midday' ? '27' : '24'}
 />
 <line x1='3' y1='16' x2='6' y2='16' />
 <line x1='26' y1='16' x2='29' y2='16' />
 <line x1='6.5' y1='6.5' x2='8.5' y2='8.5' />
 <line x1='23.5' y1='6.5' x2='25.5' y2='8.5' />
 <line x1='6.5' y1='25.5' x2='8.5' y2='23.5' />
 <line x1='23.5' y1='25.5' x2='25.5' y2='23.5' />
 </g>
 )}

 {/* The orb itself — sun, or moon with a crescent cutout for night */}
 {isMoon ? (
 <g>
 {/* Moon body */}
 <circle cx='16' cy='15' r='7' fill={`url(#${gradId})`} />
 {/* Crescent: a smaller circle in the banner color "bites" out the right side */}
 <circle cx='19' cy='13' r='6' fill='#1e3a8a' />
 {/* A few stars sprinkled in the corners */}
 <g fill='#FEF9C3'>
 <circle cx='6' cy='6' r='0.9' />
 <circle cx='26' cy='9' r='0.7' />
 <circle cx='9' cy='11' r='0.55' />
 <circle cx='24' cy='22' r='0.6' />
 </g>
 </g>
 ) : (
 <circle
 cx='16'
 cy={showHorizon ? 16 : 15}
 r={bucket === 'midday' ? 7 : 6.25}
 fill={`url(#${gradId})`}
 />
 )}

 {/* Horizon line for sunrise / sunset — sun is partially submerged */}
 {showHorizon && (
 <g>
 <rect
 x='0'
 y='22'
 width='32'
 height='10'
 fill='#1e3a8a'
 opacity='0.0'
 />
 <line
 x1='3'
 y1='22'
 x2='29'
 y2='22'
 stroke={stop2}
 strokeOpacity='0.5'
 strokeWidth='1'
 strokeLinecap='round'
 strokeDasharray='2 2'
 />
 </g>
 )}

 {/* Stars duplicate for non-moon night case (kept above for moon) */}
 {showStars && !isMoon && (
 <g fill='#FEF9C3'>
 <circle cx='5' cy='6' r='0.8' />
 <circle cx='27' cy='10' r='0.6' />
 </g>
 )}
 </svg>
 );
}

export function getGreetingLabel(): string {
 const hour = new Date().getHours();
 const bucket = getTimeBucket(hour);
 if (bucket === 'sunrise' || bucket === 'midday')
 return hour < 12 ? 'Good morning' : 'Good afternoon';
 if (bucket === 'sunset') return 'Good evening';
 return hour < 5 ? 'Working late' : 'Good evening';
}

export function resolveGreetingName(
 user: User | null | undefined,
 activeBusiness: Business | null | undefined,
): string {
 const userFirst = user?.fullName?.trim().split(/\s+/)[0];
 if (userFirst) return userFirst;

 const isOwner = Boolean(
 user?.id && activeBusiness?.userId && user.id === activeBusiness.userId,
 );
 if (isOwner && activeBusiness?.ownerName) {
 const ownerFirst = activeBusiness.ownerName.trim().split(/\s+/)[0];
 if (ownerFirst) return ownerFirst;
 }

 return '';
}

export function getHealthScore(
 lt: DashboardData['lifetime'] | undefined,
 unpaidCount: number,
): { score: number; label: string; color: string; bg: string } {
 if (!lt || (lt.reportsCount === 0 && lt.totalSales === 0)) {
 return {
 score: 0,
 label: 'Getting started',
 color: 'text-gray-400',
 bg: 'bg-white/30',
 };
 }

 let score = 0;

 // Active sales recording: +30%
 if (lt.totalSales > 0) {
 score += 30;
 }

 // Active monthly tax reports filed: +30%
 if (lt.reportsCount > 0) {
 score += 30;

 // Up-to-date tax payments: +40%
 if (unpaidCount === 0) {
 score += 40;
 } else {
 score += Math.max(0, 40 - unpaidCount * 15);
 }
 }

 score = Math.max(0, Math.min(100, Math.round(score)));

 if (score >= 80)
 return {
 score,
 label: 'Excellent',
 color: 'text-emerald-600',
 bg: 'bg-emerald-400',
 };
 if (score >= 60)
 return { score, label: 'Good', color: 'text-blue-600', bg: 'bg-blue-400' };
 if (score >= 40)
 return {
 score,
 label: 'Fair',
 color: 'text-amber-600',
 bg: 'bg-amber-400',
 };
 if (score > 0)
 return {
 score,
 label: 'Needs attention',
 color: 'text-red-500',
 bg: 'bg-red-400',
 };

 return {
 score: 0,
 label: 'Getting started',
 color: 'text-gray-400',
 bg: 'bg-white/30',
 };
}
