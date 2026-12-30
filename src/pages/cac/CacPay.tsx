import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';

import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { formatNgn } from '@/lib/format.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import {
  areDocumentsComplete,
  isBusinessInfoComplete,
  isProprietorInfoComplete,
} from '@/components/cac/cacData.ts';

/**
 * Final stage (Stage 4): settles the all-in CAC fee after Company Info, Owner/Partner details,
 * and 3 KYC uploads are ready, then lodges the completed filing with our specialist.
 */
export default function CacPay() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const activeApplication = useCacStore((s) => s.activeApplication);
  const detailLoading = useCacStore((s) => s.detailLoading);
  const detailError = useCacStore((s) => s.detailError);
  const fetchApplication = useCacStore((s) => s.fetchApplication);
  const verifyPayment = useCacStore((s) => s.verifyPayment);
  const submitApplication = useCacStore((s) => s.submitApplication);

  const [confirming, setConfirming] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    void fetchApplication(id);
  }, [id, fetchApplication]);

  const hasMatchingApp = Boolean(activeApplication && activeApplication.id === id);

  if (hasMatchingApp && activeApplication) {
    if (
      activeApplication.status === 'submitted' ||
      activeApplication.status === 'approved' ||
      activeApplication.status === 'rejected'
    ) {
      return <Navigate to={`/cac/track/${activeApplication.id}`} replace />;
    }
    if (activeApplication.paymentStatus === 'paid') {
      const dest =
        activeApplication.status === 'awaiting_details' || activeApplication.status === 'queried'
          ? `/cac/apply/${activeApplication.id}`
          : `/cac/track/${activeApplication.id}`;
      return <Navigate to={dest} replace />;
    }
    if (
      !activeApplication.natureOfBusiness ||
      !isBusinessInfoComplete(activeApplication)
    ) {
      return <Navigate to={`/cac/info/${activeApplication.id}`} replace />;
    }
    if (
      !isProprietorInfoComplete(activeApplication) ||
      !areDocumentsComplete(activeApplication)
    ) {
      return <Navigate to={`/cac/apply/${activeApplication.id}`} replace />;
    }
  }

  async function handleConfirmPayment(): Promise<void> {
    if (!id || !activeApplication) return;
    setPayError(null);
    setConfirming(true);
    try {
      const updated = await verifyPayment(id, activeApplication.paystackRef ?? undefined);
      if (updated.status === 'awaiting_details') {
        try {
          const submitted = await submitApplication(updated.id);
          navigate(`/cac/track/${submitted?.id ?? updated.id}`);
          return;
        } catch {
          navigate(`/cac/apply/${updated.id}`);
          return;
        }
      }
      navigate(`/cac/track/${updated.id}`);
    } catch (err: unknown) {
      setPayError(
        getErrorMessage(err, 'Could not record your payment right now. Please try again.'),
      );
    } finally {
      setConfirming(false);
    }
  }

  if (!hasMatchingApp && (detailLoading || activeApplication)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailError && !hasMatchingApp) {
    return (
      <ErrorState
        message={detailError}
        onRetry={() => {
          if (id) void fetchApplication(id);
        }}
      />
    );
  }

  if (!activeApplication || !hasMatchingApp) {
    return (
      <ErrorState
        message="This CAC application could not be found."
        onRetry={() => navigate('/cac/search')}
      />
    );
  }

  const partnerCount = activeApplication.proprietors?.length ?? 1;
  const ownershipText =
    activeApplication.entityType === 'partnership'
      ? `Partnership (${partnerCount} partners)`
      : 'Sole Proprietorship';

  return (
    <div className="type-brand">
      <CacDossierHeader
        currentStage={4}
        title="Final Payment & Submission"
        subtitle="Your form and 3 documents are ready. Confirm the one-time fee below to submit your Business Name filing."
        application={activeApplication}
        backTo={`/cac/apply/${activeApplication.id}`}
        backLabel="Form & Uploads"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Fee Summary"
          className="rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
            <div>
              <h2 className="font-heading text-base font-semibold text-ink">Fee summary</h2>
              <p className="mt-0.5 font-mono text-[11.5px] tabular-nums text-ink-subtle">
                Ref: {activeApplication.paystackRef ?? 'Assigned on payment'}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-hairline text-xs sm:text-[13px]">
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-ink-muted">Business Name</dt>
              <dd className="font-medium text-ink sm:text-right">
                {activeApplication.proposedName}
              </dd>
            </div>
            {activeApplication.alternateName && (
              <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-ink-muted">Backup Name</dt>
                <dd className="text-ink sm:text-right">{activeApplication.alternateName}</dd>
              </div>
            )}
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-ink-muted">Ownership Structure</dt>
              <dd className="font-medium text-ink sm:text-right">{ownershipText}</dd>
            </div>
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-ink-muted">Business Activity</dt>
              <dd className="text-ink-muted sm:text-right">
                {activeApplication.natureOfBusiness ?? 'General Trading'}
              </dd>
            </div>
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-ink-muted">Form &amp; Documents</dt>
              <dd className="font-medium text-emerald-700 sm:text-right">
                Completed · 3/3 documents ready
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-ink px-5 py-4 text-white">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/60">
                Total all-in fee
              </p>
              <p className="text-[11.5px] text-white/60">
                Covers name check, CAC filing, certificate &amp; status report
              </p>
            </div>
            <p
              data-testid="cac-checkout-amount"
              className="font-heading text-[26px] font-semibold leading-tight tabular-nums tracking-[-0.02em] text-white"
            >
              {formatNgn(activeApplication.feeAmount)}
            </p>
          </div>

          {payError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-xs font-medium text-danger-800"
            >
              {payError}
            </div>
          )}

          <div className="mt-5">
            <Button
              type="button"
              variant="primary"
              size="md"
              subscriptionExempt
              isLoading={confirming}
              data-testid="cac-pay-confirm-btn"
              onClick={() => void handleConfirmPayment()}
              className="min-h-[44px] w-full rounded-full text-sm font-medium"
            >
              <span>
                Confirm Payment of {formatNgn(activeApplication.feeAmount)} &amp; Submit Application
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <p className="mt-2 text-center text-[11.5px] text-ink-subtle">
              Payment is recorded manually for now — online checkout arrives in a later release.
            </p>
          </div>
        </section>

        <aside
          aria-label="What happens after payment"
          className="space-y-4 rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-hairline pb-3.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="font-heading text-sm font-semibold text-ink">
              What happens after you pay
            </h2>
          </div>

          <ul className="space-y-3 text-xs leading-relaxed text-ink-muted">
            <li className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                <strong className="font-medium text-ink">Queued for specialist review:</strong> Your
                details and 3 documents go to our CAC filing desk. Your name is not reserved with CAC
                yet — please await confirmation.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                <strong className="font-medium text-ink">Manual verification &amp; filing:</strong>{' '}
                Every submission is reviewed by a real person who handles CAC availability
                reservation and filing — any minor query costs nothing extra.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                <strong className="font-medium text-ink">Await approval updates (5–7 working days):</strong>{' '}
                Follow progress on your tracker and receive updates here and by email once CAC
                completes processing.
              </span>
            </li>
          </ul>

          <div className="flex flex-wrap items-center gap-4 border-t border-hairline pt-2">
            <Link
              to={`/cac/apply/${activeApplication.id}`}
              className="inline-flex min-h-[44px] items-center rounded-lg px-1 text-xs font-medium text-primary-700 hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Edit form &amp; uploads
            </Link>
            <Link
              to={`/cac/info/${activeApplication.id}`}
              className="inline-flex min-h-[44px] items-center rounded-lg px-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Edit company information
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
