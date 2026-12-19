import axios from 'axios';

import { getErrorMessage } from '@/lib/axios.ts';
import { formatNgn } from '@/lib/format.ts';

export type PublicPaymentInstructions = {
  bankName: string;
  accountNumber: string;
  accountName: string;
};

export type PublicInvoiceData = {
  invoiceNumber: string;
  status: string;
  issueDate: string;
  dueDate: string;
  customerName: string;
  total: number;
  amountPaid?: number;
  balance?: number;
  currency: string;
  businessName: string;
  customerNotifiedPaidAt: string | null;
  paidAt: string | null;
  paymentInstructions: PublicPaymentInstructions | null;
  canPayOnline: boolean;
};

export type NotifyCustomerPaidResponse = {
  success: boolean;
  message: string;
  customerNotifiedPaidAt?: string | null;
};

type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
};

const DEFAULT_API_BASE = '/api/v1';

/**
 * Resolves the API base URL for unauthenticated public invoice calls.
 */
export function getPublicApiBase(): string {
  const raw =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    DEFAULT_API_BASE;
  return raw.replace(/\/+$/, '');
}

/**
 * Builds the direct public PDF download URL for an invoice share token.
 * @param token - 32-character hex share token
 */
export function getPublicInvoicePdfUrl(token: string): string {
  return `${getPublicApiBase()}/public/invoices/${encodeURIComponent(token)}/pdf`;
}

/**
 * Formats an invoice amount in its locked currency without display conversion.
 * @param amount - Monetary amount
 * @param currency - ISO 4217 currency code (e.g. "NGN")
 */
export function formatPublicInvoiceAmount(amount: number, currency: string): string {
  const code = (currency || 'NGN').toUpperCase();
  if (code === 'NGN') {
    return formatNgn(amount);
  }
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

/**
 * Maps an unknown HTTP/network error on public invoice endpoints to a user-safe message.
 * @param err - Caught error value
 * @param fallback - Default message when no status-specific copy applies
 */
export function resolvePublicInvoiceErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 400 || status === 404) {
      return 'Invoice link is invalid or expired.';
    }
    if (status === 429) {
      return 'Too many requests. Please wait a moment and try again.';
    }
  }
  return getErrorMessage(err, fallback);
}

/**
 * Fetches public invoice summary and payment instructions by share token.
 * @param token - 32-character hex share token
 */
export async function fetchPublicInvoice(token: string): Promise<PublicInvoiceData> {
  const res = await axios.get<ApiEnvelope<PublicInvoiceData>>(
    `${getPublicApiBase()}/public/invoices/${encodeURIComponent(token)}`,
  );
  if (!res.data?.success || !res.data.data) {
    throw new Error('Could not load invoice.');
  }
  return res.data.data;
}

/**
 * Records a customer's "I Have Paid" claim and notifies the business owner.
 * @param token - 32-character hex share token
 */
export async function submitCustomerPaidNotification(
  token: string,
): Promise<NotifyCustomerPaidResponse> {
  const res = await axios.post<ApiEnvelope<NotifyCustomerPaidResponse>>(
    `${getPublicApiBase()}/public/invoices/${encodeURIComponent(token)}/i-have-paid`,
  );
  if (!res.data?.success || !res.data.data) {
    throw new Error('Failed to send notification');
  }
  return res.data.data;
}


/**
 * Response from initiating an online payment
 */
export type InitiateOnlinePaymentResponse = {
  reference: string;
  authorizationUrl: string;
};

/**
 * Response from verifying an online payment
 */
export type VerifyOnlinePaymentResponse = {
  status: string;
  reference: string;
  amount?: number;
};

/**
 * Initiates an online payment for an invoice via Paystack checkout.
 * @param token - 32-character hex share token
 */
export async function initiateOnlinePayment(
  token: string,
): Promise<InitiateOnlinePaymentResponse> {
  const res = await axios.post<ApiEnvelope<InitiateOnlinePaymentResponse>>(
    `${getPublicApiBase()}/public/invoices/${encodeURIComponent(token)}/pay`,
  );
  if (!res.data?.success || !res.data.data) {
    throw new Error('Failed to initiate payment');
  }
  return res.data.data;
}

/**
 * Verifies the status of an online payment.
 * @param token - 32-character hex share token
 * @param reference - Payment reference (INVPAY-...)
 */
export async function verifyOnlinePayment(
  token: string,
  reference: string,
): Promise<VerifyOnlinePaymentResponse> {
  const res = await axios.get<ApiEnvelope<VerifyOnlinePaymentResponse>>(
    `${getPublicApiBase()}/public/invoices/${encodeURIComponent(token)}/pay/verify/${encodeURIComponent(reference)}`,
  );
  if (!res.data?.success || !res.data.data) {
    throw new Error('Failed to verify payment');
  }
  return res.data.data;
}
