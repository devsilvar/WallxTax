import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

import { PublicInvoice } from '@/pages/public/PublicInvoice.tsx';
import {
  getPublicApiBase,
  getPublicInvoicePdfUrl,
  type PublicInvoiceData,
} from '@/services/publicInvoiceService.ts';

const VALID_TOKEN = '0123456789abcdef0123456789abcdef';

function makePublicInvoice(overrides: Partial<PublicInvoiceData> = {}): PublicInvoiceData {
  return {
    invoiceNumber: 'INV-2026-001',
    status: 'sent',
    issueDate: '2026-12-01T00:00:00.000Z',
    dueDate: '2026-12-15T00:00:00.000Z',
    customerName: 'Ada Lovelace',
    total: 50000,
    amountPaid: 0,
    balance: 50000,
    currency: 'NGN',
    businessName: 'WallX Trading Ltd',
    customerNotifiedPaidAt: null,
    paidAt: null,
    paymentInstructions: {
      bankName: 'Wema Bank',
      accountNumber: '9988776655',
      accountName: 'WallX Trading Ltd',
    },
    ...overrides,
  };
}

function renderPublicInvoice(initialPath = `/i/${VALID_TOKEN}`) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/i/:token" element={<PublicInvoice />} />
        <Route path="/i" element={<PublicInvoice />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PublicInvoice (/i/:token)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  it('renders loading spinner while fetching invoice', () => {
    vi.spyOn(axios, 'get').mockImplementation(() => new Promise(() => {}));

    renderPublicInvoice();

    expect(screen.getByText('Loading invoice...')).toBeInTheDocument();
  });

  it('renders error card when invoice link is invalid or 404', async () => {
    const err = Object.assign(new Error('Not found'), {
      isAxiosError: true,
      response: { status: 404, data: { error: { code: 'INVOICE_NOT_FOUND', message: 'Not found' } } },
    });
    vi.spyOn(axios, 'get').mockRejectedValue(err);

    renderPublicInvoice();

    expect(await screen.findByText('Invoice Unavailable')).toBeInTheDocument();
    expect(screen.getByText('Invoice link is invalid or expired.')).toBeInTheDocument();
  });

  it('renders invoice summary, payment instructions, PDF link, and copies account number', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({
      data: { success: true, data: makePublicInvoice() },
    });
    const toastSuccessSpy = vi.spyOn(toast, 'success').mockImplementation(() => '1');

    renderPublicInvoice();

    expect(await screen.findByText('Invoice INV-2026-001')).toBeInTheDocument();
    expect(screen.getByText('From WallX Trading Ltd')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('₦50,000.00')).toBeInTheDocument();
    expect(screen.getByText('Wema Bank')).toBeInTheDocument();
    expect(screen.getByText('9988776655')).toBeInTheDocument();

    const pdfLink = screen.getByRole('link', { name: /Download PDF/i });
    expect(pdfLink).toHaveAttribute('href', getPublicInvoicePdfUrl(VALID_TOKEN));

    fireEvent.click(screen.getByRole('button', { name: /Copy account number/i }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('9988776655');
      expect(toastSuccessSpy).toHaveBeenCalledWith('Account number copied');
    });
  });

  it('renders paid badge and hides payment instructions and I Have Paid button when paid', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({
      data: {
        success: true,
        data: makePublicInvoice({ status: 'paid', paidAt: '2026-12-08T00:00:00.000Z' }),
      },
    });

    renderPublicInvoice();

    expect(await screen.findByText('This invoice has been paid')).toBeInTheDocument();
    expect(screen.queryByText('Payment Instructions')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /I Have Paid/i })).not.toBeInTheDocument();
  });

  it('renders cancelled badge and hides payment instructions and I Have Paid button when cancelled', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({
      data: {
        success: true,
        data: makePublicInvoice({ status: 'cancelled', paymentInstructions: null }),
      },
    });

    renderPublicInvoice();

    expect(await screen.findByText('This invoice has been cancelled')).toBeInTheDocument();
    expect(screen.queryByText('Payment Instructions')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /I Have Paid/i })).not.toBeInTheDocument();
  });

  it('renders amber fallback banner when seller has no bank details configured', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({
      data: {
        success: true,
        data: makePublicInvoice({ paymentInstructions: null }),
      },
    });

    renderPublicInvoice();

    expect(await screen.findByText('Payment instructions will follow')).toBeInTheDocument();
    expect(
      screen.getByText(/The seller hasn't configured bank details yet/i),
    ).toBeInTheDocument();
  });

  it('renders balance due breakdown for partially paid invoices', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({
      data: {
        success: true,
        data: makePublicInvoice({ status: 'partial', total: 80000, amountPaid: 30000, balance: 50000 }),
      },
    });

    renderPublicInvoice();

    expect(await screen.findByText('Balance Due')).toBeInTheDocument();
    expect(screen.getByText('₦50,000.00')).toBeInTheDocument();
    expect(screen.getByText(/Total ₦80,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Paid ₦30,000\.00/)).toBeInTheDocument();
  });

  it('submits I Have Paid notification once, hides button, and shows confirmation banner', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({
      data: { success: true, data: makePublicInvoice() },
    });
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue({
      data: {
        success: true,
        data: {
          success: true,
          message: 'Notification recorded',
          customerNotifiedPaidAt: '2026-12-08T06:40:00.000Z',
        },
      },
    });
    const toastSuccessSpy = vi.spyOn(toast, 'success').mockImplementation(() => '1');

    renderPublicInvoice();

    const payBtn = await screen.findByRole('button', { name: /I Have Paid/i });
    fireEvent.click(payBtn);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1);
      expect(postSpy).toHaveBeenCalledWith(
        `${getPublicApiBase()}/public/invoices/${VALID_TOKEN}/i-have-paid`,
      );
      expect(toastSuccessSpy).toHaveBeenCalledWith('Payment notification sent to seller');
    });

    expect(
      await screen.findByText(/Notification sent\. Waiting for seller to confirm receipt\./i),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /I Have Paid/i })).not.toBeInTheDocument();
  });

  it('hides I Have Paid button and displays status banner when already notified', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({
      data: {
        success: true,
        data: makePublicInvoice({ customerNotifiedPaidAt: '2026-12-08T05:00:00.000Z' }),
      },
    });

    renderPublicInvoice();

    expect(
      await screen.findByText(/Notification sent\. Waiting for seller to confirm receipt\./i),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /I Have Paid/i })).not.toBeInTheDocument();
  });
});
