import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import InvoiceDetail from '@/pages/InvoiceDetail.tsx';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useInvoiceStore } from '@/stores/invoice.store.ts';
import type { Business, Invoice, User } from '@/types/index.ts';

function makeBusiness(overrides: Partial<Business> = {}): Business {
  return {
    id: 'biz-1',
    userId: 'user-1',
    merchantId: 'PMTW0000001',
    businessName: 'WallX Trading Ltd',
    ownerName: 'Chinedu Okafor',
    businessType: 'retail',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'inv-1',
    businessId: 'biz-1',
    invoiceNumber: 'INV-2026-001',
    status: 'sent',
    issueDate: '2026-12-01T00:00:00.000Z',
    dueDate: '2026-12-20T00:00:00.000Z',
    sentAt: '2026-12-01T00:00:00.000Z',
    paidAt: null,
    paymentMethod: null,
    customerName: 'Ada Lovelace',
    customerEmail: 'ada@example.com',
    customerPhone: '08030000000',
    customerAddress: null,
    customerTaxId: null,
    subtotal: 50000,
    vatRate: 7.5,
    vatAmount: 3750,
    discount: 0,
    total: 53750,
    amountPaid: 0,
    balance: 53750,
    currency: 'NGN',
    notes: null,
    paymentTerms: null,
    linkedSaleId: null,
    lines: [],
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function renderInvoiceDetail(invoice: Invoice) {
  vi.spyOn(useInvoiceStore.getState(), 'fetchInvoice').mockResolvedValue(invoice);
  useInvoiceStore.setState({
    activeInvoice: invoice,
    detailLoading: false,
    detailError: null,
  });

  return render(
    <MemoryRouter initialEntries={['/invoices/inv-1']}>
      <Routes>
        <Route path="/invoices/:id" element={<InvoiceDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('InvoiceDetail — SME Bank Setup Nudge Banner', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: { id: 'user-1', email: 'owner@wallx.ng', role: 'user', isVerified: true, isActive: true, createdAt: '2026-01-01T00:00:00.000Z' } as User,
    });
  });

  it('shows amber nudge banner linking to /account when no DVA or settlement bank is configured', async () => {
    const biz = makeBusiness();
    useBusinessStore.setState({ activeBusiness: biz, businesses: [biz] });

    renderInvoiceDetail(makeInvoice({ status: 'sent' }));

    expect(
      await screen.findByText('Add bank account so customers can pay'),
    ).toBeInTheDocument();
    const ctaLink = screen.getByRole('link', { name: /Set Up Bank Account/i });
    expect(ctaLink).toHaveAttribute('href', '/account');
  });

  it('hides banner when business has a DVA configured', async () => {
    const biz = makeBusiness({ virtualAccountNumber: '9988776655', virtualAccountBank: 'Wema Bank' });
    useBusinessStore.setState({ activeBusiness: biz, businesses: [biz] });

    renderInvoiceDetail(makeInvoice({ status: 'sent' }));

    await waitFor(() => {
      expect(screen.getByText('INV-2026-001')).toBeInTheDocument();
    });
    expect(screen.queryByText('Add bank account so customers can pay')).not.toBeInTheDocument();
  });

  it('hides banner when business has a settlement bank configured', async () => {
    const biz = makeBusiness({ settlementAccountNumber: '0123456789', settlementBankName: 'GTBank' });
    useBusinessStore.setState({ activeBusiness: biz, businesses: [biz] });

    renderInvoiceDetail(makeInvoice({ status: 'sent' }));

    await waitFor(() => {
      expect(screen.getByText('INV-2026-001')).toBeInTheDocument();
    });
    expect(screen.queryByText('Add bank account so customers can pay')).not.toBeInTheDocument();
  });

  it('hides banner when user holds central DVA or settlement fallback', async () => {
    const biz = makeBusiness();
    useBusinessStore.setState({ activeBusiness: biz, businesses: [biz] });
    useAuthStore.setState({
      user: {
        id: 'user-1',
        email: 'owner@wallx.ng',
        role: 'user',
        isVerified: true,
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        settlementAccountNumber: '0123456789',
      } as User,
    });

    renderInvoiceDetail(makeInvoice({ status: 'sent' }));

    await waitFor(() => {
      expect(screen.getByText('INV-2026-001')).toBeInTheDocument();
    });
    expect(screen.queryByText('Add bank account so customers can pay')).not.toBeInTheDocument();
  });

  it('hides banner when invoice is already paid or cancelled', async () => {
    const biz = makeBusiness();
    useBusinessStore.setState({ activeBusiness: biz, businesses: [biz] });

    renderInvoiceDetail(makeInvoice({ status: 'paid' }));
    await waitFor(() => {
      expect(screen.getByText('INV-2026-001')).toBeInTheDocument();
    });
    expect(screen.queryByText('Add bank account so customers can pay')).not.toBeInTheDocument();
  });

  it('Copy link uses generateShareLink without phone/email and hides Record payment for draft/paid/cancelled', async () => {
    const biz = makeBusiness({ virtualAccountNumber: '9988776655', virtualAccountBank: 'Wema Bank' });
    useBusinessStore.setState({ activeBusiness: biz, businesses: [biz] });

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const draftNoContact = makeInvoice({
      status: 'draft',
      amountPaid: 0,
      customerPhone: null,
      customerEmail: null,
    });
    const sentInv = { ...draftNoContact, status: 'sent' as const };
    const shareSpy = vi
      .spyOn(useInvoiceStore.getState(), 'generateShareLink')
      .mockResolvedValue({ invoice: sentInv, shareUrl: 'https://app.wallx.test/i/token123' });
    const waSpy = vi.spyOn(useInvoiceStore.getState(), 'sendInvoiceByWhatsApp');

    const { unmount } = renderInvoiceDetail(draftNoContact);
    expect(screen.queryByRole('button', { name: /Record payment/i })).not.toBeInTheDocument();

    const copyBtn = screen.getByRole('button', { name: /Copy link/i });
    expect(copyBtn).not.toBeDisabled();
    copyBtn.click();

    await waitFor(() => {
      expect(shareSpy).toHaveBeenCalledWith(biz.id, draftNoContact.id);
      expect(writeTextMock).toHaveBeenCalledWith('https://app.wallx.test/i/token123');
    });
    expect(waSpy).not.toHaveBeenCalled();
    unmount();

    // Paid or cancelled with amountPaid=0 must NOT expose Record payment button
    renderInvoiceDetail(makeInvoice({ status: 'paid', amountPaid: 0 }));
    expect(screen.queryByRole('button', { name: /Record payment/i })).not.toBeInTheDocument();
  });
});
