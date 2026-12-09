import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Copy, CreditCard, Eye, EyeOff, RefreshCw, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useDocumentTitle } from '@/components/marketing/useDocumentTitle.ts';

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

const E2E_SCRIPT_URL = 'https://web.end2endpay.com/v2/e2e.web.js';
const E2E_STATUS_QUERY_BASE =
  'https://end2endpay.com/wallet_service/api/v1/wallet-transaction/e2e/status-query/';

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
          reject(new Error('End2EndPay script loaded, but window.end2endPay is unavailable.'));
        }
      };
      existing.addEventListener('load', waitCheck, { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load End2EndPay v2 SDK script.')),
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
        reject(new Error('End2EndPay SDK did not register window.end2endPay.'));
      }
    };
    script.onerror = () => reject(new Error('Failed to download End2EndPay v2 SDK script.'));
    document.head.appendChild(script);
  });
}

function cleanupStaleModal(): void {
  const modal = document.getElementById('paymentModal');
  if (modal) {
    modal.remove();
  }
}

function resolveWebhookUrl(): string {
  const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');
  if (rawApiBase.startsWith('http://') || rawApiBase.startsWith('https://')) {
    const root = rawApiBase.replace(/\/api\/v1$/, '').replace(/\/api$/, '');
    return `${root}/api/webhooks/end2endpay`;
  }
  return `${window.location.origin}/api/webhooks/end2endpay`;
}

export default function E2eSmokeTest() {
  useDocumentTitle('End2EndPay ₦100 Live Smoke Test | WallXERP');

  const userEmail = useAuthStore((s) => s.user?.email || '');

  const [apiKey, setApiKey] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [showSecrets, setShowSecrets] = useState(false);
  const [payerEmail, setPayerEmail] = useState(userEmail);
  const [amount, setAmount] = useState('100');
  const [refInput, setRefInput] = useState('');

  const [sdkBusy, setSdkBusy] = useState(false);
  const [queryBusy, setQueryBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [callbackOutput, setCallbackOutput] = useState<string>(
    'Waiting to initiate ₦100 End2EndPay popup...',
  );
  const [statusOutput, setStatusOutput] = useState<string>('Not queried yet...');

  const apiKeyRef = useRef(apiKey);
  const accessTokenRef = useRef(accessToken);
  apiKeyRef.current = apiKey;
  accessTokenRef.current = accessToken;

  useEffect(() => {
    if (!payerEmail && userEmail) {
      setPayerEmail(userEmail);
    }
  }, [userEmail, payerEmail]);

  useEffect(() => {
    return () => {
      cleanupStaleModal();
    };
  }, []);

  const webhookUrl = useMemo(() => resolveWebhookUrl(), []);

  const copyText = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(label);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.error('Copy failed');
    }
  };

  const queryStatus = async (referenceToCheck: string) => {
    const trimmedRef = referenceToCheck.trim();
    const key = apiKeyRef.current.trim();
    const token = accessTokenRef.current.trim();

    if (!key || !token) {
      toast.error('Enter your x-api-key and access-token first.');
      return;
    }
    if (!trimmedRef) {
      toast.error('Enter or wait for a transaction reference first.');
      return;
    }

    setQueryBusy(true);
    setStatusOutput(`Querying ${trimmedRef}...`);
    try {
      const response = await fetch(
        `${E2E_STATUS_QUERY_BASE}${encodeURIComponent(trimmedRef)}`,
        {
          method: 'GET',
          headers: {
            'x-api-key': key,
            'access-token': token,
          },
        },
      );
      const rawText = await response.text();
      let parsedBody: unknown = rawText;
      try {
        parsedBody = JSON.parse(rawText);
      } catch {
        // Keep raw string when response is non-JSON
      }
      setStatusOutput(
        JSON.stringify(
          {
            httpStatus: response.status,
            referenceQueried: trimmedRef,
            queriedAt: new Date().toISOString(),
            body: parsedBody,
          },
          null,
          2,
        ),
      );
    } catch (err) {
      setStatusOutput(
        `Status query error: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setQueryBusy(false);
    }
  };

  const handleLaunchPopup = async () => {
    const key = apiKey.trim();
    const token = accessToken.trim();
    const email = payerEmail.trim();
    const parsedAmount = Number(amount);

    if (!key || !token) {
      toast.error('Enter x-api-key and access-token first.');
      return;
    }
    if (!email) {
      toast.error('Enter a payer email.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Amount must be greater than 0.');
      return;
    }

    setSdkBusy(true);
    try {
      const SdkClass = await loadE2eSdkScript();
      cleanupStaleModal();

      const customRef = `WALLX_SMOKE_${Date.now()}`;
      setCallbackOutput(
        JSON.stringify(
          {
            timestamp: new Date().toISOString(),
            event: 'INIT_START',
            customRef,
            amount: parsedAmount,
            currency: 'NGN',
            email,
          },
          null,
          2,
        ),
      );

      const sdk = new SdkClass(key, token);
      sdk.initPayment(parsedAmount, 'NGN', customRef, email, {
        onSuccess: (res) => {
          setCallbackOutput(
            JSON.stringify(
              { timestamp: new Date().toISOString(), event: 'onSuccess', payload: res },
              null,
              2,
            ),
          );
          const gwRef =
            (res?.reference as string | undefined) ||
            (res?.transaction_reference as string | undefined) ||
            (res?.txRef as string | undefined) ||
            '';
          if (gwRef) {
            setRefInput(gwRef);
            void queryStatus(gwRef);
          }
        },
        onError: (err) => {
          setCallbackOutput(
            JSON.stringify(
              { timestamp: new Date().toISOString(), event: 'onError', payload: err },
              null,
              2,
            ),
          );
          if (typeof err === 'object' && err !== null && typeof err.reference === 'string') {
            setRefInput(err.reference);
          }
        },
        onCancel: (msg) => {
          setCallbackOutput(
            JSON.stringify(
              { timestamp: new Date().toISOString(), event: 'onCancel', payload: msg },
              null,
              2,
            ),
          );
        },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to initialize End2EndPay popup.');
    } finally {
      setSdkBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            Step-0 Live Wire Verification (₦100)
          </span>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div className="space-y-1">
              <p className="font-semibold">
                Isolated Diagnostic Page — Does Not Activate Subscriptions
              </p>
              <p className="text-xs leading-relaxed text-amber-800">
                Your <code>x-api-key</code> and <code>access-token</code> stay strictly in this
                tab&apos;s React memory (never persisted or bundled). Money paid goes to your own{' '}
                <strong>WallX Africa</strong> End2EndPay merchant balance. Note the exact total
                debited on your card/bank to confirm fee behavior.
              </p>
            </div>
          </div>
        </div>

        {/* Webhook URL instruction card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">
            Before Paying: Set Your End2EndPay Portal Webhook URL
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            In your End2EndPay Merchant Dashboard webhook settings, point the Webhook URL here so
            your live backend captures headers (masked), raw body length, and JSON payload in
            Railway Logs without needing ngrok:
          </p>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <code className="flex-1 truncate text-xs text-slate-800">{webhookUrl}</code>
            <button
              type="button"
              onClick={() => copyText('webhook', webhookUrl)}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
            >
              {copiedKey === 'webhook' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              Copy
            </button>
          </div>
        </div>

        {/* 1. Payment Launcher */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">
              1. Launch ₦100 End2EndPay Popup (<code>v2/e2e.web.js</code>)
            </h1>
            <button
              type="button"
              onClick={() => setShowSecrets((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              {showSecrets ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showSecrets ? 'Hide Keys' : 'Show Keys'}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="e2e-api-key" className="block text-xs font-semibold text-slate-700">
                x-api-key (KEY-E2E-...)
              </label>
              <input
                id="e2e-api-key"
                type={showSecrets ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="KEY-E2E-..."
                autoComplete="off"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="e2e-access-token"
                className="block text-xs font-semibold text-slate-700"
              >
                access-token (E2E_AK_...)
              </label>
              <input
                id="e2e-access-token"
                type={showSecrets ? 'text' : 'password'}
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                placeholder="E2E_AK_..."
                autoComplete="off"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="e2e-email" className="block text-xs font-semibold text-slate-700">
                Payer Email
              </label>
              <input
                id="e2e-email"
                type="email"
                value={payerEmail}
                onChange={(e) => setPayerEmail(e.target.value)}
                placeholder="you@wallx.africa"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="e2e-amount" className="block text-xs font-semibold text-slate-700">
                Amount (NGN)
              </label>
              <input
                id="e2e-amount"
                type="number"
                min={1}
                step={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={sdkBusy}
            onClick={() => void handleLaunchPopup()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <CreditCard className="h-4 w-4" />
            {sdkBusy ? 'Loading End2EndPay SDK...' : `Pay ₦${amount || '100'} via End2EndPay`}
          </button>

          <p className="mt-2.5 text-xs text-slate-500">
            Transfer tip: after transferring ₦100, keep the popup open for ~75 seconds so{' '}
            <code>v2/e2e.web.js</code> finishes polling and fires <code>onSuccess</code>. If closed
            early, copy the transaction reference from your End2EndPay Dashboard into box #2 below.
          </p>
        </div>

        {/* 2. Callback & Status Query */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            2. Capture Callback &amp; Status Query Output
          </h2>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              placeholder="Transaction reference (auto-filled on callback or paste from dashboard)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
            <button
              type="button"
              disabled={queryBusy}
              onClick={() => void queryStatus(refInput)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${queryBusy ? 'animate-spin' : ''}`} />
              Query Status
            </button>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">SDK Callback Output</span>
              <button
                type="button"
                onClick={() => copyText('callback', callbackOutput)}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                {copiedKey === 'callback' ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
            <pre className="max-h-60 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
              {callbackOutput}
            </pre>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Status Query JSON Response (<code>e2e/status-query/&#123;REF&#125;</code>)
              </span>
              <button
                type="button"
                onClick={() => copyText('status', statusOutput)}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                {copiedKey === 'status' ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
            <pre className="max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
              {statusOutput}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
