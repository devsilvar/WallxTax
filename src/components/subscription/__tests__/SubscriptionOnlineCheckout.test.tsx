import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SubscriptionOnlineCheckout, {
  PENDING_E2E_STORAGE_KEY,
} from '../SubscriptionOnlineCheckout';
import SubscriptionPaymentStep from '../SubscriptionPaymentStep';
import { PLANS, getPlanPricingDetails } from '../subscriptionPlans';
import Subscription from '@/pages/Subscription';
import { useAuthStore } from '@/stores/auth.store';
import { useBusinessStore } from '@/stores/business.store';
import api from '@/lib/axios';
import type { User, Business } from '@/types/index';

const sseListeners = new Map<string, Set<(evt: Record<string, unknown>) => void>>();

vi.mock('@/lib/sse-client', () => ({
  getSSEClient: () => ({
    connect: vi.fn(),
    on: (type: string, cb: (evt: Record<string, unknown>) => void) => {
      if (!sseListeners.has(type)) sseListeners.set(type, new Set());
      sseListeners.get(type)!.add(cb);
    },
    off: (type: string, cb: (evt: Record<string, unknown>) => void) => {
      sseListeners.get(type)?.delete(cb);
    },
  }),
}));

vi.mock('@/lib/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    defaults: { headers: { common: {} } },
  },
  getErrorMessage: (_err: unknown, fallback: string) => fallback,
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('Phase 8: SubscriptionOnlineCheckout, Step-2 Tabs & SSE Refresh', () => {
  const businessPlan = PLANS.find((p) => p.id === 'business')!;
  const businessPricing = getPlanPricingDetails(businessPlan);

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sseListeners.clear();
    delete window.end2endPay;
    document.querySelectorAll('#paymentModal').forEach((n) => n.remove());
  });

  afterEach(() => {
    cleanup();
    delete window.end2endPay;
    document.querySelectorAll('#paymentModal').forEach((n) => n.remove());
  });

  it('cleans stale #paymentModal DOM nodes, initializes checkout, handles onSuccess -> /pay/verify, and clears storage', async () => {
    const staleModal = document.createElement('div');
    staleModal.id = 'paymentModal';
    document.body.appendChild(staleModal);

    let capturedCallbacks: any = null;
    const initPaymentMock = vi.fn((_amt, _cur, _ref, _email, callbacks) => {
      capturedCallbacks = callbacks;
    });
    window.end2endPay = vi.fn().mockImplementation(function () {
      return { initPayment: initPaymentMock };
    }) as any;

    vi.mocked(api.post).mockImplementation(async (url: string) => {
      if (url === '/subscription/pay/init') {
        return {
          data: {
            success: true,
            data: {
              intentId: 'intent-1',
              reference: 'WX-SUB-1',
              netAmount: 12000,
              processingFee: 0,
              grossAmount: 12000,
              feeBearer: 'payer_charged',
              currency: 'NGN',
              email: 'owner@example.com',
              sdkPublicKey: 'KEY-E2E-PUB',
              sdkAccessToken: 'E2E_AK_TOK',
            },
          },
        } as any;
      }
      if (url === '/subscription/pay/verify') {
        return {
          data: {
            success: true,
            data: {
              status: 'paid',
              alreadyCompleted: false,
              providerReference: 'E2E-GW-REF-1',
              activatedTier: 'business',
            },
          },
        } as any;
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    const onCompleted = vi.fn().mockResolvedValue(undefined);

    const { unmount } = render(
      <MemoryRouter>
        <SubscriptionOnlineCheckout
          userId='u1'
          userEmail='owner@example.com'
          activeBusinessId='b1'
          selectedPlan={businessPlan}
          selectedPricing={businessPricing}
          feeBearer='payer_charged'
          initialPendingIntent={null}
          onPaymentCompleted={onCompleted}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Pay ₦12,000 Online Now/i }));

    await waitFor(() => {
      expect(initPaymentMock).toHaveBeenCalledTimes(1);
    });

    // Stale #paymentModal must have been removed before opening SDK modal
    expect(document.getElementById('paymentModal')).toBeNull();
    expect(initPaymentMock).toHaveBeenCalledWith(
      12000,
      'NGN',
      'WX-SUB-1',
      'owner@example.com',
      expect.objectContaining({
        onSuccess: expect.any(Function),
        onError: expect.any(Function),
        onCancel: expect.any(Function),
      }),
    );

    await act(async () => {
      capturedCallbacks.onSuccess({ reference: 'E2E-GW-REF-1' });
    });

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/subscription/pay/verify', {
        intentId: 'intent-1',
        reference: 'WX-SUB-1',
        gatewayReference: 'E2E-GW-REF-1',
      });
      expect(onCompleted).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Quarterly \(Business\) Activated/i)).toBeInTheDocument();
    });

    expect(localStorage.getItem(PENDING_E2E_STORAGE_KEY)).toBeNull();

    // Unmount also removes any #paymentModal node left by third-party SDK
    const lingeringModal = document.createElement('div');
    lingeringModal.id = 'paymentModal';
    document.body.appendChild(lingeringModal);
    unmount();
    expect(document.getElementById('paymentModal')).toBeNull();
  });

  it('captures reference from onError (e.g. transfer timeout) and calls /pay/verify immediately', async () => {
    let capturedCallbacks: any = null;
    window.end2endPay = vi.fn().mockImplementation(function () {
      return {
        initPayment: (_a: number, _c: string, _r: string, _e: string, callbacks: any) => {
          capturedCallbacks = callbacks;
        },
      };
    }) as any;

    vi.mocked(api.post).mockImplementation(async (url: string) => {
      if (url === '/subscription/pay/init') {
        return {
          data: {
            success: true,
            data: {
              intentId: 'intent-timeout',
              reference: 'WX-SUB-TO',
              netAmount: 12000,
              processingFee: 0,
              grossAmount: 12000,
              feeBearer: 'payer_charged',
              currency: 'NGN',
              email: 'owner@example.com',
              sdkPublicKey: 'KEY-E2E-PUB',
              sdkAccessToken: 'E2E_AK_TOK',
            },
          },
        } as any;
      }
      return {
        data: {
          success: true,
          data: {
            status: 'verifying',
            intentId: 'intent-timeout',
            reference: 'WX-SUB-TO',
            providerReference: 'E2E-TIMEOUT-REF',
            message: 'Awaiting bank settlement',
          },
        },
      } as any;
    });

    render(
      <MemoryRouter>
        <SubscriptionOnlineCheckout
          userId='u1'
          userEmail='owner@example.com'
          selectedPlan={businessPlan}
          selectedPricing={businessPricing}
          feeBearer='payer_charged'
          initialPendingIntent={null}
          onPaymentCompleted={vi.fn().mockResolvedValue(undefined)}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Pay ₦12,000 Online Now/i }));

    await waitFor(() => expect(capturedCallbacks).toBeTruthy());

    await act(async () => {
      capturedCallbacks.onError({ reference: 'E2E-TIMEOUT-REF', message: 'Timed out' });
    });

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/subscription/pay/verify', {
        intentId: 'intent-timeout',
        reference: 'WX-SUB-TO',
        gatewayReference: 'E2E-TIMEOUT-REF',
      });
      expect(screen.getByText(/Confirming payment with gateway/i)).toBeInTheDocument();
    });

    const saved = JSON.parse(localStorage.getItem(PENDING_E2E_STORAGE_KEY) || '{}');
    expect(saved.gatewayReference).toBe('E2E-TIMEOUT-REF');
  });

  it('auto-recovers stored gatewayReference on mount and supports manual Verify Reference submission', async () => {
    localStorage.setItem(
      PENDING_E2E_STORAGE_KEY,
      JSON.stringify({
        userId: 'u1',
        intentId: 'intent-rec',
        reference: 'WX-SUB-REC',
        gatewayReference: 'E2E-STORED-REF',
        savedAt: new Date().toISOString(),
      }),
    );

    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          status: 'verifying',
          intentId: 'intent-rec',
          reference: 'WX-SUB-REC',
          providerReference: 'E2E-STORED-REF',
          message: 'Still pending bank credit',
        },
      },
    } as any);

    render(
      <MemoryRouter>
        <SubscriptionOnlineCheckout
          userId='u1'
          userEmail='owner@example.com'
          selectedPlan={businessPlan}
          selectedPricing={businessPricing}
          feeBearer='payer_charged'
          initialPendingIntent={null}
          onPaymentCompleted={vi.fn().mockResolvedValue(undefined)}
        />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/subscription/pay/verify', {
        intentId: 'intent-rec',
        reference: 'WX-SUB-REC',
        gatewayReference: 'E2E-STORED-REF',
      });
    });

    const input = screen.getByLabelText(/Enter End2EndPay Transaction Reference/i);
    fireEvent.change(input, { target: { value: 'E2E-MANUAL-REF-99' } });

    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          status: 'paid',
          alreadyCompleted: false,
          providerReference: 'E2E-MANUAL-REF-99',
        },
      },
    } as any);

    fireEvent.click(screen.getByRole('button', { name: /^Verify Reference$/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/subscription/pay/verify', {
        intentId: 'intent-rec',
        reference: 'WX-SUB-REC',
        gatewayReference: 'E2E-MANUAL-REF-99',
      });
    });
  });

  it('never renders Zenith Bank transfer option when onlineEnabled=false or onlineEnabled=true', () => {
    const baseProps = {
      onCurrentPlan: false,
      subPlanName: '60-Day Free Trial',
      selectedPlan: businessPlan,
      selectedPricing: businessPricing,
      payableAmount: 12000,
      onGoToPlans: vi.fn(),
      whatsappUrl: 'https://wa.me/123',
    };

    const { rerender } = render(
      <MemoryRouter>
        <SubscriptionPaymentStep {...baseProps} onlineEnabled={false} />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Online Checkout Unavailable/i)).toBeInTheDocument();
    expect(screen.queryByText('Zenith Bank Plc')).toBeNull();
    expect(screen.queryByText('1214382269')).toBeNull();
    expect(screen.queryByText(/Upload Proof of Payment/i)).toBeNull();

    rerender(
      <MemoryRouter>
        <SubscriptionPaymentStep {...baseProps} onlineEnabled={true} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: /Pay ₦12,000 Online Now/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Bank Transfer/i })).toBeNull();
    expect(screen.queryByText(/Zenith Bank/i)).toBeNull();
  });

  it('Subscription page calls fetchMe on SSE subscription_status_changed event', async () => {
    const fetchMeSpy = vi.fn().mockResolvedValue(undefined);
    useAuthStore.setState({
      user: {
        id: 'owner-sse',
        email: 'owner@example.com',
        role: 'user',
        isOwnerAccount: true,
        subscriptionTier: 'free',
      } as unknown as User,
      isAuthenticated: true,
      fetchMe: fetchMeSpy,
    });
    useBusinessStore.setState({
      activeBusiness: { id: 'biz-1', businessName: 'Store' } as unknown as Business,
      businesses: [],
    });

    vi.mocked(api.get).mockResolvedValue({
      data: {
        success: true,
        data: null,
        meta: { onlineEnabled: true, provider: 'end2endpay', feeBearer: 'payer_charged' },
      },
    } as any);

    render(
      <MemoryRouter>
        <Subscription />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/subscription/pay/pending');
    });

    const callsBeforeSse = fetchMeSpy.mock.calls.length;

    await act(async () => {
      sseListeners.get('subscription_status_changed')?.forEach((cb) =>
        cb({
          type: 'subscription_status_changed',
          submissionId: 'sub-1',
          status: 'approved',
          plan: 'Business Plan',
        }),
      );
    });

    await waitFor(() => {
      expect(fetchMeSpy).toHaveBeenCalledTimes(callsBeforeSse + 1);
    });
  });
});
