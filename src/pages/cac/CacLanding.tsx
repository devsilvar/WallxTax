import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Clock, Search, ShieldCheck } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { formatDate, formatNgn } from '@/lib/format.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacStatusBadge from '@/components/cac/CacStatusBadge.tsx';
import {
  CAC_STATUS_META,
  countCompletedWizardSteps,
  getNextRouteForApplication,
} from '@/components/cac/cacData.ts';

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Free Name Check',
    detail: 'About 2 minutes — see if your name is clear',
  },
  {
    step: '02',
    title: 'One-Time Fee',
    detail: 'Holds your chosen business name safely',
  },
  {
    step: '03',
    title: 'Simple Form',
    detail: 'Your details and 3 quick phone photos',
  },
  {
    step: '04',
    title: 'Certificate Ready',
    detail: 'Specialist check & digital certificate',
  },
] as const;

export default function CacLanding() {
  const navigate = useNavigate();

  const config = useCacStore((s) => s.config);
  const applications = useCacStore((s) => s.applications);
  const listLoading = useCacStore((s) => s.listLoading);
  const listError = useCacStore((s) => s.listError);
  const fetchApplications = useCacStore((s) => s.fetchApplications);
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);

  const feeAmount = config?.feeAmount ?? 35000;
  const formattedFee = formatNgn(feeAmount);
  const hasFilings = applications.length > 0;

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  return (
    <div className="cac-landing-calm space-y-10">
      {/* Returning owners see their calm Status Home cards FIRST */}
      {(listLoading || listError || hasFilings) && (
        <section
          aria-label="Your Business Name Filings"
          className="overflow-hidden rounded-2xl border border-hairline bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-6">
            <div>
              <h1 className="font-heading text-lg font-semibold tracking-tight text-ink sm:text-xl">
                Your Business Name Filings
              </h1>
              <p className="mt-0.5 text-xs text-ink-muted">
                Every filing is reviewed by a real person, not a bot.
              </p>
            </div>
            <Link
              to="/cac/search"
              data-testid="cac-start-cta"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary-600 px-5 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Search Business Name</span>
            </Link>
          </div>

          {listLoading && applications.length === 0 ? (
            <div className="space-y-3 p-4 sm:p-6">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : listError && applications.length === 0 ? (
            <div className="p-4 sm:p-6">
              <ErrorState
                message={listError}
                onRetry={() => void fetchApplications()}
              />
            </div>
          ) : (
            <div
              className="divide-y divide-hairline"
              data-testid="cac-applications-list"
            >
              {applications.map((app) => {
                const next = getNextRouteForApplication(app);
                const meta = CAC_STATUS_META[app.status];
                const stepProgress =
                  app.status === 'awaiting_details'
                    ? ` · ${countCompletedWizardSteps(app)} of 3 parts done`
                    : '';
                return (
                  <div
                    key={app.id}
                    className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-canvas sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <p className="text-sm font-semibold text-ink">
                          {app.proposedName}
                        </p>
                        <CacStatusBadge status={app.status} />
                      </div>
                      <p className="text-xs leading-relaxed text-ink-muted">
                        {meta.summary}
                      </p>
                      <p className="text-[11.5px] text-ink-subtle">
                        <span className="font-mono tabular-nums text-ink-muted">
                          {app.bnNumber ?? app.avCode ?? 'Ref pending'}
                        </span>
                        {' · '}
                        <span className="tabular-nums">
                          {formatNgn(app.feeAmount)}
                        </span>
                        {stepProgress}
                        {' · '}
                        {formatDate(app.updatedAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Link
                        to={next.to}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary-50 px-4 py-2 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        <span>{next.ctaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Calm Overview & Fee Schedule */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          {!hasFilings ? (
            <div className="space-y-2.5">
              <h1 className="max-w-[24ch] font-heading text-2xl font-semibold tracking-[-0.02em] leading-[1.25] text-ink sm:text-[28px]">
                Register your Business Name with CAC.
              </h1>
              <p className="max-w-[56ch] text-sm leading-relaxed text-ink-muted">
                Check if your name is free in 2 minutes, pay once to hold it, and
                finish a short guided form — your progress saves automatically.{' '}
                <span className="font-medium text-ink">
                  Every filing is reviewed by a real person, not a bot.
                </span>
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <h2 className="font-heading text-base font-semibold text-ink">
                Register another Business Name
              </h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                Same transparent flat fee and personal specialist check for every filing.
              </p>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-hairline bg-white">
            <div className="divide-y divide-hairline text-[13px]">
              {[
                'Free name check against existing Nigerian businesses',
                'Personal specialist check & CAC Business Name registration',
                'Digital CAC Certificate & Status Report ready for banks & TIN',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 px-4 py-3.5 sm:px-5"
                >
                  <Check
                    className="h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span className="text-ink">{item}</span>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 bg-canvas px-4 py-4 sm:px-5">
                <div>
                  <p className="text-xs font-semibold text-ink">
                    All-in registration fee (Sole Proprietor)
                  </p>
                  <p className="text-[11.5px] text-ink-subtle">
                    Pay once via Paystack after your free name check clears
                  </p>
                </div>
                <p
                  data-testid="cac-fee-display"
                  className="font-heading text-xl font-semibold tabular-nums text-ink"
                >
                  {formattedFee}
                </p>
              </div>
            </div>
          </div>

          {!hasFilings && (
            <div className="flex flex-wrap items-center gap-4">
              <Button
                type="button"
                variant="primary"
                size="md"
                subscriptionExempt
                data-testid="cac-start-cta"
                onClick={() => navigate('/cac/search')}
                className="min-h-[44px] rounded-full px-6 text-sm font-medium"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search Business Name</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>

              <Link
                to="/cac/track"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <span>Open Tracker</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          {!activeBusiness && (
            <p className="text-xs text-ink-subtle">
              Works even before setting up a full WallXERP business profile — link your BN number whenever ready.
            </p>
          )}

          <ol className="grid grid-cols-1 gap-x-6 gap-y-5 pt-2 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((item) => (
              <li key={item.step} className="border-t border-hairline pt-4">
                <span className="font-mono text-[11px] font-medium tabular-nums text-ink-subtle">
                  {item.step}
                </span>
                <p className="mt-1 text-xs font-semibold text-ink">
                  {item.title}
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink-muted">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>

        <aside
          aria-label="How review and delivery work"
          className="space-y-4 rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-hairline pb-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <h2 className="font-heading text-sm font-semibold text-ink">
                How your filing is handled
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-medium text-primary-800">
              <Clock className="h-3 w-3" aria-hidden="true" />
              1–2 working days
            </span>
          </div>

          <ol className="space-y-3 text-xs">
            {[
              {
                title: '1. Reviewing',
                text: 'A real CAC specialist checks your details and uploaded photos personally so avoidable mistakes are caught early.',
              },
              {
                title: '2. Preparing',
                text: 'If anything needs a quick adjustment, we alert your email and Messages — updates cost nothing extra.',
              },
              {
                title: '3. Certificate',
                text: 'Your Business Name certificate and status report arrive right inside your tracker and inbox.',
              },
            ].map((stage) => (
              <li
                key={stage.title}
                className="rounded-xl border border-hairline bg-canvas p-3.5"
              >
                <p className="font-semibold text-ink">{stage.title}</p>
                <p className="mt-1 leading-relaxed text-ink-muted">{stage.text}</p>
              </li>
            ))}
          </ol>

          <div className="rounded-xl border border-hairline bg-white p-3.5">
            <p className="text-xs font-semibold text-ink">
              3 photos to keep handy for the form:
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-muted">
              <li>1. Valid Government ID (NIN slip, voter card, driver’s licence, or passport)</li>
              <li>2. Clear passport photo on a plain background</li>
              <li>3. Signature written neatly on plain white paper</li>
            </ul>
          </div>
        </aside>
      </section>
    </div>
  );
}
