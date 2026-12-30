import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { formatNgn } from '@/lib/format.ts';
import { useCacStore, getDefaultCacFeeNgn } from '@/stores/cac.store.ts';
import CacStatusBadge from '@/components/cac/CacStatusBadge.tsx';
import { getNextRouteForApplication } from '@/components/cac/cacData.ts';

function getJourneyFlow(formattedFee: string) {
  return [
    { title: 'Register name', detail: 'free availability screen' },
    { title: 'Company info', detail: 'ownership & activity' },
    { title: 'Form & Certificate', detail: 'owners, 3 photos & review' },
    { title: 'Final payment', detail: `${formattedFee} settles & files` },
  ] as const;
}

export default function CacLanding() {
  const navigate = useNavigate();

  const config = useCacStore((s) => s.config);
  const applications = useCacStore((s) => s.applications);
  const listLoading = useCacStore((s) => s.listLoading);
  const listError = useCacStore((s) => s.listError);
  const fetchApplications = useCacStore((s) => s.fetchApplications);

  const deleteApplication = useCacStore((s) => s.deleteApplication);
const [filingsOpen, setFilingsOpen] = useState(false);
const [deletingId, setDeletingId] = useState<string | null>(null);
const [deleteError, setDeleteError] = useState<string | null>(null);

const feeAmount = config?.feeAmount ?? getDefaultCacFeeNgn();
  const formattedFee = formatNgn(feeAmount);
  const journeyFlow = getJourneyFlow(formattedFee);
  const hasFilings = applications.length > 0;

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  return (
    <div className="cac-landing-calm">
      {/* Your filings — collapsed by default so the page stays short; expand to resume or delete */}
      {(listLoading || listError || hasFilings) && (
        <section aria-label="Your Business Name Filings" className="mb-14">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setFilingsOpen((v) => !v)}
              aria-expanded={filingsOpen}
              data-testid="cac-filings-toggle"
              className="inline-flex min-h-[44px] items-center gap-2 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <h2 className="font-heading text-sm font-semibold text-ink">
                {hasFilings
                  ? `Your filings (${applications.length})`
                  : 'Your filings'}
              </h2>
              <ChevronDown
                className={`h-4 w-4 text-ink-muted transition-transform ${filingsOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <Link
              to="/cac/search"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
            >
              <span>Register new name</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {filingsOpen &&
          (listLoading && applications.length === 0 ? (
            <div className="mt-4 space-y-2.5">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
            </div>
          ) : listError && applications.length === 0 ? (
            <ErrorState
              message={listError}
              onRetry={() => void fetchApplications()}
            />
          ) : (
            <div className="mt-4">
              {deleteError && (
                <p role="alert" className="mb-2.5 text-xs font-medium text-red-600">
                  {deleteError}
                </p>
              )}
              <ul
                className="space-y-2.5"
                data-testid="cac-applications-list"
              >
              {applications.map((app) => {
                const next = getNextRouteForApplication(app);
                const canDelete = app.paymentStatus !== 'paid' && !app.submittedAt;
                const busy = deletingId === app.id;
                return (
                  <li
                    key={app.id}
                    className="flex flex-col gap-3 rounded-xl border border-hairline bg-white px-4 py-3.5 transition-colors hover:border-hairline-strong sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                      <p className="truncate font-heading text-[13.5px] font-semibold tracking-[-0.01em] text-ink">
                        {app.proposedName}
                      </p>
                      <CacStatusBadge status={app.status} compact />
                    </div>
                    <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
                      <Link
                        to={next.to}
                        className="inline-flex items-center gap-1.5 self-start rounded-full border border-hairline px-3.5 py-1.5 text-xs font-medium text-primary-700 transition-colors hover:border-primary-300 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        <span>{next.ctaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Delete filing ${app.proposedName}`}
                          data-testid="cac-filing-delete"
                          onClick={async () => {
                            if (!window.confirm(`Delete "${app.proposedName}"? This cannot be undone.`)) {
                              return;
                            }
                            setDeletingId(app.id);
                            setDeleteError(null);
                            try {
                              await deleteApplication(app.id);
                            } catch (err) {
                              setDeleteError(
                                err instanceof Error ? err.message : 'Could not delete this filing.',
                              );
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                          className="inline-flex min-h-[32px] items-center justify-center rounded-full border border-hairline px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="ml-1.5">{busy ? 'Deleting…' : 'Delete'}</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* Hero — the promise on the left, the prize on the right */}
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-2xl">
          <h1 className="font-heading text-[32px] font-semibold leading-[1.12] tracking-[-0.03em] text-balance text-ink sm:text-[44px]">
            Register your business name with CAC.
          </h1>
          <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-ink-muted">
            Check your name, fill your company &amp; owner form, upload your 3 documents, and confirm payment only at the final step.{' '}
            <span className="text-ink">
              Every filing is reviewed by a real person, not a bot.
            </span>
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Button
              type="button"
              variant="primary"
              size="md"
              subscriptionExempt
              data-testid="cac-start-cta"
              onClick={() => navigate('/cac/search')}
              className="min-h-[48px] rounded-full px-7 text-sm font-medium"
            >
              <span>Register Business Name</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Link
              to="/cac/track"
              className="inline-flex min-h-[44px] items-center text-xs font-medium text-ink-muted underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
            >
              Open your tracker
            </Link>
          </div>
        </div>

        <figure className="mx-auto w-full max-w-[300px] lg:mx-0 lg:w-[320px]">
          <div className="rotate-1 rounded-xl border border-hairline-strong bg-white p-2 shadow-[0_28px_56px_-28px_rgba(15,17,21,0.35)] transition-transform duration-300 hover:rotate-0">
            <img
              src="/cac-file.jpg"
              alt="A Certificate of Registration of Business Name issued by the Corporate Affairs Commission"
              className="block w-full rounded-lg"
              loading="eager"
              decoding="async"
            />
          </div>
          <figcaption className="mt-3 text-center text-xs leading-relaxed text-ink-subtle">
            A real CAC certificate — issued to you within 5–7 working days.
          </figcaption>
        </figure>
      </section>

      {/* Fee — one calm line */}
      <section className="mt-14 border-t border-hairline pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <div>
            <p className="text-[13px] text-ink-muted">
              All-in fee — name registration, CAC filing, certificate &amp; status report.
            </p>
            <p className="mt-0.5 text-xs text-ink-subtle">
              Paid only on the final step after your form &amp; uploads are complete.
            </p>
          </div>
          <p
            data-testid="cac-fee-display"
            className="font-heading text-[30px] font-semibold tabular-nums tracking-[-0.02em] text-ink"
          >
            {formattedFee}
          </p>
        </div>
      </section>

      {/* Journey — the filing route: a hairline rail with four stops */}
      <section className="mt-14" aria-label="How registration works">
        <h2 className="font-heading text-sm font-semibold text-ink">
          The whole route, start to certificate
        </h2>
        <p className="mt-1.5 max-w-[52ch] text-[13px] leading-relaxed text-ink-muted">
          Four stops. You always know which one you're on — and what comes
          after.
        </p>

        <ol className="relative mt-7 grid gap-8 sm:grid-cols-4 sm:gap-0">
          <span
            aria-hidden="true"
            className="absolute left-[5px] top-2 bottom-2 w-px bg-hairline-strong sm:left-2 sm:right-2 sm:top-[5px] sm:bottom-auto sm:h-px sm:w-auto"
          />
          {journeyFlow.map((stepItem, idx) => (
            <li key={stepItem.title} className="group relative sm:pr-6">
              <span
                aria-hidden="true"
                className="relative z-10 block h-[11px] w-[11px] rounded-full border border-hairline-strong bg-white transition-colors duration-200 group-hover:border-primary-500 group-hover:bg-primary-500"
              />
              <p className="mt-3 font-heading text-[13.5px] font-semibold tracking-[-0.01em] text-ink sm:mt-4">
                {stepItem.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-subtle tabular-nums">
                {stepItem.detail}
              </p>
              <span className="sr-only">
                Step {idx + 1} of {journeyFlow.length}
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-9 flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-hairline pt-5">
          <p className="text-xs font-medium text-ink-muted">
            Have ready before the form:
          </p>
          {[
            'NIN Slip',
            'Passport photo',
            'Signature on white paper',
          ].map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1 text-xs text-ink"
            >
              <Check
                className="h-3 w-3 text-emerald-700"
                aria-hidden="true"
              />
              {item}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}