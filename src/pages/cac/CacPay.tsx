import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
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
        setPayError(getErrorMessage(err, 'Could not confirm your Paystack payment reference.'));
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
      setPayError(getErrorMessage(err, 'Unable to confirm payment right now. Please try again.'));
    } finally {
      setPaying(false);
    }
  }

  if ((detailLoading || paying) && !activeApplication) {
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
        title="One-Time Registration Payment"
        subtitle="Pay once to hold your business name and unlock your simple registration form."
        application={activeApplication}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Fee Summary"
          className="rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
            <div>
              <h2 className="font-heading text-base font-semibold text-ink">
                Fee summary
              </h2>
              <p className="mt-0.5 font-mono text-[11.5px] tabular-nums text-ink-subtle">
                Ref: {activeApplication.paystackRef ?? 'Assigned on payment'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
              <Lock className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
              Paystack Secured
            </span>
          </div>

          <dl className="divide-y divide-hairline text-xs sm:text-[13px]">
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-ink-muted">Business Name</dt>
              <dd className="font-medium text-ink sm:text-right">{activeApplication.proposedName}</dd>
            </div>
            {activeApplication.alternateName && (
              <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-ink-muted">Backup Name</dt>
                <dd className="text-ink sm:text-right">{activeApplication.alternateName}</dd>
              </div>
            )}
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-ink-muted">Name Hold Code</dt>
              <dd className="font-mono text-xs font-medium tabular-nums text-ink sm:text-right">
                {activeApplication.avCode ?? 'Held after payment'}
              </dd>
            </div>
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-ink-muted">Business Activity</dt>
              <dd className="text-ink-muted sm:text-right">
                {activeApplication.natureOfBusiness ?? 'General Trading'}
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

          {isMockProvider && (
            <p className="mt-4 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-xs text-ink-muted">
              Sandbox mode active — clicking pay confirms your test payment immediately so you can try the form, uploads, and specialist review.
            </p>
          )}

          {payError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-xs font-medium text-danger-800"
            >
              {payError}
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            <Button
              type="button"
              variant="primary"
              size="md"
              subscriptionExempt
              isLoading={paying}
              data-testid="cac-pay-confirm-btn"
              onClick={() => void handleConfirmPayment()}
              className="min-h-[44px] w-full rounded-full text-sm font-medium"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              <span>Pay {formatNgn(activeApplication.feeAmount)} &amp; Unlock Form</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <div className="text-center">
              <button
                type="button"
                disabled={paying}
                onClick={() => void handleConfirmPayment()}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-3 text-xs font-medium text-ink-muted transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50"
              >
                Already completed Paystack payment? Check receipt
              </button>
            </div>
          </div>
        </section>

        <aside
          aria-label="What happens after payment"
          className="space-y-4 rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-hairline pb-3.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="font-heading text-sm font-semibold text-ink">
              What unlocks right away
            </h2>
          </div>

          <ul className="space-y-3 text-xs leading-relaxed text-ink-muted">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                <strong className="font-medium text-ink">Simple guided form:</strong> Fill your business and owner details at your pace — progress saves automatically.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                <strong className="font-medium text-ink">3 quick phone photos:</strong> Government photo ID, clear passport photo, and signature on plain white paper.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                <strong className="font-medium text-ink">Personal specialist review:</strong> Every filing is reviewed by a real person, not a bot — and fixes cost nothing extra.
              </span>
            </li>
          </ul>

          <div className="border-t border-hairline pt-2">
            <Link
              to="/cac/search"
              className="inline-flex min-h-[44px] items-center rounded-lg px-1 text-xs font-medium text-primary-700 hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Use a different business name instead
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
