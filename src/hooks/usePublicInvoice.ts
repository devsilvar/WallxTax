import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import {
  fetchPublicInvoice,
  resolvePublicInvoiceErrorMessage,
  submitCustomerPaidNotification,
  initiateOnlinePayment,
  verifyOnlinePayment,
  type PublicInvoiceData,
} from '@/services/publicInvoiceService.ts';

export type PublicInvoicePageState = 'loading' | 'ready' | 'error' | 'notified' | 'payment_processing' | 'payment_success' | 'payment_failed';

export type UsePublicInvoiceResult = {
  state: PublicInvoicePageState;
  invoice: PublicInvoiceData | null;
  errorMessage: string;
  isSubmitting: boolean;
  handleIPaid: () => Promise<void>;
  copyAccountNumber: (accountNumber: string) => Promise<void>;
  handlePayOnline: () => Promise<void>;
  isPaymentProcessing: boolean;
};

const INVALID_LINK_MESSAGE = 'Invalid invoice link.';
const LOAD_FAILED_MESSAGE = 'Failed to load invoice. Please try again.';
const NOTIFY_FAILED_MESSAGE = 'Failed to send notification';

/**
 * Manages public invoice retrieval, customer "I Have Paid" claim submission,
 * and clipboard copy interactions for `/i/:token`.
 * @param token - Share token route parameter
 */
export function usePublicInvoice(token: string | undefined): UsePublicInvoiceResult {
  const [state, setState] = useState<PublicInvoicePageState>(() =>
    token ? 'loading' : 'error',
  );
  const [invoice, setInvoice] = useState<PublicInvoiceData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>(() =>
    token ? '' : INVALID_LINK_MESSAGE,
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isPaymentProcessing, setIsPaymentProcessing] = useState<boolean>(false);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;

    async function load(): Promise<void> {
      try {
        const data = await fetchPublicInvoice(token as string);
        if (!isMounted) return;
        setInvoice(data);
        setState(data.customerNotifiedPaidAt ? 'notified' : 'ready');
      } catch (err: unknown) {
        if (!isMounted) return;
        setState('error');
        setErrorMessage(resolvePublicInvoiceErrorMessage(err, LOAD_FAILED_MESSAGE));
      }
    }

    void load();
    return () => {
      isMounted = false;
    };
  }, [token]);

  // Handle return from Paystack checkout
  useEffect(() => {
    if (!token || !invoice) return;

    const params = new URLSearchParams(window.location.search);
    const payStatus = params.get('pay');
    const reference = params.get('ref');

    if (payStatus === 'returned' && reference) {
      setIsPaymentProcessing(true);
      setState('payment_processing');

      // Poll verify endpoint (max 10 seconds, 3 retries)
      let attempts = 0;
      const maxAttempts = 3;
      const pollInterval = 3000; // 3 seconds

      async function pollPaymentStatus(): Promise<void> {
        try {
          const result = await verifyOnlinePayment(token as string, reference as string);
          
          if (result.status === 'success') {
            setState('payment_success');
            setIsPaymentProcessing(false);
            toast.success('Payment successful! Invoice settled.');
            
            // Re-fetch invoice to get updated status
            setTimeout(async () => {
              try {
                const updatedInvoice = await fetchPublicInvoice(token as string);
                setInvoice(updatedInvoice);
              } catch {
                // Non-critical, invoice will update on next page load
              }
            }, 1000);
            
            // Clear URL params
            window.history.replaceState({}, '', window.location.pathname);
          } else if (attempts < maxAttempts) {
            attempts++;
            setTimeout(() => void pollPaymentStatus(), pollInterval);
          } else {
            setState('payment_failed');
            setIsPaymentProcessing(false);
            toast.error('Payment verification taking longer than expected. Please refresh the page.');
          }
        } catch (err) {
          if (attempts < maxAttempts) {
            attempts++;
            setTimeout(() => void pollPaymentStatus(), pollInterval);
          } else {
            setState('payment_failed');
            setIsPaymentProcessing(false);
            toast.error('Failed to verify payment. Please contact support if money was deducted.');
          }
        }
      }

      void pollPaymentStatus();
    }
  }, [token, invoice]);

  async function handlePayOnline(): Promise<void> {
    if (!invoice || !token || isPaymentProcessing) return;

    setIsPaymentProcessing(true);
    try {
      const result = await initiateOnlinePayment(token);
      // Redirect to Paystack hosted checkout
      window.location.href = result.authorizationUrl;
    } catch (err: unknown) {
      setIsPaymentProcessing(false);
      toast.error(resolvePublicInvoiceErrorMessage(err, 'Failed to start payment. Please try again.'));
    }
  }

  async function handleIPaid(): Promise<void> {
    if (!invoice || !token || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const result = await submitCustomerPaidNotification(token);
      setInvoice((prev) =>
        prev
          ? {
              ...prev,
              customerNotifiedPaidAt:
                result.customerNotifiedPaidAt ?? new Date().toISOString(),
            }
          : prev,
      );
      setState('notified');
      toast.success('Payment notification sent to seller');
    } catch (err: unknown) {
      toast.error(resolvePublicInvoiceErrorMessage(err, NOTIFY_FAILED_MESSAGE));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function copyAccountNumber(accountNumber: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(accountNumber);
      toast.success('Account number copied');
    } catch {
      toast.error('Unable to copy account number');
    }
  }

  return {
    state,
    invoice,
    errorMessage,
    isSubmitting,
    handleIPaid,
    copyAccountNumber,
    handlePayOnline,
    isPaymentProcessing,
  };
}
