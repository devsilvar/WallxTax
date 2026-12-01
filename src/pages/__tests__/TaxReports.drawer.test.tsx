import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TaxReports from '../TaxReports.tsx';
import api from '@/lib/axios.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useAuthStore } from '@/stores/auth.store.ts';

vi.mock('../TaxAnalytics.tsx', () => ({
  default: () => <div data-testid='tax-analytics-view'>Tax Analytics</div>,
}));
vi.mock('../Payments.tsx', () => ({
  default: () => <div data-testid='payments-view'>Payments</div>,
}));
vi.mock('@/components/TaxProfileCard.tsx', () => ({
  default: () => <div data-testid='tax-profile-card'>Tax Profile</div>,
}));
vi.mock('@/components/FinalizeConfirmationModal.tsx', () => ({
  default: () => null,
}));
vi.mock('@/components/PaymentConfirmationModal.tsx', () => ({
  default: () => null,
}));

const samplePaidReport = {
  id: 'rep-paid-1',
  businessId: 'biz-tax-1',
  taxMonth: '2026-01-01T00:00:00.000Z',
  totalSales: 500000,
  totalExpenses: 200000,
  grossProfit: 300000,
  taxRate: 7.5,
  taxPayable: 22500,
  profitMargin: 60,
  paymentStatus: 'completed',
  isFinalized: true,
  isLocked: true,
  lockedAt: '2026-02-10T12:00:00.000Z',
  isNilReturn: false,
  taxBasis: 'vat',
  latestPayment: {
    id: 'pay-1',
    businessId: 'biz-tax-1',
    taxReportId: 'rep-paid-1',
    amountPaid: 22500,
    paymentMethod: 'paystack',
    transactionReference: 'WALLX-TX-REF-9876543210',
    paymentDate: '2026-02-10T12:00:00.000Z',
  },
  createdAt: '2026-01-31T00:00:00.000Z',
  updatedAt: '2026-02-10T12:00:00.000Z',
};

describe('TaxReports drawer and form characterization', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useBusinessStore.setState({
      activeBusiness: {
        id: 'biz-tax-1',
        businessName: 'WallX Test Merchants',
        currency: 'NGN',
        myRole: 'owner',
        userId: 'user-1',
      } as never,
    });
    useAuthStore.setState({
      user: { id: 'user-1', email: 'owner@test.com', isOwnerAccount: true } as never,
      isAuthenticated: true,
    });

    vi.spyOn(api, 'get').mockImplementation((url: string) => {
      if (url.includes('/tax/reports')) {
        return Promise.resolve({
          data: {
            success: true,
            data: [samplePaidReport],
            pagination: { page: 1, limit: 12, total: 1, totalPages: 1, hasPrev: false, hasNext: false },
          },
        }) as never;
      }
      return Promise.resolve({ data: { success: true, data: null } }) as never;
    });
  });

  it('expands compact master row to show settled drawer details and toggles closed', async () => {
    render(
      <MemoryRouter initialEntries={['/tax']}>
        <TaxReports />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Paid & Remitted/i)).toBeInTheDocument();
    });

    const viewBtn = screen.getByRole('button', { name: 'View' });
    fireEvent.click(viewBtn);

    expect(
      screen.getByText('NRS Statutory Settlement Confirmation'),
    ).toBeInTheDocument();
    expect(screen.getByText('Compliant & Locked')).toBeInTheDocument();
    expect(screen.getByText('WALLX-TX-REF-9876543210')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Download Assessment Slip \(PDF\)/i }),
    ).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: 'Close' });
    fireEvent.click(closeBtn);
    expect(
      screen.queryByText('NRS Statutory Settlement Confirmation'),
    ).not.toBeInTheDocument();
  });

  it('toggles Calculate Monthly Tax form via Calculate Tax and Cancel buttons', async () => {
    render(
      <MemoryRouter initialEntries={['/tax']}>
        <TaxReports />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Calculate Tax/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Calculate Tax/i }));
    expect(screen.getByText('Calculate Monthly Tax')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Calculate Monthly Tax')).not.toBeInTheDocument();
  });
});
