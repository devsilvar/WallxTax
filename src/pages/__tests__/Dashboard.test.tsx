import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../Dashboard.tsx';
import api from '@/lib/axios.ts';
import { dashboardCache } from '@/lib/dashboardCache.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useCreditStore } from '@/stores/credit.store.ts';

vi.mock('@/components/CreateBusinessModal.tsx', () => ({
  default: () => <div data-testid="create-business-modal" />,
}));
vi.mock('@/components/PinModal.tsx', () => ({
  default: ({
    isOpen,
    onClose,
    onSuccess,
  }: {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (token: string) => void;
  }) =>
    isOpen ? (
      <div data-testid='pin-modal'>
        <button
          type='button'
          onClick={() => {
            onSuccess('stepup-token-1');
            onClose();
          }}
        >
          Confirm PIN Mock
        </button>
      </div>
    ) : null,
}));
vi.mock('@/components/FreeWelcomeModal.tsx', () => ({
  default: () => <div data-testid="free-welcome-modal" />,
}));
vi.mock('@/components/PendingActivationModal.tsx', () => ({
  default: () => <div data-testid="pending-activation-modal" />,
}));
vi.mock('@/components/dashboard/SalesExpenseChart.tsx', () => ({
  default: () => <div data-testid="sales-expense-chart" />,
}));
vi.mock('@/components/TaxProfileMigrationBanner.tsx', () => ({
  default: () => <div data-testid="tax-migration-banner" />,
}));

describe('Dashboard page characterization tests', () => {
  const mockBusiness = {
    id: 'biz-dash-1',
    businessName: 'Zara Textiles Ltd',
    merchantId: 'PMTW0001234',
    currency: 'NGN',
    myRole: 'owner',
    userId: 'user-dash-1',
    myPermissions: { canViewReports: true, canViewSales: true, canViewExpenses: true },
  };

  const baseDashboardData = {
    currentMonth: {
      id: 'rep-cur-1',
      taxMonth: '2026-12',
      totalSales: 200000,
      totalExpenses: 50000,
      grossProfit: 150000,
      taxPayable: 15000,
      taxRate: 7.5,
      profitMargin: 75,
      paymentStatus: 'unpaid',
      isFinalized: false,
      isLocked: false,
    },
    trends: [
      {
        taxMonth: '2026-12',
        totalSales: 200000,
        totalExpenses: 50000,
        grossProfit: 150000,
        taxPayable: 15000,
        taxRate: 7.5,
        profitMargin: 75,
        paymentStatus: 'unpaid',
        isFinalized: false,
        isLocked: false,
      },
    ],
    lifetime: {
      totalSales: 500000,
      totalExpenses: 120000,
      totalTaxPayable: 35000,
      reportsCount: 4,
    },
    unpaidCount: 1,
    taxConfig: {
      currentRate: 7.5,
      currency: 'NGN',
      authority: 'NRS',
      vatChargeable: true,
    },
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    dashboardCache.clear();
    localStorage.clear();
    sessionStorage.clear();

    useBusinessStore.setState({
      activeBusiness: mockBusiness as never,
      businesses: [mockBusiness as never],
      isLoading: false,
    });
    useAuthStore.setState({
      user: {
        id: 'user-dash-1',
        firstName: 'Adebayo',
        email: 'adebayo@wallx.test',
        isOwnerAccount: true,
        bvn: '12345678901',
        bvnVerifiedAt: '2026-01-10T00:00:00Z',
      } as never,
      isAuthenticated: true,
    });
    useCreditStore.setState({
      summary: {
        totalOutstanding: 50000,
        overdueAmount: 10000,
        activeDebtors: 2,
        recoveredThisMonth: 25000,
      } as never,
      summaryError: null,
      credits: [],
      fetchSummary: vi.fn().mockResolvedValue(undefined) as never,
      fetchCredits: vi.fn().mockResolvedValue(undefined) as never,
    });
  });

  it('renders KPI strip, MetricRow figures, LoadFailureMini on partial bundle failure, and EmptyMini fallbacks', async () => {
    vi.spyOn(api, 'get').mockImplementation((url: string) => {
      if (url.includes('/tax/dashboard-bundle')) {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              dashboard: baseDashboardData,
              recentSales: [],
              recentExpenses: [],
              recentReports: [],
              failedSections: ['recent sales'],
            },
          },
        }) as never;
      }
      return Promise.resolve({ data: { success: true, data: null } }) as never;
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Zara Textiles Ltd/)).toBeInTheDocument();
    expect(screen.getByText('PMT-0001234')).toBeInTheDocument();

    // Current Month MetricRows + healthy margin status
    expect(screen.getByText('Healthy Margin (≥20%)')).toBeInTheDocument();
    expect(screen.getAllByText('₦200,000.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('₦50,000.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Net VAT @ 7.5%')).toBeInTheDocument();
    expect(screen.getAllByText('₦15,000.00').length).toBeGreaterThanOrEqual(1);

    // Partial failure renders LoadFailureMini for Recent Sales
    expect(screen.getByText("Recent sales couldn't be loaded")).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Retry/i }).length).toBeGreaterThanOrEqual(1);

    // Empty lists render EmptyMini cards
    expect(screen.getByText('No expenses recorded yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add Expense/i })).toHaveAttribute('href', '/expenses');
    expect(screen.getByText('No debtors yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go to Debtors/i })).toHaveAttribute('href', '/debtors');
  });

  it('recovers populated Recent Sales, Expenses, and Debtors on Retry click', async () => {
    let callCount = 0;
    vi.spyOn(api, 'get').mockImplementation((url: string) => {
      if (url.includes('/tax/dashboard-bundle')) {
        callCount += 1;
        if (callCount === 1) {
          return Promise.resolve({
            data: {
              success: true,
              data: {
                dashboard: baseDashboardData,
                recentSales: [],
                recentExpenses: [],
                recentReports: [],
                failedSections: ['recent sales'],
              },
            },
          }) as never;
        }
        return Promise.resolve({
          data: {
            success: true,
            data: {
              dashboard: baseDashboardData,
              recentSales: [
                {
                  id: 's-1',
                  description: 'Silk Kaftan Batch',
                  source: 'bank_transfer',
                  amount: 85000,
                  status: 'confirmed',
                  transactionDate: '2026-12-01T10:00:00Z',
                },
              ],
              recentExpenses: [
                {
                  id: 'e-1',
                  description: 'Fabric Restock',
                  category: 'inventory',
                  amount: 30000,
                  expenseDate: '2026-12-01T09:00:00Z',
                },
              ],
              recentReports: [],
              failedSections: [],
            },
          },
        }) as never;
      }
      return Promise.resolve({ data: { success: true, data: null } }) as never;
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    const retryButtons = await screen.findAllByRole('button', { name: /Retry/i });
    fireEvent.click(retryButtons[retryButtons.length - 1]);

    expect(await screen.findByText('Silk Kaftan Batch')).toBeInTheDocument();
    expect(screen.getByText('+₦85,000.00')).toBeInTheDocument();
    expect(screen.getByText('Fabric Restock')).toBeInTheDocument();
    expect(screen.getByText('-₦30,000.00')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText("Recent sales couldn't be loaded")).not.toBeInTheDocument();
    });
  });

  it('renders populated Receivables, Trends, Recent Debtors, Recent Reports, and toggles revealed BVN without re-prompting PIN', async () => {
    useCreditStore.setState({
      credits: [
        {
          id: 'cr-1',
          customerName: 'Kano Traders',
          customerPhone: '08031234567',
          dueDate: '2026-12-20T00:00:00Z',
          status: 'active',
          balance: 120000,
        },
      ] as never,
    });

    vi.spyOn(api, 'get').mockImplementation((url: string) => {
      if (url.includes('/tax/dashboard-bundle')) {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              dashboard: baseDashboardData,
              recentSales: [],
              recentExpenses: [],
              recentReports: [
                {
                  id: 'rep-1',
                  taxMonth: '2026-12',
                  totalSales: 200000,
                  totalExpenses: 50000,
                  taxPayable: 15000,
                  paymentStatus: 'unpaid',
                  isFinalized: true,
                },
              ],
              failedSections: [],
            },
          },
        }) as never;
      }
      return Promise.resolve({ data: { success: true, data: null } }) as never;
    });

    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({
      data: { success: true, data: { bvn: '22233344455' } },
    } as never);

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Receivables & Debtors')).toBeInTheDocument();
    expect(screen.getByText('2 active')).toBeInTheDocument();
    expect(screen.getByText('Needs urgent collection')).toBeInTheDocument();
    expect(screen.getByText('₦25,000.00')).toBeInTheDocument();

    expect(screen.getByText('Monthly Trends')).toBeInTheDocument();
    expect(screen.getByText('75.0%')).toBeInTheDocument();

    expect(screen.getByText('Kano Traders')).toBeInTheDocument();
    expect(screen.getByText('₦120,000.00')).toBeInTheDocument();

    expect(screen.getByText('Recent Reports')).toBeInTheDocument();
    expect(
      screen
        .getAllByRole('link', { name: /View/i })
        .some((link) => link.getAttribute('href') === '/tax?highlight=rep-1'),
    ).toBe(true);

    const bvnButton = screen.getByTitle('Click to reveal BVN (PIN required)');
    fireEvent.click(bvnButton);

    const confirmPinBtn = await screen.findByRole('button', {
      name: 'Confirm PIN Mock',
    });
    fireEvent.click(confirmPinBtn);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/reveal-bvn', {
        stepUpToken: 'stepup-token-1',
      });
    });
    expect(await screen.findByText('22233344455')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Click to hide BVN'));
    expect(screen.queryByText('22233344455')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Click to reveal BVN (PIN required)'));
    expect(screen.getByText('22233344455')).toBeInTheDocument();
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('pin-modal')).not.toBeInTheDocument();
  });
});
