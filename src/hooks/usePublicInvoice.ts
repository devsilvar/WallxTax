import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import {
  fetchPublicInvoice,
  resolvePublicInvoiceErrorMessage,
  submitCustomerPaidNotification,
  type PublicInvoiceData,
} from '@/services/publicInvoiceService.ts';

export type PublicInvoicePageState = 'loading' | 'ready' | 'error' | 'notified';

export type UsePublicInvoiceResult = {
  state: PublicInvoicePageState;
  invoice: PublicInvoiceData | null;
  errorMessage: string;
  isSubmitting: boolean;
  handleIPaid: () => Promise<void>;
  copyAccountNumber: (accountNumber: string) => Promise<void>;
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
  };
}
