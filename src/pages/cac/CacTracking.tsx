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
import { formatDateTime, formatNgn } from '@/lib/format.ts';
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
    <ul className="divide-y divide-hairline border-y border-hairline">
      {applications.map((app) => {
        const next = getNextRouteForApplication(app);
        return (
          <li
            key={app.id}
            className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <p className="truncate text-sm font-medium text-ink">
                {app.proposedName}
              </p>
              <CacStatusBadge status={app.status} compact />
            </div>

            <div className="flex shrink-0 items-center gap-4">
              <Link
                to={`/cac/track/${app.id}`}
                className="text-xs font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
              >
                Open tracker
              </Link>
              {next.to !== `/cac/track/${app.id}` && (
                <Link
                  to={next.to}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 transition-colors hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
                >
                  <span>{next.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const SPECIALIST_STEPS = [
  {
    key: 'reviewing',
    label: 'Reviewing',
    detail: 'Checking your details & uploads',
  },
  {
    key: 'processing',
    label: 'Processing',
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

  const applications = useCacStore((s) => s.applications);
  const listLoading = useCacStore((s) => s.listLoading);
  const listError = useCacStore((s) => s.listError);
  const activeApplication = useCacStore((s) => s.activeApplication);
  const detailLoading = useCacStore((s) => s.detailLoading);
  const detailError = useCacStore((s) => s.detailError);

  const fetchApplications = useCacStore((s) => s.fetchApplications);
  const fetchApplication = useCacStore((s) => s.fetchApplication);
  const resubmitApplication = useCacStore((s) => s.resubmitApplication);
  const downloadOfficialDocument = useCacStore((s) => s.downloadOfficialDocument);

  const hydratedQueryRef = useRef<string | null>(null);
  const [amendedName, setAmendedName] = useState('');
  const [amendedAddress, setAmendedAddress] = useState('');
  const [amendedCity, setAmendedCity] = useState('');
  const [amendedState, setAmendedState] = useState('Lagos');
  const [resolutionNote, setResolutionNote] = useState('');
  const [resubmitting, setResubmitting] = useState(false);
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
        className={`relative overflow-hidden rounded-2xl border p-5 sm:p-7 print:hidden ${heroSurfaceClass}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-primary-600/10 blur-3xl"
        />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-hairline/70 pb-4">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
              {activeApplication.proposedName}
            </h2>
            <span className="inline-flex items-center rounded-full bg-ink/[0.04] px-3 py-1 font-mono text-[11.5px] font-medium tabular-nums text-ink-muted">
              Ref {activeApplication.avCode ?? activeApplication.externalId ?? activeApplication.id}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <CacStatusBadge status={activeApplication.status} />
              {activeApplication.status === 'submitted' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800">
                  <Clock className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                  Expected: 5–7 working days
                </span>
              )}
              {activeApplication.status === 'approved' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Done
                </span>
              )}
            </div>

            <h3 className="font-heading text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {meta.headline}
            </h3>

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
        </div>

        {/* Living 3-stage strip for submitted / active specialist queue */}
        {(activeApplication.status === 'submitted' || activeApplication.status === 'approved') && (
          <div
            data-testid="cac-specialist-stage-strip"
            aria-label="What happens next"
            className="mt-7 space-y-3 border-t border-gray-200 pt-6"
          >
            <h4 className="text-[15px] font-bold text-gray-900 mb-4" style={{ fontFamily: "'Montserrat', sans-serif" }}>
              With our specialist
            </h4>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              {SPECIALIST_STEPS.map((stage, idx) => {
                const isApprovedStatus = activeApplication.status === 'approved';
                const isDone = isApprovedStatus || idx === 0;
                const isCurrent = !isApprovedStatus && idx === 1;
                return (
                  <div
                    key={stage.key}
                    className={`relative flex items-start gap-3.5 rounded-xl border-2 p-4 transition-all ${
                      isCurrent
                        ? 'border-blue-400 bg-gradient-to-br from-blue-50 to-blue-50/50 shadow-sm'
                        : isDone
                          ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-emerald-50/40'
                          : 'border-gray-200 bg-white/60'
                    }`}
                  >
                    {isCurrent && (
                      <span className="absolute -top-1 -left-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                      </span>
                    )}
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-all ${
                        isDone
                          ? 'bg-emerald-600 text-white shadow-md'
                          : isCurrent
                            ? 'bg-blue-600 text-white shadow-md animate-pulse'
                            : 'border-2 border-gray-300 bg-white text-gray-400'
                      }`}
                      style={{ fontFamily: "'Montserrat', sans-serif" }}
                    >
                      {isDone ? '✓' : idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[14px] font-bold mb-1 ${isCurrent ? 'text-blue-900' : isDone ? 'text-emerald-900' : 'text-gray-500'}`} style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        {stage.label}
                      </p>
                      <p className={`text-[12.5px] leading-relaxed ${isCurrent ? 'text-blue-700' : isDone ? 'text-emerald-700' : 'text-gray-500'}`}>
                        {stage.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            {activeApplication.status !== 'approved' && (
              <div className="flex items-center gap-2.5 rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 mt-4">
                <Clock className="h-4.5 w-4.5 shrink-0 text-blue-600" aria-hidden="true" />
                <p className="text-[13px] font-medium text-blue-900">
                  <span className="font-bold" style={{ fontFamily: "'Montserrat', sans-serif" }}>Expected: 5–7 working days</span>
                  <span className="text-blue-700 ml-1.5">— Nothing needed from you right now. We'll email you when approved.</span>
                </p>
              </div>
            )}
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
          className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 lg:col-span-7 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-gray-200 pb-4 mb-6">
            <h2 className="text-[17px] font-bold text-gray-900" style={{ fontFamily: "'Montserrat', sans-serif" }}>
              Filing updates
            </h2>
            <button
              type="button"
              onClick={() => void fetchApplication(activeApplication.id)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-gray-200 px-3.5 py-2 text-[13px] font-semibold text-gray-700 hover:bg-gray-50 hover:border-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 transition-all"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <ol className="space-y-5">
            {activeApplication.timeline.map((entry, idx) => (
              <li key={`${entry.timestamp}-${idx}`} className="relative flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex h-3 w-3 items-center justify-center rounded-full ring-4 ring-white ${
                      entry.status === 'approved'
                        ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                        : entry.status === 'queried' || entry.status === 'rejected'
                          ? 'bg-red-500 shadow-sm shadow-red-500/50'
                          : 'bg-blue-600 shadow-sm shadow-blue-600/50'
                    }`}
                    aria-hidden="true"
                  >
                    {idx === 0 && entry.status !== 'approved' && entry.status !== 'queried' && entry.status !== 'rejected' && (
                      <span className="animate-ping absolute h-3 w-3 rounded-full bg-blue-400 opacity-75"></span>
                    )}
                  </span>
                  {idx < activeApplication.timeline.length - 1 && (
                    <span className="mt-2 h-full w-0.5 bg-gradient-to-b from-gray-300 to-transparent" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 pb-2">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-1.5">
                    <p className="text-[14px] font-bold text-gray-900" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                      {entry.title}
                    </p>
                    <time className="font-mono text-[11.5px] tabular-nums text-gray-500 bg-gray-50 px-2 py-0.5 rounded">
                      {formatDateTime(entry.timestamp)}
                    </time>
                  </div>
                  <p className="text-[13px] leading-relaxed text-gray-600">{entry.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside
          aria-label="Your Filing Summary"
          className="rounded-2xl border border-gray-200 bg-gray-50 p-6 sm:p-7 lg:col-span-5 shadow-sm"
        >
          <h2 className="border-b border-gray-200 pb-4 text-[17px] font-bold text-gray-900 mb-5" style={{ fontFamily: "'Montserrat', sans-serif" }}>
            Filing summary
          </h2>

          <dl className="space-y-4">
            <div className="rounded-lg bg-white/60 backdrop-blur-sm p-3.5 border border-gray-200/50">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">Business Name</dt>
              <dd className="text-[14px] font-bold text-gray-900" style={{ fontFamily: "'Montserrat', sans-serif" }}>{activeApplication.proposedName}</dd>
            </div>
            <div className="rounded-lg bg-white/60 backdrop-blur-sm p-3.5 border border-gray-200/50">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">Name Reservation Code</dt>
              <dd className="text-[13px] font-mono font-semibold tabular-nums text-gray-900">
                {activeApplication.avCode ?? 'Pending'}
              </dd>
            </div>
            {activeApplication.bnNumber && (
              <div className="rounded-lg bg-emerald-50 p-3.5 border border-emerald-200">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 mb-1">BN Number</dt>
                <dd className="text-[14px] font-mono font-bold tabular-nums text-emerald-800" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                  {activeApplication.bnNumber}
                </dd>
              </div>
            )}
            <div className="rounded-lg bg-white/60 backdrop-blur-sm p-3.5 border border-gray-200/50">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">All-in Fee</dt>
              <dd className="text-[14px] font-bold tabular-nums text-gray-900" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                {formatNgn(activeApplication.feeAmount)} <span className="text-gray-500 text-[12px] font-normal">·</span>{' '}
                <span className={`text-[12px] font-semibold ${activeApplication.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {activeApplication.paymentStatus === 'paid' ? 'Paid' : 'Payment due'}
                </span>
              </dd>
            </div>
            {activeApplication.businessInfo && (
              <div className="rounded-lg bg-white/60 backdrop-blur-sm p-3.5 border border-gray-200/50">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">Business Address</dt>
                <dd className="text-[13px] leading-relaxed text-gray-700">
                  {activeApplication.businessInfo.address}, {activeApplication.businessInfo.city},{' '}
                  {activeApplication.businessInfo.state}
                </dd>
              </div>
            )}
            {proprietor && (
              <div className="rounded-lg bg-white/60 backdrop-blur-sm p-3.5 border border-gray-200/50">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">Business Owner</dt>
                <dd className="text-[13px] leading-relaxed text-gray-700">
                  {proprietor.fullName} <span className="text-gray-400">·</span> <span className="font-mono text-[12px] tabular-nums">ID ****{proprietor.idNumberLast4}</span>
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>

    </div>
  );
}
