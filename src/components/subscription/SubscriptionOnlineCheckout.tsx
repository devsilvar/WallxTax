import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '@/lib/axios.ts';
import type {
  PlanOption,
  PlanPricingDetails,
} from '@/components/subscription/subscriptionPlans.ts';

const E2E_SCRIPT_URL = 'https://web.end2endpay.com/v2/e2e.web.js';
export const PENDING_E2E_STORAGE_KEY = 'wallx_pending_e2e_intent';

interface E2eCallbackPayload {
  status?: string;
  message?: string;
  reference?: string;
  transaction_reference?: string;
  txRef?: string;
  [key: string]: unknown;
}

interface E2eCallbacks {
  onSuccess?: (res: E2eCallbackPayload) => void;
  onError?: (err: E2eCallbackPayload | string) => void;
  onCancel?: (msg: E2eCallbackPayload | string) => void;
}

interface E2eSdkInstance {
  initPayment: (
    amount: number,
    currency: string,
    reference: string,
    email: string,
    callbacks: E2eCallbacks,
  ) => void;
}

type E2eSdkConstructor = new (apiKey: string, accessToken: string) => E2eSdkInstance;

declare global {
  interface Window {
    end2endPay?: E2eSdkConstructor;
  }
}

export interface PendingOnlineIntent {
  id: string;
  reference: string;
  planTier: string;
  billingCycle: string;
  providerReference?: string | null;
  netAmount: number;
  processingFee: number;
  grossAmount: number;
  status: string;
}

interface StoredRecoveryIntent {
  userId?: string | null;
  intentId?: string;
  reference?: string;
  gatewayReference?: string;
  planTier?: string;
  savedAt: string;
}

interface CheckoutQuotePreview {
  intentId: string;
  reference: string;
  netAmount: number;
  processingFee: number;
  grossAmount: number;
  feeBearer: 'payer_charged' | 'merchant_deducted';
  currency: string;
  email: string;
  sdkPublicKey: string;
  sdkAccessToken: string;
}

interface SubscriptionOnlineCheckoutProps {
  userId?: string | null;
  userEmail?: string | null;
  activeBusinessId?: string | null;
  selectedPlan: PlanOption;
  selectedPricing: PlanPricingDetails;
  feeBearer: 'payer_charged' | 'merchant_deducted';
  initialPendingIntent: PendingOnlineIntent | null;
  onPaymentCompleted: () => Promise<void>;
}

export function cleanupStalePaymentModal(): void {
  const nodes = document.querySelectorAll('#paymentModal');
  nodes.forEach((node) => node.remove());
}

function loadE2eSdkScript(): Promise<E2eSdkConstructor> {
  if (typeof window.end2endPay === 'function') {
    return Promise.resolve(window.end2endPay);
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${E2E_SCRIPT_URL}"]`,
    );
    if (existing) {
      const waitCheck = () => {
        if (typeof window.end2endPay === 'function') {
          resolve(window.end2endPay);
        } else {
          reject(new Error('End2EndPay SDK loaded, but window.end2endPay is unavailable.'));
        }
      };
      existing.addEventListener('load', waitCheck, { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load End2EndPay v2 checkout script.')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = E2E_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (typeof window.end2endPay === 'function') {
        resolve(window.end2endPay);
      } else {
        reject(new Error('End2EndPay SDK did not initialize window.end2endPay.'));
      }
    };
    script.onerror = () => reject(new Error('Failed to download End2EndPay v2 checkout script.'));
    document.head.appendChild(script);
  });
}

function extractGatewayRef(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const obj = payload as Record<string, unknown>;
  const candidate =
    obj.reference ?? obj.transaction_reference ?? obj.txRef ?? '';
  return typeof candidate === 'string' ? candidate.trim() : '';
}

function readStoredRecovery(userId?: string | null): StoredRecoveryIntent | null {
  try {
    const raw = localStorage.getItem(PENDING_E2E_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRecoveryIntent;
    if (parsed.userId && userId && parsed.userId !== userId) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredRecovery(data: StoredRecoveryIntent): void {
  try {
    localStorage.setItem(PENDING_E2E_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function clearStoredRecovery(): void {
  try {
    localStorage.removeItem(PENDING_E2E_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export default function SubscriptionOnlineCheckout({
  userId,
  userEmail,
  activeBusinessId,
  selectedPlan,
  selectedPricing,
  feeBearer,
  initialPendingIntent,
  onPaymentCompleted,
}: SubscriptionOnlineCheckoutProps) {
  const [phase, setPhase] = useState<'idle' | 'launching' | 'verifying' | 'paid' | 'discrepancy' | 'failed'>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [activeIntentId, setActiveIntentId] = useState<string | null>(initialPendingIntent?.id ?? null);
  const [activeReference, setActiveReference] = useState<string | null>(initialPendingIntent?.reference ?? null);
  const [gatewayRef, setGatewayRef] = useState<string>(initialPendingIntent?.providerReference ?? '');
  const [manualRefInput, setManualRefInput] = useState<string>(initialPendingIntent?.providerReference ?? '');
  const [showManualVerify, setShowManualVerify] = useState<boolean>(false);
  const [verifyingBusy, setVerifyingBusy] = useState<boolean>(false);
  const [quotePreview, setQuotePreview] = useState<{
    netAmount: number;
    processingFee: number;
    grossAmount: number;
    feeBearer: 'payer_charged' | 'merchant_deducted';
  }>({
    netAmount: initialPendingIntent?.netAmount ?? selectedPricing.amount,
    processingFee: initialPendingIntent?.processingFee ?? 0,
    grossAmount: initialPendingIntent?.grossAmount ?? selectedPricing.amount,
    feeBearer,
  });

  const launchingRef = useRef(false);
  const mountedRef = useRef(true);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasAutoRecoveredRef = useRef(false);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopPolling();
      cleanupStalePaymentModal();
    };
  }, [stopPolling]);

  useEffect(() => {
    setQuotePreview((prev) => ({
      netAmount: selectedPricing.amount,
      processingFee: feeBearer === 'payer_charged' ? 0 : prev.processingFee,
      grossAmount: feeBearer === 'payer_charged' ? selectedPricing.amount : prev.grossAmount,
      feeBearer,
    }));
  }, [selectedPricing.amount, feeBearer]);

  const verifyGatewayReference = useCallback(
    async (refToVerify: string, intentIdOverride?: string | null, referenceOverride?: string | null) => {
      const trimmed = refToVerify.trim();
      if (!trimmed) {
        toast.error('Please enter your End2EndPay transaction reference.');
        return;
      }

      setVerifyingBusy(true);
      try {
        const res = await api.post('/subscription/pay/verify', {
          ...(intentIdOverride ? { intentId: intentIdOverride } : {}),
          ...(referenceOverride ? { reference: referenceOverride } : {}),
          gatewayReference: trimmed,
        });

        if (!mountedRef.current) return;
        const result = res.data?.data;
        const nextStatus = result?.status;

        if (nextStatus === 'paid') {
          stopPolling();
          clearStoredRecovery();
          setGatewayRef(result.providerReference || trimmed);
          setPhase('paid');
          setStatusMessage('Payment confirmed and subscription activated.');
          await onPaymentCompleted();
          if (!result.alreadyCompleted) {
            toast.success(`${selectedPlan.name} activated!`);
          }
          return;
        }

        if (nextStatus === 'discrepancy') {
          stopPolling();
          clearStoredRecovery();
          setGatewayRef(result.providerReference || trimmed);
          setPhase('discrepancy');
          setStatusMessage(
            result.message ||
              'Payment flagged for billing review. Please contact support with your reference.',
          );
          return;
        }

        if (nextStatus === 'failed') {
          stopPolling();
          setPhase('failed');
          setStatusMessage(result.message || 'Transaction was not approved by the gateway.');
          return;
        }

        // Still pending bank confirmation -> enter verifying polling
        setActiveIntentId(result?.intentId ?? intentIdOverride ?? null);
        setActiveReference(result?.reference ?? referenceOverride ?? null);
        setGatewayRef(result?.providerReference || trimmed);
        setPhase('verifying');
        setStatusMessage(
          result?.message ||
            'Awaiting bank confirmation. We will keep checking automatically.',
        );
      } catch (err) {
        if (!mountedRef.current) return;
        toast.error(getErrorMessage(err, 'Could not verify payment reference.'));
      } finally {
        if (mountedRef.current) {
          setVerifyingBusy(false);
        }
      }
    },
    [onPaymentCompleted, selectedPlan.name, stopPolling],
  );

  // Auto-poll every 5 seconds while in `verifying` state with a captured gatewayRef
  useEffect(() => {
    if (phase !== 'verifying' || !gatewayRef) {
      stopPolling();
      return;
    }

    let attempts = 0;
    const maxAttempts = 36; // ~3 minutes
    pollTimerRef.current = setInterval(() => {
      attempts += 1;
      if (attempts > maxAttempts) {
        stopPolling();
        return;
      }
      void verifyGatewayReference(gatewayRef, activeIntentId, activeReference);
    }, 5000);

    return () => {
      stopPolling();
    };
  }, [phase, gatewayRef, activeIntentId, activeReference, stopPolling, verifyGatewayReference]);

  // Recover unfinished checkout from localStorage or server /pay/pending once on mount
  useEffect(() => {
    if (hasAutoRecoveredRef.current) return;
    hasAutoRecoveredRef.current = true;

    const stored = readStoredRecovery(userId);
    if (stored?.gatewayReference) {
      setActiveIntentId(stored.intentId ?? initialPendingIntent?.id ?? null);
      setActiveReference(stored.reference ?? initialPendingIntent?.reference ?? null);
      setGatewayRef(stored.gatewayReference);
      setManualRefInput(stored.gatewayReference);
      setShowManualVerify(true);
      void verifyGatewayReference(
        stored.gatewayReference,
        stored.intentId ?? initialPendingIntent?.id,
        stored.reference ?? initialPendingIntent?.reference,
      );
      return;
    }

    if (initialPendingIntent?.providerReference) {
      setActiveIntentId(initialPendingIntent.id);
      setActiveReference(initialPendingIntent.reference);
      setGatewayRef(initialPendingIntent.providerReference);
      setManualRefInput(initialPendingIntent.providerReference);
      setShowManualVerify(true);
      void verifyGatewayReference(
        initialPendingIntent.providerReference,
        initialPendingIntent.id,
        initialPendingIntent.reference,
      );
      return;
    }

    if (initialPendingIntent && (initialPendingIntent.status === 'pending' || initialPendingIntent.status === 'verifying')) {
      setActiveIntentId(initialPendingIntent.id);
      setActiveReference(initialPendingIntent.reference);
      setShowManualVerify(true);
    }
  }, [userId, initialPendingIntent, verifyGatewayReference]);

  const handleLaunchCheckout = async () => {
    if (launchingRef.current) return;
    launchingRef.current = true;
    setPhase('launching');
    setStatusMessage('');

    try {
      const initRes = await api.post('/subscription/pay/init', {
        planTier: selectedPlan.id,
        billingCycle: selectedPricing.cycle,
        ...(activeBusinessId ? { businessId: activeBusinessId } : {}),
      });

      const session = initRes.data?.data as CheckoutQuotePreview;
      if (!session?.intentId || !session?.sdkPublicKey || !session?.sdkAccessToken) {
        throw new Error('Incomplete online checkout session returned by server.');
      }

      if (!mountedRef.current) return;

      setActiveIntentId(session.intentId);
      setActiveReference(session.reference);
      setQuotePreview({
        netAmount: session.netAmount,
        processingFee: session.processingFee,
        grossAmount: session.grossAmount,
        feeBearer: session.feeBearer,
      });

      saveStoredRecovery({
        userId,
        intentId: session.intentId,
        reference: session.reference,
        planTier: selectedPlan.id,
        savedAt: new Date().toISOString(),
      });

      const SdkClass = await loadE2eSdkScript();
      if (!mountedRef.current) return;

      cleanupStalePaymentModal();

      const sdk = new SdkClass(session.sdkPublicKey, session.sdkAccessToken);
      sdk.initPayment(
        session.grossAmount,
        session.currency || 'NGN',
        session.reference,
        session.email || userEmail || '',
        {
          onSuccess: (res) => {
            launchingRef.current = false;
            const ref = extractGatewayRef(res);
            if (!ref) {
              setPhase('idle');
              setShowManualVerify(true);
              toast.error('Payment completed, please enter your transaction reference to verify.');
              return;
            }
            saveStoredRecovery({
              userId,
              intentId: session.intentId,
              reference: session.reference,
              gatewayReference: ref,
              planTier: selectedPlan.id,
              savedAt: new Date().toISOString(),
            });
            setGatewayRef(ref);
            setManualRefInput(ref);
            setPhase('verifying');
            void verifyGatewayReference(ref, session.intentId, session.reference);
          },
          onError: (err) => {
            launchingRef.current = false;
            const ref = extractGatewayRef(err);
            if (ref) {
              // Transfer timeout / async confirmation still carries the reference;
              // immediately attach and verify S2S so polling & cron can settle it.
              saveStoredRecovery({
                userId,
                intentId: session.intentId,
                reference: session.reference,
                gatewayReference: ref,
                planTier: selectedPlan.id,
                savedAt: new Date().toISOString(),
              });
              setGatewayRef(ref);
              setManualRefInput(ref);
              setShowManualVerify(true);
              setPhase('verifying');
              void verifyGatewayReference(ref, session.intentId, session.reference);
              return;
            }
            setPhase('failed');
            const errMsg =
              typeof err === 'string'
                ? err
                : (err?.message as string) || 'Payment could not be completed.';
            setStatusMessage(errMsg);
            toast.error(errMsg);
          },
          onCancel: () => {
            launchingRef.current = false;
            setPhase('idle');
            setStatusMessage('Checkout cancelled. You can retry payment or verify a completed reference below.');
          },
        },
      );
    } catch (err) {
      launchingRef.current = false;
      if (!mountedRef.current) return;
      setPhase('idle');
      toast.error(getErrorMessage(err, 'Unable to initialize online checkout.'));
    }
  };

  if (phase === 'paid') {
    return (
      <div className='rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 text-center space-y-4'>
        <div className='mx-auto h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center'>
          <CheckCircle2 className='h-7 w-7' />
        </div>
        <div className='space-y-1'>
          <h3 className='text-lg font-bold text-gray-900'>
            {selectedPlan.name} Activated
          </h3>
          <p className='text-xs sm:text-sm text-gray-700 max-w-md mx-auto'>
            Your online payment has been verified and your subscription is active immediately.
          </p>
        </div>
        {gatewayRef && (
          <div className='inline-block rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-mono text-gray-800'>
            Ref: {gatewayRef}
          </div>
        )}
        <div className='pt-2 flex flex-wrap items-center justify-center gap-3'>
          <Link
            to='/dashboard'
            className='inline-flex items-center gap-1.5 rounded-full bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 text-xs font-bold transition-colors'
          >
            <span>Go to Dashboard</span>
            <ArrowRight className='h-3.5 w-3.5' />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
      {/* Left: Price & Fee Transparency Summary */}
      <div className='lg:col-span-5 rounded-xl border border-gray-200/90 bg-white p-6 space-y-4'>
        <div className='flex items-center justify-between pb-3 border-b border-gray-100'>
          <div className='flex items-center gap-2.5'>
            <div className='h-9 w-9 rounded-lg bg-primary-50 text-primary-700 flex items-center justify-center'>
              <CreditCard className='h-5 w-5' />
            </div>
            <div>
              <h3 className='text-sm font-bold text-gray-900'>Instant Online Payment</h3>
              <p className='text-xs text-gray-500'>Card · Bank Transfer · USSD · OPay</p>
            </div>
          </div>
          <span className='inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200'>
            <ShieldCheck className='h-3 w-3' />
            Instant
          </span>
        </div>

        <div className='rounded-lg border border-gray-100 divide-y divide-gray-100 text-[13px]'>
          <div className='flex items-center justify-between gap-3 p-3'>
            <span className='text-gray-600'>Plan Price</span>
            <span className='font-semibold text-gray-900 tabular-nums'>
              ₦{quotePreview.netAmount.toLocaleString()}
            </span>
          </div>
          {quotePreview.feeBearer === 'merchant_deducted' && quotePreview.processingFee > 0 ? (
            <>
              <div className='flex items-center justify-between gap-3 p-3'>
                <span className='text-gray-600'>Processing Fee</span>
                <span className='font-semibold text-gray-900 tabular-nums'>
                  ₦{quotePreview.processingFee.toLocaleString()}
                </span>
              </div>
              <div className='flex items-center justify-between gap-3 p-3 bg-gray-50/70'>
                <span className='font-semibold text-gray-900'>Total Due</span>
                <span className='font-extrabold text-primary-700 text-sm tabular-nums'>
                  ₦{quotePreview.grossAmount.toLocaleString()}
                </span>
              </div>
            </>
          ) : (
            <div className='p-3 bg-gray-50/60 text-xs text-gray-600'>
              End2EndPay adds its applicable checkout processing fee based on your chosen channel (Card, Transfer, USSD, or OPay).
            </div>
          )}
        </div>

        <div className='rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2'>
          <Clock className='h-4 w-4 shrink-0 text-amber-700 mt-0.5' />
          <span>
            Keep this window open until confirmation completes — especially for Bank Transfer (usually 30–75 seconds).
          </span>
        </div>
      </div>

      {/* Right: Checkout Launcher & Recovery Controls */}
      <div className='lg:col-span-7 rounded-xl border border-gray-200/90 bg-white p-6 space-y-5'>
        <div className='pb-3 border-b border-gray-100'>
          <h2 className='text-sm font-semibold text-gray-900'>
            Pay for {selectedPlan.name}
          </h2>
          <p className='text-xs text-gray-600 mt-1'>
            Encrypted checkout hosted by End2EndPay. Your subscription activates automatically as soon as server verification succeeds.
          </p>
        </div>

        {phase === 'verifying' && (
          <div className='rounded-lg border border-primary-200 bg-primary-50/60 p-4 space-y-2.5'>
            <div className='flex items-center gap-2 text-primary-800 font-semibold text-xs'>
              <Loader2 className='h-4 w-4 animate-spin' />
              <span>Confirming payment with gateway…</span>
            </div>
            <p className='text-xs text-gray-700'>{statusMessage}</p>
            {gatewayRef && (
              <p className='text-[11px] font-mono text-gray-600'>Reference: {gatewayRef}</p>
            )}
            <button
              type='button'
              disabled={verifyingBusy}
              onClick={() => void verifyGatewayReference(gatewayRef, activeIntentId, activeReference)}
              className='inline-flex items-center gap-1.5 rounded-full bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white px-4 py-1.5 text-xs font-bold transition-colors'
            >
              <RefreshCw className={`h-3.5 w-3.5 ${verifyingBusy ? 'animate-spin' : ''}`} />
              <span>Check Status Now</span>
            </button>
          </div>
        )}

        {phase === 'discrepancy' && (
          <div className='rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-1.5 text-xs text-amber-950'>
            <div className='flex items-center gap-1.5 font-bold'>
              <AlertTriangle className='h-4 w-4 text-amber-700' />
              <span>Manual Verification Required</span>
            </div>
            <p>{statusMessage}</p>
            {gatewayRef && <p className='font-mono text-[11px]'>Reference: {gatewayRef}</p>}
          </div>
        )}

        {phase === 'failed' && statusMessage && (
          <div className='rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800'>
            {statusMessage}
          </div>
        )}

        {phase === 'idle' && statusMessage && (
          <div className='rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700'>
            {statusMessage}
          </div>
        )}

        <button
          type='button'
          disabled={phase === 'launching' || verifyingBusy}
          onClick={() => void handleLaunchCheckout()}
          className='w-full py-3.5 px-6 rounded-full bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white font-bold text-xs sm:text-sm shadow-md shadow-primary-900/15 transition-all flex items-center justify-center gap-2'
        >
          {phase === 'launching' ? (
            <>
              <Loader2 className='h-4 w-4 animate-spin' />
              <span>Opening Secure Checkout…</span>
            </>
          ) : (
            <>
              <CreditCard className='h-4 w-4' />
              <span>Pay ₦{quotePreview.grossAmount.toLocaleString()} Online Now</span>
              <ArrowRight className='h-4 w-4' />
            </>
          )}
        </button>

        {/* Recovery panel for closed tabs / 160s transfer timeouts */}
        <div className='pt-3 border-t border-gray-100 space-y-3'>
          <button
            type='button'
            onClick={() => setShowManualVerify((v) => !v)}
            className='text-xs font-semibold text-primary-700 hover:text-primary-900 underline'
          >
            {showManualVerify ? 'Hide reference verification' : 'Already paid or timed out? Verify Reference'}
          </button>

          {showManualVerify && (
            <div className='rounded-lg border border-gray-200 bg-gray-50/70 p-3.5 space-y-2.5'>
              <label
                htmlFor='e2e-manual-verify-ref'
                className='block text-xs font-semibold text-gray-700'
              >
                Enter End2EndPay Transaction Reference
              </label>
              <div className='flex flex-col sm:flex-row gap-2'>
                <input
                  id='e2e-manual-verify-ref'
                  type='text'
                  value={manualRefInput}
                  onChange={(e) => setManualRefInput(e.target.value)}
                  placeholder='e.g. 1796827745531OSfEy0nyuIiK'
                  className='flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500'
                />
                <button
                  type='button'
                  disabled={verifyingBusy || !manualRefInput.trim()}
                  onClick={() =>
                    void verifyGatewayReference(manualRefInput, activeIntentId, activeReference)
                  }
                  className='inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition-colors'
                >
                  {verifyingBusy ? (
                    <Loader2 className='h-3.5 w-3.5 animate-spin' />
                  ) : (
                    <RefreshCw className='h-3.5 w-3.5' />
                  )}
                  <span>Verify Reference</span>
                </button>
              </div>
              {activeReference && (
                <p className='text-[11px] text-gray-500 font-mono'>
                  Checkout Session: {activeReference}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
