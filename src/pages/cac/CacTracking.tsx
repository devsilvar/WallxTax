import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import EmptyState from '@/components/ui/EmptyState.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Input from '@/components/ui/Input.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { formatDate, formatDateTime, formatNgn } from '@/lib/format.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacCertificatePreview from '@/components/cac/CacCertificatePreview.tsx';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import CacStatusBadge from '@/components/cac/CacStatusBadge.tsx';
import {
  CAC_STATUS_META,
  NIGERIAN_STATES,
  getNextRouteForApplication,
} from '@/components/cac/cacData.ts';
import {
  isValidNigerianState,
  validateProposedBusinessName,
} from '@/components/cac/cacValidation.ts';
import type { CacApplication } from '@/types/index.ts';

function TrackerOverviewList({
  applications,
  loading,
  error,
  onRetry,
}: {
  applications: CacApplication[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading && applications.length === 0) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
      </div>
    );
  }

  if (error && applications.length === 0) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (applications.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="No Business Name filings yet"
        message="Start with a free name check to see if your chosen name is clear."
      >
        <Link
          to="/cac/search"
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <span>Check a Business Name</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </EmptyState>
    );
  }

  return (
    <div className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-white">
      {applications.map((app) => {
        const next = getNextRouteForApplication(app);
        const meta = CAC_STATUS_META[app.status];
        return (
          <div
            key={app.id}
            className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-canvas sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-sm font-semibold text-ink">{app.proposedName}</p>
                <CacStatusBadge status={app.status} />
              </div>
              <p className="text-xs leading-relaxed text-ink-muted">{meta.summary}</p>
              <p className="text-[11.5px] text-ink-subtle">
                <span className="font-mono tabular-nums">
                  {app.bnNumber ?? app.avCode ?? 'Ref pending'}
                </span>
                {' · '}
                <span className="tabular-nums">{formatNgn(app.feeAmount)}</span>
                {' · Updated '}
                {formatDate(app.updatedAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to={`/cac/track/${app.id}`}
                className="inline-flex min-h-[44px] items-center rounded-full border border-hairline bg-white px-4 text-xs font-medium text-ink transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                Open tracker
              </Link>
              {next.to !== `/cac/track/${app.id}` && (
                <Link
                  to={next.to}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary-600 px-4 text-xs font-medium text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <span>{next.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const SPECIALIST_STEPS = [
  {
    key: 'reviewing',
    label: 'Reviewing',
    detail: 'Checking your details & uploads',
  },
  {
    key: 'preparing',
    label: 'Preparing',
    detail: 'Lodging your Business Name with CAC',
  },
  {
    key: 'certificate',
    label: 'Certificate',
    detail: 'Delivered here & to your email',
  },
] as const;

export default function CacTracking() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const config = useCacStore((s) => s.config);
  const applications = useCacStore((s) => s.applications);
  const listLoading = useCacStore((s) => s.listLoading);
  const listError = useCacStore((s) => s.listError);
  const activeApplication = useCacStore((s) => s.activeApplication);
  const detailLoading = useCacStore((s) => s.detailLoading);
  const detailError = useCacStore((s) => s.detailError);

  const fetchApplications = useCacStore((s) => s.fetchApplications);
  const fetchApplication = useCacStore((s) => s.fetchApplication);
  const resubmitApplication = useCacStore((s) => s.resubmitApplication);
  const mockTransition = useCacStore((s) => s.mockTransition);
  const downloadOfficialDocument = useCacStore((s) => s.downloadOfficialDocument);

  const hydratedQueryRef = useRef<string | null>(null);
  const [amendedName, setAmendedName] = useState('');
  const [amendedAddress, setAmendedAddress] = useState('');
  const [amendedCity, setAmendedCity] = useState('');
  const [amendedState, setAmendedState] = useState('Lagos');
  const [resolutionNote, setResolutionNote] = useState('');
  const [resubmitting, setResubmitting] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simQueryReason, setSimQueryReason] = useState(
    'Your signature photo looks faint — upload a darker copy on white paper or add your suite number.',
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingKind, setDownloadingKind] = useState<'certificate' | 'status-report' | null>(
    null,
  );

  useEffect(() => {
    if (id) {
      void fetchApplication(id);
    } else {
      void fetchApplications();
    }
  }, [id, fetchApplication, fetchApplications]);

  useEffect(() => {
    if (!activeApplication || activeApplication.id !== id) return;
    if (hydratedQueryRef.current === `${activeApplication.id}:${activeApplication.status}`) return;
    hydratedQueryRef.current = `${activeApplication.id}:${activeApplication.status}`;

    setAmendedName(activeApplication.proposedName);
    setAmendedAddress(activeApplication.businessInfo?.address ?? '');
    setAmendedCity(activeApplication.businessInfo?.city ?? '');
    setAmendedState(activeApplication.businessInfo?.state ?? 'Lagos');
    setResolutionNote('');
  }, [activeApplication, id]);

  if (!id) {
    return (
      <div className="space-y-6">
        <CacDossierHeader
          currentStage={4}
          title="Your Business Name Filings"
          subtitle="Track every step in plain English. Every filing is reviewed by a real person, not a bot."
        />
        <TrackerOverviewList
          applications={applications}
          loading={listLoading}
          error={listError}
          onRetry={() => void fetchApplications()}
        />
      </div>
    );
  }

  if (detailLoading && !activeApplication) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailError && !activeApplication) {
    return (
      <ErrorState
        message={detailError}
        onRetry={() => void fetchApplication(id)}
      />
    );
  }

  if (!activeApplication) {
    return (
      <ErrorState
        message="This Business Name filing could not be loaded."
        onRetry={() => navigate('/cac/track')}
      />
    );
  }

  async function handleResubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeApplication) return;
    setActionError(null);

    const trimmedName = amendedName.trim() || activeApplication.proposedName;
    const nameIssue = validateProposedBusinessName(trimmedName);
    if (nameIssue) {
      setActionError(nameIssue.message);
      return;
    }

    const addressChanged =
      amendedAddress.trim() !== (activeApplication.businessInfo?.address ?? '').trim() ||
      amendedCity.trim() !== (activeApplication.businessInfo?.city ?? '').trim() ||
      amendedState !== (activeApplication.businessInfo?.state ?? 'Lagos');
    const nameChanged = trimmedName !== activeApplication.proposedName.trim();

    if (!resolutionNote.trim() && !nameChanged && !addressChanged) {
      setActionError(
        'Enter a brief note or update your Business Name or Address before resending.',
      );
      return;
    }

    if (addressChanged) {
      if (amendedAddress.trim().length > 0 && amendedAddress.trim().length < 10) {
        setActionError('Business street address must be at least 10 characters.');
        return;
      }
      if (amendedAddress.trim() && !/\d/.test(amendedAddress.trim())) {
        setActionError('Include a plot, suite, or house number in the address.');
        return;
      }
    }
    if (!isValidNigerianState(amendedState)) {
      setActionError('Select a valid Nigerian state or FCT Abuja.');
      return;
    }

    setResubmitting(true);
    try {
      const updatedBusinessInfo = activeApplication.businessInfo
        ? {
            ...activeApplication.businessInfo,
            address: amendedAddress.trim() || activeApplication.businessInfo.address,
            city: amendedCity.trim() || activeApplication.businessInfo.city,
            state: amendedState || activeApplication.businessInfo.state,
          }
        : undefined;

      await resubmitApplication(activeApplication.id, {
        proposedName: trimmedName,
        resolutionNote: resolutionNote.trim() || 'Updated details per specialist feedback.',
        businessInfo: updatedBusinessInfo,
      });
      setResolutionNote('');
    } catch (err: unknown) {
      setActionError(getErrorMessage(err, 'Could not resend your update right now.'));
    } finally {
      setResubmitting(false);
    }
  }

  async function handleMockTransition(status: 'queried' | 'approved') {
    if (!activeApplication) return;
    setActionError(null);
    setSimulating(true);
    try {
      await mockTransition(
        activeApplication.id,
        status,
        status === 'queried' ? simQueryReason.trim() : undefined,
      );
    } catch (err: unknown) {
      setActionError(getErrorMessage(err, 'Sandbox transition failed.'));
    } finally {
      setSimulating(false);
    }
  }

  async function handleDownload(docKind: 'certificate' | 'status-report') {
    if (!activeApplication) return;
    setActionError(null);
    setDownloadingKind(docKind);
    try {
      const safeName = activeApplication.proposedName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const prefersPdf =
        docKind === 'certificate' && Boolean(activeApplication.certificateKey);
      await downloadOfficialDocument(
        activeApplication.id,
        docKind,
        `${safeName}-${docKind}.${prefersPdf ? 'pdf' : 'svg'}`,
      );
    } catch (err: unknown) {
      setActionError(getErrorMessage(err, 'Download failed. Please try again.'));
    } finally {
      setDownloadingKind(null);
    }
  }

  const isMockProvider = (config?.provider ?? 'mock') === 'mock';
  const nextRoute = getNextRouteForApplication(activeApplication);
  const meta = CAC_STATUS_META[activeApplication.status];
  const proprietor = activeApplication.proprietors?.[0];

  const heroSurfaceClass =
    activeApplication.status === 'queried'
      ? 'border-danger-300 bg-white'
      : activeApplication.status === 'approved'
        ? 'border-emerald-200 bg-white'
        : activeApplication.status === 'rejected'
          ? 'border-danger-200 bg-white'
          : activeApplication.status === 'pending_payment'
            ? 'border-warning-200 bg-white'
            : 'border-hairline bg-white';

  return (
    <div className="space-y-6">
      <CacDossierHeader
        currentStage={4}
        title="Application Status"
        subtitle="Every filing is reviewed by a real person, not a bot. Updates arrive here and by email."
        application={activeApplication}
        backTo="/cac"
        backLabel="All CAC Filings"
      />

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-xs font-medium text-danger-800 print:hidden"
        >
          {actionError}
        </div>
      )}

      {/* Full-width Parcel-tracking Calm Status Home Card */}
      <section
        aria-label="Current Filing Status"
        data-testid="cac-status-hero"
        className={`rounded-2xl border p-5 sm:p-7 print:hidden ${heroSurfaceClass}`}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <CacStatusBadge status={activeApplication.status} />
              {activeApplication.status === 'submitted' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs font-medium text-ink-muted">
                  <Clock className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                  Expected: 1–2 working days
                </span>
              )}
              {activeApplication.status === 'approved' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Done
                </span>
              )}
            </div>

            <h2 className="font-heading text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {meta.headline}
            </h2>

            <p className="text-sm leading-relaxed text-ink-muted">{meta.summary}</p>

            {activeApplication.status === 'submitted' && (
              <p className="inline-flex items-center gap-2 rounded-lg bg-primary-50/70 px-3 py-2 text-xs font-medium text-primary-900">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary-700" aria-hidden="true" />
                <span>Nothing needed from you right now — we will email you when approved.</span>
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {(activeApplication.status === 'pending_payment' ||
              activeApplication.status === 'awaiting_details') && (
              <Link
                to={nextRoute.to}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-primary-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <span>{nextRoute.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}

            {activeApplication.status === 'queried' && (
              <Link
                to={`/cac/apply/${activeApplication.id}`}
                data-testid="cac-fix-in-wizard-cta"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-danger-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-danger-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500"
              >
                <span>Fix now in full form</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}

            {activeApplication.status === 'rejected' && (
              <Link
                to="/cac/search"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-primary-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <span>Start a new name check</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}

            {activeApplication.status === 'approved' && (
              <Button
                type="button"
                variant="primary"
                size="md"
                subscriptionExempt
                isLoading={downloadingKind === 'certificate'}
                onClick={() => void handleDownload('certificate')}
                className="min-h-[44px] rounded-full px-6 text-sm"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>Download Certificate</span>
              </Button>
            )}
          </div>
        </div>

        {/* Living 3-stage strip for submitted / active specialist queue */}
        {(activeApplication.status === 'submitted' || activeApplication.status === 'approved') && (
          <div
            data-testid="cac-specialist-stage-strip"
            aria-label="What happens next"
            className="mt-6 grid grid-cols-1 gap-3 border-t border-hairline pt-5 sm:grid-cols-3"
          >
            {SPECIALIST_STEPS.map((stage, idx) => {
              const isApproved = activeApplication.status === 'approved';
              const isDone = isApproved || idx === 0;
              const isCurrent = !isApproved && idx === 1;
              return (
                <div
                  key={stage.key}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                    isCurrent
                      ? 'border-primary-200 bg-primary-50/50'
                      : isDone
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-hairline bg-canvas'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                          ? 'bg-primary-600 text-white'
                          : 'border border-gray-300 bg-white text-ink-subtle'
                    }`}
                  >
                    {isDone ? '✓' : idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">{stage.label}</p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-muted">
                      {stage.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeApplication.status === 'rejected' && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-danger-200 bg-danger-50/60 p-4 text-xs text-danger-900">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Specialist note</p>
              <p className="mt-1 leading-relaxed">
                {activeApplication.responseMessage ||
                  activeApplication.queryReason ||
                  'Please review Messages and your email for the detailed note, or reach our support team.'}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Unmissable Red Action Card when Queried */}
      {activeApplication.status === 'queried' && (
        <section
          aria-label="1 thing to fix"
          data-testid="cac-query-panel"
          className="rounded-2xl border-2 border-danger-500 bg-white p-5 sm:p-6 print:hidden"
        >
          <div className="flex items-start gap-3 rounded-xl border border-danger-200 bg-danger-50 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger-700" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="font-heading text-base font-semibold text-danger-950">
                1 thing to fix
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-danger-900">
                {activeApplication.queryReason ??
                  'Our specialist asked for a small update to your submitted details.'}
              </p>
              <p className="mt-2 text-xs font-medium text-danger-800">
                Need to replace a photo, ID document, or owner detail?{' '}
                <Link
                  to={`/cac/apply/${activeApplication.id}`}
                  className="underline hover:text-danger-950"
                >
                  Open full form &amp; uploads
                </Link>
              </p>
            </div>
          </div>

          <form onSubmit={handleResubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Proposed Business Name"
                value={amendedName}
                onChange={(e) => setAmendedName(e.target.value)}
              />
              <Input
                label="Business street address"
                value={amendedAddress}
                onChange={(e) => setAmendedAddress(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="City / LGA"
                value={amendedCity}
                onChange={(e) => setAmendedCity(e.target.value)}
              />
              <div className="space-y-1">
                <label
                  htmlFor="query-state"
                  className="block text-sm font-medium text-gray-700"
                >
                  State
                </label>
                <select
                  id="query-state"
                  value={amendedState}
                  onChange={(e) => setAmendedState(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="cac-resolution-note"
                className="block text-sm font-medium text-gray-700"
              >
                Quick note for our specialist
              </label>
              <textarea
                id="cac-resolution-note"
                rows={3}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Tell us briefly what you fixed (no extra fee)"
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-500 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Button
                type="submit"
                variant="primary"
                size="md"
                subscriptionExempt
                isLoading={resubmitting}
                data-testid="cac-resubmit-btn"
                className="min-h-[44px] rounded-full px-6 text-sm font-medium"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send update to specialist</span>
              </Button>
              {isMockProvider && (
                <button
                  type="button"
                  onClick={() => {
                    setAmendedAddress('Plot 28B Awolowo Road, Suite 4, Ikoyi');
                    setResolutionNote(
                      'Updated registered business address with exact plot and suite number.',
                    );
                  }}
                  className="min-h-[44px] px-2 text-xs font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
                >
                  Fill sample response
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Specialist response notification banner linking Messages & Email */}
      {(Boolean(activeApplication.responseMessage) ||
        activeApplication.status === 'approved' ||
        activeApplication.status === 'queried' ||
        activeApplication.status === 'rejected') && (
        <div
          role="status"
          data-testid="cac-decision-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-200 bg-primary-50/60 px-4 py-3 text-xs text-ink print:hidden"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary-700" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold">
                Our specialist responded — see Messages and your email
              </p>
              {activeApplication.responseMessage && (
                <p className="mt-0.5 text-ink-muted">{activeApplication.responseMessage}</p>
              )}
            </div>
          </div>
          <Link
            to="/messages"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-primary-700 hover:bg-primary-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <span>Open Messages</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {activeApplication.status === 'approved' && (
        <CacCertificatePreview
          application={activeApplication}
          onDownload={handleDownload}
          downloadingKind={downloadingKind}
        />
      )}

      {/* Secondary tier: Timeline + Filing Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start print:hidden">
        <section
          aria-label="Filing Updates Timeline"
          className="rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-hairline pb-3.5">
            <h2 className="font-heading text-sm font-semibold text-ink">
              Filing updates
            </h2>
            <button
              type="button"
              onClick={() => void fetchApplication(activeApplication.id)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-hairline px-3.5 text-xs font-medium text-ink-muted hover:bg-gray-50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <ol className="mt-4 space-y-4">
            {activeApplication.timeline.map((entry, idx) => (
              <li key={`${entry.timestamp}-${idx}`} className="relative flex gap-3.5">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 rounded-full ${
                      entry.status === 'approved'
                        ? 'bg-emerald-600'
                        : entry.status === 'queried' || entry.status === 'rejected'
                          ? 'bg-danger-600'
                          : 'bg-primary-600'
                    }`}
                    aria-hidden="true"
                  />
                  {idx < activeApplication.timeline.length - 1 && (
                    <span className="mt-1.5 h-full w-px bg-hairline" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 pb-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[13px] font-medium text-ink">{entry.title}</p>
                    <time className="font-mono text-[11px] tabular-nums text-ink-subtle">
                      {formatDateTime(entry.timestamp)}
                    </time>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{entry.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside
          aria-label="Your Filing Summary"
          className="rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <h2 className="border-b border-hairline pb-3.5 font-heading text-sm font-semibold text-ink">
            Filing summary
          </h2>

          <dl className="mt-2 divide-y divide-hairline text-xs">
            <div className="py-3">
              <dt className="text-[11px] text-ink-subtle">Business Name</dt>
              <dd className="mt-0.5 font-medium text-ink">{activeApplication.proposedName}</dd>
            </div>
            <div className="py-3">
              <dt className="text-[11px] text-ink-subtle">Name Reservation Code</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink">
                {activeApplication.avCode ?? 'Pending'}
              </dd>
            </div>
            {activeApplication.bnNumber && (
              <div className="py-3">
                <dt className="text-[11px] text-ink-subtle">BN Number</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums text-emerald-700">
                  {activeApplication.bnNumber}
                </dd>
              </div>
            )}
            <div className="py-3">
              <dt className="text-[11px] text-ink-subtle">All-in Fee</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink">
                {formatNgn(activeApplication.feeAmount)} ·{' '}
                {activeApplication.paymentStatus === 'paid' ? 'Paid' : 'Payment due'}
              </dd>
            </div>
            {activeApplication.businessInfo && (
              <div className="py-3">
                <dt className="text-[11px] text-ink-subtle">Business Address</dt>
                <dd className="mt-0.5 text-ink-muted">
                  {activeApplication.businessInfo.address}, {activeApplication.businessInfo.city},{' '}
                  {activeApplication.businessInfo.state}
                </dd>
              </div>
            )}
            {proprietor && (
              <div className="py-3">
                <dt className="text-[11px] text-ink-subtle">Business Owner</dt>
                <dd className="mt-0.5 text-ink-muted">
                  {proprietor.fullName} · ID ****{proprietor.idNumberLast4}
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>

      {isMockProvider &&
        (activeApplication.status === 'submitted' || activeApplication.status === 'queried') && (
          <section
            aria-label="Sandbox Review Simulation"
            className="rounded-2xl border border-dashed border-gray-300 bg-canvas p-4 sm:p-5 print:hidden"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex-1 space-y-2">
                <p className="text-xs font-medium text-ink-muted">
                  Sandbox review controls ({config?.provider ?? 'mock'})
                </p>
                <Input
                  label="Sample query note"
                  value={simQueryReason}
                  onChange={(e) => setSimQueryReason(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  subscriptionExempt
                  isLoading={simulating}
                  data-testid="cac-sim-query-btn"
                  onClick={() => void handleMockTransition('queried')}
                  className="min-h-[44px]"
                >
                  Simulate Query
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  subscriptionExempt
                  isLoading={simulating}
                  data-testid="cac-sim-approve-btn"
                  onClick={() => void handleMockTransition('approved')}
                  className="min-h-[44px]"
                >
                  Simulate Approval
                </Button>
              </div>
            </div>
          </section>
        )}
    </div>
  );
}
