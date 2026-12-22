import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { formatNgn } from '@/lib/format.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';

export default function CacPay() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const config = useCacStore((s) => s.config);
  const activeApplication = useCacStore((s) => s.activeApplication);
  const detailLoading = useCacStore((s) => s.detailLoading);
  const detailError = useCacStore((s) => s.detailError);
  const fetchApplication = useCacStore((s) => s.fetchApplication);
  const verifyPayment = useCacStore((s) => s.verifyPayment);

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const autoVerifiedRef = useRef(false);

  const callbackRef = searchParams.get('reference') || searchParams.get('trxref');

  useEffect(() => {
    if (!id || callbackRef) return;
    void fetchApplication(id);
  }, [id, callbackRef, fetchApplication]);

  useEffect(() => {
    if (!id || !callbackRef || autoVerifiedRef.current) return;
    autoVerifiedRef.current = true;
    setPaying(true);
    verifyPayment(id, callbackRef)
      .then((updated) => {
        if (updated.status === 'awaiting_details') {
          navigate(`/cac/apply/${updated.id}`, { replace: true });
        } else {
          navigate(`/cac/track/${updated.id}`, { replace: true });
        }
      })
      .catch((err: unknown) => {
        setPayError(getErrorMessage(err, 'Could not verify Paystack callback reference.'));
        void fetchApplication(id);
      })
      .finally(() => setPaying(false));
  }, [id, callbackRef, verifyPayment, fetchApplication, navigate]);

  if (
    activeApplication &&
    activeApplication.id === id &&
    activeApplication.paymentStatus === 'paid'
  ) {
    const dest =
      activeApplication.status === 'awaiting_details'
        ? `/cac/apply/${activeApplication.id}`
        : `/cac/track/${activeApplication.id}`;
    return <Navigate to={dest} replace />;
  }

  async function handleConfirmPayment() {
    if (!id || !activeApplication) return;
    setPayError(null);
    setPaying(true);
    try {
      const updated = await verifyPayment(id, activeApplication.paystackRef ?? undefined);
      if (updated.status === 'awaiting_details') {
        navigate(`/cac/apply/${updated.id}`);
      } else {
        navigate(`/cac/track/${updated.id}`);
      }
    } catch (err: unknown) {
      setPayError(getErrorMessage(err, 'Unable to settle the statutory fee. Please try again.'));
    } finally {
      setPaying(false);
    }
  }

  if ((detailLoading || paying) && !activeApplication) {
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
        onRetry={() => {
          if (id) void fetchApplication(id);
        }}
      />
    );
  }

  if (!activeApplication) {
    return (
      <ErrorState
        message="This CAC application could not be found."
        onRetry={() => navigate('/cac/search')}
      />
    );
  }

  const isMockProvider = (config?.provider ?? 'mock') === 'mock';

  return (
    <div>
      <CacDossierHeader
        currentStage={2}
        title="Pay the One-Time Filing Fee"
        subtitle="Your name is reserved with an Availability Code. One payment settles everything — and unlocks Form CAC-BN1."
        application={activeApplication}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Statutory Payment Breakdown"
          className="rounded-xl border border-[#e6e8ec] bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f3f5] pb-4">
            <div>
              <h2 className="font-heading text-[15px] font-semibold text-[#0f1115]">
                Filing Fee Summary
              </h2>
              <p className="mt-0.5 font-mono text-[11.5px] tabular-nums text-gray-500">
                Ref: {activeApplication.paystackRef ?? 'Generated on confirmation'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
              <Lock className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
              Paystack Secured
            </span>
          </div>

          <dl className="divide-y divide-[#f1f3f5] text-[13px]">
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-gray-500">Proposed Business Name</dt>
              <dd className="font-medium text-[#0f1115]">{activeApplication.proposedName}</dd>
            </div>
            {activeApplication.alternateName && (
              <div className="flex items-center justify-between py-3.5">
                <dt className="text-gray-500">Alternate Backup Name</dt>
                <dd className="text-gray-700">{activeApplication.alternateName}</dd>
              </div>
            )}
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-gray-500">Availability Reservation Code</dt>
              <dd className="font-mono text-xs font-medium tabular-nums text-[#0f1115]">
                {activeApplication.avCode ?? 'Staged'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-gray-500">Nature of Business</dt>
              <dd className="text-right text-gray-700">
                {activeApplication.natureOfBusiness ?? 'General Trading'}
              </dd>
            </div>
            <div className="flex items-center justify-between pt-4 pb-1">
              <dt className="font-medium text-[#0f1115]">Total Statutory Registration Fee</dt>
              <dd
                data-testid="cac-checkout-amount"
                className="font-heading text-lg font-semibold tabular-nums text-[#0f1115] sm:text-[20px]"
              >
                {formatNgn(activeApplication.feeAmount)}
              </dd>
            </div>
          </dl>

          {isMockProvider && (
            <p className="mt-4 rounded-lg border border-[#e6e8ec] bg-[#fafafa] px-3.5 py-2.5 text-[12px] text-gray-600">
              Sandbox mode active — confirming here settles the statutory receipt immediately so you can test Form CAC-BN1, uploads, and examiner review.
            </p>
          )}

          {payError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {payError}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="primary"
              size="md"
              subscriptionExempt
              isLoading={paying}
              data-testid="cac-pay-confirm-btn"
              onClick={() => void handleConfirmPayment()}
              className="min-h-[42px] w-full rounded-full text-[13px] font-medium sm:flex-1"
            >
              <CreditCard className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
              <span>Pay {formatNgn(activeApplication.feeAmount)} &amp; Unlock Form</span>
              <ArrowRight className="ml-2 h-3.5 w-3.5" aria-hidden="true" />
            </Button>

            <button
              type="button"
              disabled={paying}
              onClick={() => void handleConfirmPayment()}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#e6e8ec] bg-white px-5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verify Receipt</span>
            </button>
          </div>
        </section>

        <aside
          aria-label="What Unlocks After Payment"
          className="space-y-4 rounded-xl border border-[#e6e8ec] bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-[#f1f3f5] pb-3.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="font-heading text-[14px] font-semibold text-[#0f1115]">
              What Unlocks After Settlement
            </h2>
          </div>

          <ul className="space-y-3 text-[12.5px] leading-relaxed text-gray-600">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                <strong className="font-medium text-[#0f1115]">Step-by-step Form CAC-BN1:</strong> Complete Business &amp; Sole Proprietor KYC with automatic draft persistence across browser reloads.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                <strong className="font-medium text-[#0f1115]">KYC Document Slots:</strong> Attach Government ID, Passport Photo, and Specimen Signature (max 5 MB each).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                <strong className="font-medium text-[#0f1115]">Zero Extra Query Fees:</strong> Amend and resubmit cleanly inside your tracker if an examiner asks for clarity.
              </span>
            </li>
          </ul>

          <div className="border-t border-[#f1f3f5] pt-3">
            <Link
              to="/cac/search"
              className="text-xs font-medium text-primary-700 hover:text-primary-800"
            >
              Change Business Name before paying →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
