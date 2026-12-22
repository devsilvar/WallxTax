import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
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
  NIGERIAN_STATES,
  getNextRouteForApplication,
} from '@/components/cac/cacData.ts';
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
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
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
        title="No Business Name applications yet"
        message="Run a free Name Check to inspect CAMA rules and existing Nigerian registrations."
      >
        <Link
          to="/cac/search"
          className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-full bg-primary-600 px-5 py-2 text-xs font-medium text-white hover:bg-primary-700"
        >
          <span>Search Business Name</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </EmptyState>
    );
  }

  return (
    <div className="divide-y divide-[#f1f3f5] rounded-xl border border-[#e6e8ec] bg-white">
      {applications.map((app) => {
        const next = getNextRouteForApplication(app);
        return (
          <div
            key={app.id}
            className="flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-[#fafafa] sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-[13.5px] font-medium text-[#0f1115]">{app.proposedName}</p>
                <CacStatusBadge status={app.status} compact subtle />
              </div>
              <p className="text-[12px] text-gray-500">
                <span className="font-mono text-[11.5px] tabular-nums">
                  {app.bnNumber ?? app.avCode ?? 'No AV yet'}
                </span>
                {' · '}
                <span className="tabular-nums">{formatNgn(app.feeAmount)}</span>
                {' · Updated '}
                {formatDate(app.updatedAt)}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to={`/cac/track/${app.id}`}
                className="text-xs font-medium text-gray-600 hover:text-[#0f1115]"
              >
                Timeline
              </Link>
              {next.to !== `/cac/track/${app.id}` && (
                <Link
                  to={next.to}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:text-primary-800"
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
    'Signature specimen appears faint and business street address requires a specific plot/suite number.',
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
      <div>
        <CacDossierHeader
          currentStage={4}
          title="CAC Application Tracker"
          subtitle="Track examiner review milestones, resolve queries, and download issued certificates."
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
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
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
        message="This CAC application could not be loaded."
        onRetry={() => navigate('/cac/track')}
      />
    );
  }

  async function handleResubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeApplication) return;
    setActionError(null);

    if (!resolutionNote.trim() && amendedName.trim() === activeApplication.proposedName) {
      setActionError('Enter a brief note or adjust your Business Name/Address before resubmitting.');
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
        proposedName: amendedName.trim() || activeApplication.proposedName,
        resolutionNote: resolutionNote.trim() || 'Amended particulars per CAC examiner note.',
        businessInfo: updatedBusinessInfo,
      });
      setResolutionNote('');
    } catch (err: unknown) {
      setActionError(getErrorMessage(err, 'Could not resubmit query response.'));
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
      await downloadOfficialDocument(
        activeApplication.id,
        docKind,
        `${safeName}-${docKind}.svg`,
      );
    } catch (err: unknown) {
      setActionError(getErrorMessage(err, 'Download failed. Please retry.'));
    } finally {
      setDownloadingKind(null);
    }
  }

  const isMockProvider = (config?.provider ?? 'mock') === 'mock';
  const nextRoute = getNextRouteForApplication(activeApplication);
  const proprietor = activeApplication.proprietors?.[0];

  const pipelineNodes = [
    {
      key: 'name',
      label: 'Name Reserved',
      done: true,
      active: false,
    },
    {
      key: 'payment',
      label: 'Fee Confirmed',
      done: activeApplication.paymentStatus === 'paid',
      active: activeApplication.status === 'pending_payment',
    },
    {
      key: 'filing',
      label: 'Dossier Transmitted',
      done:
        activeApplication.status === 'submitted' ||
        activeApplication.status === 'queried' ||
        activeApplication.status === 'approved' ||
        activeApplication.status === 'rejected',
      active: activeApplication.status === 'awaiting_details',
    },
    {
      key: 'verdict',
      label:
        activeApplication.status === 'queried'
          ? 'Query Raised'
          : activeApplication.status === 'approved'
            ? 'BN Issued'
            : activeApplication.status === 'rejected'
              ? 'Declined'
              : 'Examiner Review',
      done: activeApplication.status === 'approved',
      active:
        activeApplication.status === 'submitted' ||
        activeApplication.status === 'queried' ||
        activeApplication.status === 'rejected',
    },
  ];

  return (
    <div className="space-y-6">
      <CacDossierHeader
        currentStage={4}
        title="Track Your Application"
        subtitle="Follow live milestones, answer any examiner query at no extra cost, and download your certificate once issued."
        application={activeApplication}
        backTo="/cac"
        backLabel="All CAC Filings"
      />

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          {actionError}
        </div>
      )}

      <section
        aria-label="Registration Stage Pipeline"
        className="overflow-hidden rounded-xl border border-[#e6e8ec] bg-white"
      >
        <div className="grid grid-cols-2 divide-y divide-[#f1f3f5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {pipelineNodes.map((node, index) => (
            <div key={node.key} className="px-4 py-3.5 text-xs">
              <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums text-gray-400">
                <span>0{index + 1}</span>
                {node.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                ) : activeApplication.status === 'queried' && node.key === 'verdict' ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                ) : activeApplication.status === 'rejected' && node.key === 'verdict' ? (
                  <XCircle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                ) : node.active ? (
                  <Clock className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-gray-300" aria-hidden="true" />
                )}
              </div>
              <p
                className={`mt-1 font-medium ${
                  node.done || node.active ? 'text-[#0f1115]' : 'text-gray-400'
                }`}
              >
                {node.label}
              </p>
            </div>
          ))}
        </div>

        {(activeApplication.status === 'pending_payment' ||
          activeApplication.status === 'awaiting_details') && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f3f5] bg-[#fafafa] px-4 py-3 text-xs sm:px-5">
            <p className="text-gray-600">
              {activeApplication.status === 'pending_payment'
                ? 'This filing still awaits its statutory registration fee.'
                : 'Statutory fee confirmed — complete the remaining Form CAC-BN1 sections to transmit to CAC.'}
            </p>
            <Link
              to={nextRoute.to}
              className="inline-flex items-center gap-1.5 font-medium text-primary-700 hover:text-primary-800"
            >
              <span>{nextRoute.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      {activeApplication.status === 'queried' && (
        <section
          aria-label="Respond to Examiner Query"
          data-testid="cac-query-panel"
          className="rounded-xl border border-rose-200 bg-white p-5 sm:p-6"
        >
          <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50/70 p-4">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-[14.5px] font-semibold text-rose-950">
                Action Required: CAC Examiner Query
              </h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-rose-900">
                {activeApplication.queryReason ??
                  'CAC requested clarification on your submitted dossier particulars.'}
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
                label="Principal Business Address"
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
                  className="min-h-[40px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-[#0f1115] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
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
                Examiner Response / Clarification Note
              </label>
              <textarea
                id="cac-resolution-note"
                rows={3}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Explain what you amended (zero extra payment required)"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-[#0f1115] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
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
                className="rounded-full px-5 text-[13px] font-medium"
              >
                <Send className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                <span>Resubmit Amendment to CAC</span>
              </Button>
              <button
                type="button"
                onClick={() => {
                  setAmendedAddress('Plot 28B Awolowo Road, Suite 4, Ikoyi');
                  setResolutionNote(
                    'Amended registered business address with exact plot and suite number per examiner query.',
                  );
                }}
                className="text-xs font-medium text-primary-700 hover:underline"
              >
                Fill sample response
              </button>
            </div>
          </form>
        </section>
      )}

      {activeApplication.status === 'approved' && (
        <CacCertificatePreview
          application={activeApplication}
          onDownload={handleDownload}
          downloadingKind={downloadingKind}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Filing Audit Timeline"
          className="rounded-xl border border-[#e6e8ec] bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-[#f1f3f5] pb-3.5">
            <h2 className="font-heading text-[14.5px] font-semibold text-[#0f1115]">
              Audit &amp; Registry Timeline
            </h2>
            <button
              type="button"
              onClick={() => void fetchApplication(activeApplication.id)}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#e6e8ec] px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-[#0f1115]"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <ol className="mt-4 space-y-4">
            {activeApplication.timeline.map((entry, idx) => (
              <li key={`${entry.timestamp}-${idx}`} className="relative flex gap-3.5">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full ${
                      entry.status === 'approved'
                        ? 'bg-emerald-600'
                        : entry.status === 'queried' || entry.status === 'rejected'
                          ? 'bg-rose-600'
                          : 'bg-primary-600'
                    }`}
                    aria-hidden="true"
                  />
                  {idx < activeApplication.timeline.length - 1 && (
                    <span className="mt-1.5 h-full w-px bg-[#f1f3f5]" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 pb-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[13px] font-medium text-[#0f1115]">{entry.title}</p>
                    <time className="font-mono text-[11px] tabular-nums text-gray-400">
                      {formatDateTime(entry.timestamp)}
                    </time>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-gray-500">{entry.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside
          aria-label="Filed Application Particulars"
          className="rounded-xl border border-[#e6e8ec] bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <h2 className="border-b border-[#f1f3f5] pb-3.5 font-heading text-[14.5px] font-semibold text-[#0f1115]">
            Filed Particulars
          </h2>

          <dl className="mt-2 divide-y divide-[#f1f3f5] text-xs">
            <div className="py-2.5">
              <dt className="text-[11px] text-gray-500">Business Name</dt>
              <dd className="mt-0.5 font-medium text-[#0f1115]">
                {activeApplication.proposedName}
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-[11px] text-gray-500">AV Reservation Code</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-[#0f1115]">
                {activeApplication.avCode ?? 'Pending'}
              </dd>
            </div>
            {activeApplication.bnNumber && (
              <div className="py-2.5">
                <dt className="text-[11px] text-gray-500">Issued BN Number</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums text-emerald-700">
                  {activeApplication.bnNumber}
                </dd>
              </div>
            )}
            <div className="py-2.5">
              <dt className="text-[11px] text-gray-500">Statutory Fee</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-[#0f1115]">
                {formatNgn(activeApplication.feeAmount)} ({activeApplication.paymentStatus})
              </dd>
            </div>
            {activeApplication.businessInfo && (
              <div className="py-2.5">
                <dt className="text-[11px] text-gray-500">Principal Business Address</dt>
                <dd className="mt-0.5 text-gray-700">
                  {activeApplication.businessInfo.address}, {activeApplication.businessInfo.city},{' '}
                  {activeApplication.businessInfo.state}
                </dd>
              </div>
            )}
            {proprietor && (
              <div className="py-2.5">
                <dt className="text-[11px] text-gray-500">Sole Proprietor</dt>
                <dd className="mt-0.5 text-gray-700">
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
            className="rounded-xl border border-dashed border-gray-300 bg-[#fafafa] p-4 sm:p-5"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex-1 space-y-2">
                <p className="text-xs font-medium text-gray-700">
                  Sandbox Examiner Simulation ({config?.provider ?? 'mock'})
                </p>
                <Input
                  label="Query Note (when testing Queried state)"
                  value={simQueryReason}
                  onChange={(e) => setSimQueryReason(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  subscriptionExempt
                  isLoading={simulating}
                  data-testid="cac-sim-query-btn"
                  onClick={() => void handleMockTransition('queried')}
                >
                  Simulate Query
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  subscriptionExempt
                  isLoading={simulating}
                  data-testid="cac-sim-approve-btn"
                  onClick={() => void handleMockTransition('approved')}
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
