import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Search, ShieldCheck } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { formatDate, formatNgn } from '@/lib/format.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacStatusBadge from '@/components/cac/CacStatusBadge.tsx';
import {
  countCompletedWizardSteps,
  getNextRouteForApplication,
} from '@/components/cac/cacData.ts';

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Name Check',
    detail: 'Free · about 2 minutes',
  },
  {
    step: '02',
    title: 'Single Fee',
    detail: 'One payment reserves your name',
  },
  {
    step: '03',
    title: 'Form & KYC',
    detail: 'Details, owner info & 3 uploads',
  },
  {
    step: '04',
    title: 'Certificate',
    detail: 'Track review & download certificate',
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
  const latestApp = applications[0] ?? null;

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  return (
    <div className="cac-landing-thesis space-y-12">
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-2.5">
            <h1 className="max-w-[24ch] font-heading text-[22px] font-semibold tracking-[-0.02em] leading-[1.25] text-[#0f1115] sm:text-[26px]">
              Register your Business Name with the Corporate Affairs Commission.
            </h1>
            <p className="max-w-[56ch] text-[13.5px] leading-[1.65] text-gray-600 sm:text-[14px]">
              Check your name for free, reserve it with one payment, then
              complete the CAC form with us — your draft saves after every step.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#e6e8ec] bg-white">
            <div className="divide-y divide-[#f1f3f5] text-[13px]">
              {[
                'Name availability check & AV reservation code',
                'Form CAC-BN1 statutory filing & examiner vetting',
                'Digital BN Certificate & Certified Status Report',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 px-4 py-3 sm:px-5"
                >
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span className="text-gray-700">{item}</span>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#fafafa] px-4 py-3.5 sm:px-5">
                <div>
                  <p className="text-[13px] font-medium text-[#0f1115]">
                    All-in statutory fee (Sole Proprietor)
                  </p>
                  <p className="text-[11.5px] text-gray-500">
                    One-time payment via Paystack after your name clears
                    screening
                  </p>
                </div>
                <p
                  data-testid="cac-fee-display"
                  className="font-heading text-lg font-semibold tabular-nums text-[#0f1115] sm:text-[20px]"
                >
                  {formattedFee}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Button
              type="button"
              variant="primary"
              size="md"
              subscriptionExempt
              data-testid="cac-start-cta"
              onClick={() => navigate('/cac/search')}
              className="min-h-[42px] rounded-full px-6 text-[13px] font-medium"
            >
              <Search className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
              <span>Search Business Name</span>
              <ArrowRight className="ml-2 h-3.5 w-3.5" aria-hidden="true" />
            </Button>

            {latestApp ? (
              <Link
                to={getNextRouteForApplication(latestApp).to}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-gray-700 transition-colors hover:text-[#0f1115] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded px-1"
              >
                <span>Resume {latestApp.proposedName}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-gray-400"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <Link
                to="/cac/track"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-gray-600 transition-colors hover:text-[#0f1115]"
              >
                <span>Open Tracker</span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-gray-400"
                  aria-hidden="true"
                />
              </Link>
            )}
          </div>

          {!activeBusiness && (
            <p className="text-[12px] text-gray-500">
              Available without an active WallX business profile — link your BN
              number once issued.
            </p>
          )}

          <ol className="grid grid-cols-1 gap-x-6 gap-y-5 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((item) => (
              <li key={item.step} className="border-t border-[#e6e8ec] pt-4">
                <Link
                  to="/cac/search"
                  className="group block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  aria-label={`Step ${item.step.replace(/^0/, '')}: ${item.title} — ${item.detail}`}
                >
                  <span className="font-mono text-[10.5px] font-medium tabular-nums text-gray-400 transition-colors group-hover:text-primary-600">
                    {item.step}
                  </span>
                  <p className="mt-1 text-[12.5px] font-semibold text-[#0f1115] transition-colors group-hover:text-primary-800">
                    {item.title}
                    <ArrowRight
                      className="ml-1.5 inline h-3 w-3 -translate-x-1 text-primary-600 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-gray-500">
                    {item.detail}
                  </p>
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <aside
          aria-label="Sample Official CAC Certificate Specimen"
          className="lg:col-span-5"
        >
          <div className="rounded-xl border border-[#e3dfd4] bg-[#fdfcf9] p-4 sm:p-6">
            <div className="border border-[#0a5c36]/30 p-4 sm:p-5">
              <div className="flex flex-col items-center border-b border-[#0a5c36]/15 pb-3.5 text-center">
                <img
                  src="/images/nigeria-coat-of-arms.svg"
                  alt="Coat of Arms of the Federal Republic of Nigeria"
                  className="h-11 w-auto object-contain"
                />
                <p className="mt-2 font-mono text-[9.5px] font-semibold tracking-[0.16em] text-[#0a5c36]">
                  FEDERAL REPUBLIC OF NIGERIA · CAC
                </p>
                <p className="mt-1 font-heading text-xs font-semibold text-[#0f1115]">
                  Certificate of Registration of Business Name
                </p>
              </div>

              <div className="mt-4 space-y-2.5 text-center">
                <p className="text-[11px] text-gray-500">
                  The Registrar-General certifies under CAMA 2020
                </p>
                <p className="font-heading text-[15px] font-semibold tracking-tight text-[#0f1115]">
                  ZURI CRAFT &amp; APPAREL STUDIOS
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50/80 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-900">
                    <ShieldCheck
                      className="h-3 w-3 text-emerald-700"
                      aria-hidden="true"
                    />
                    BN-7842109
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-gray-500">
                    AV-BN-2026-49C2
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2 border-t border-[#0a5c36]/15 pt-3 text-left text-[11.5px]">
                  <div>
                    <dt className="text-gray-400">Structure</dt>
                    <dd className="font-medium text-gray-800">
                      Sole Proprietorship
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-400">Deliverables</dt>
                    <dd className="font-medium text-emerald-700">
                      Bank &amp; TIN Ready
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-center text-[11.5px] text-gray-500">
            Sample deliverable · Certificate &amp; Status Report unlock upon
            approval.
          </p>
        </aside>
      </section>

      <section
        aria-label="Your Registration Filings"
        className="overflow-hidden rounded-xl border border-[#e6e8ec] bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f3f5] px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="font-heading text-[14.5px] font-semibold text-[#0f1115]">
              Your Registration Filings
            </h2>
            <p className="text-[12px] text-gray-500">
              Resume an in-progress dossier, respond to examiner queries, or
              download issued certificates.
            </p>
          </div>
          {applications.length > 0 && (
            <Link
              to="/cac/search"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#e6e8ec] bg-white px-3.5 py-1 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <span>New Screening</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          )}
        </div>

        {listLoading && applications.length === 0 ? (
          <div className="space-y-3 p-4 sm:p-6">
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        ) : listError && applications.length === 0 ? (
          <div className="p-4 sm:p-6">
            <ErrorState
              message={listError}
              onRetry={() => void fetchApplications()}
            />
          </div>
        ) : applications.length > 0 ? (
          <div
            className="divide-y divide-[#f1f3f5]"
            data-testid="cac-applications-list"
          >
            {applications.map((app) => {
              const next = getNextRouteForApplication(app);
              const stepProgress =
                app.status === 'awaiting_details'
                  ? ` · ${countCompletedWizardSteps(app)}/3 saved`
                  : '';
              return (
                <div
                  key={app.id}
                  className="flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-[#fafafa] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-[13.5px] font-medium text-[#0f1115]">
                        {app.proposedName}
                      </p>
                      <CacStatusBadge status={app.status} compact subtle />
                    </div>
                    <p className="text-[12px] text-gray-500">
                      <span className="font-mono text-[11.5px] tabular-nums text-gray-600">
                        {app.bnNumber ?? app.avCode ?? 'Pending AV'}
                      </span>
                      {' · '}
                      <span className="tabular-nums">
                        {formatNgn(app.feeAmount)}
                      </span>
                      {app.natureOfBusiness ? ` · ${app.natureOfBusiness}` : ''}
                      {stepProgress}
                      {' · '}
                      {formatDate(app.updatedAt)}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <Link
                      to={next.to}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-primary-700 transition-colors hover:bg-primary-50 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <span>{next.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="px-4 py-6 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-[52ch]">
                <p className="text-[13.5px] font-medium text-[#0f1115]">
                  No registrations yet
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-gray-500">
                  Start with the free name check — it takes about 2 minutes, and
                  you only pay the statutory fee once your name clears
                  screening.
                </p>
              </div>
              <Link
                to="/cac/search"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-full bg-primary-600 px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Check a Business Name</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-5 rounded-lg border border-[#f1f3f5] bg-[#fafafa] p-3.5 sm:p-4">
              <p className="text-[11.5px] font-medium text-gray-700">
                Before the Forms step, have ready (not needed now):
              </p>
              <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2 text-[12px] text-gray-600 sm:grid-cols-3">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-gray-400">
                    1
                  </span>
                  <span>
                    Government photo ID — NIN slip, voter card, driver’s
                    licence, or passport
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-gray-400">
                    2
                  </span>
                  <span>Recent passport photograph (neutral background)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-gray-400">
                    3
                  </span>
                  <span>Signature on plain white paper</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
