import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sales from '../Sales.tsx';
import api from '@/lib/axios.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCreditStore } from '@/stores/credit.store.ts';

vi.mock('@/pages/SalesImportModal.tsx', () => ({ default: () => <div data-testid="import-modal" /> }));
vi.mock('@/components/AddSaleModal.tsx', () => ({ default: () => <div data-testid="add-modal" /> }));
vi.mock('@/components/ReportExportModal.tsx', () => ({ default: () => <div data-testid="export-modal" /> }));
vi.mock('@/components/TransactionDetailPanel.tsx', () => ({
  default: ({ isOpen, transaction }: { isOpen: boolean; transaction?: { description?: string } | null }) =>
    isOpen ? <div data-testid="detail-panel">{transaction?.description}</div> : null,
}));
vi.mock('../UnverifiedTransactions.tsx', () => ({
  default: () => <div data-testid="unverified-embedded" />,
}));

describe('Sales page view & breakdown characterization tests', () => {
  const mockBiz = {
    id: 'biz-sales-view-1',
    businessName: 'Lagos Retail Hub',
    currency: 'NGN',
    myRole: 'owner',
  };

  const today = new Date().toISOString().slice(0, 10);

  const mockDailyData = {
    date: today,
    totalSales: 35000,
    transactionCount: 2,
    sourceBreakdown: [
      { source: 'cash', total: 20000, count: 1 },
      { source: 'pos', total: 15000, count: 1 },
    ],
    transactions: [
      {
        id: 'sale-d1',
        amount: '20000',
        source: 'cash',
        status: 'confirmed',
        description: 'Ankara Bulk Order',
        customerName: 'Ngozi Okafor',
        transactionDate: `${today}T10:15:00Z`,
        referenceId: 'REF-D1',
        itemsCount: 2,
      },
    ],
  };

  const mockMonthlySummary = {
    month: 12,
    year: 2026,
    totalSales: 120000,
    transactionCount: 4,
    sourceBreakdown: [
      { source: 'bank_transfer', total: 80000, count: 2 },
      { source: 'credit', total: 40000, count: 2 },
    ],
  };

  const mockSalesRows = [
    {
      id: 'sale-m1',
      amount: 80000,
      source: 'bank_transfer',
      status: 'confirmed',
      description: 'Wholesale Fabrics',
      customerName: 'Tunde Bello',
      transactionDate: `${today}T09:00:00Z`,
      referenceId: 'REF-M1',
      itemsCount: 1,
      needsVerification: false,
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    useBusinessStore.setState({
      activeBusiness: mockBiz as never,
      businesses: [mockBiz as never],
    });
    useCreditStore.setState({
      summary: {
        totalOutstanding: 45000,
        overdueAmount: 17500,
        activeDebtors: 2,
      } as never,
      fetchSummary: vi.fn().mockResolvedValue(undefined) as never,
    });

    vi.spyOn(api, 'get').mockImplementation((url: string) => {
      if (url.includes('/summary')) {
        return Promise.resolve({ data: { success: true, data: mockMonthlySummary } }) as never;
      }
      if (url.includes('/daily')) {
        return Promise.resolve({ data: { success: true, data: mockDailyData } }) as never;
      }
      return Promise.resolve({
        data: {
          success: true,
          data: mockSalesRows,
          pagination: { page: 1, limit: 15, total: 1, totalPages: 1, hasPrev: false, hasNext: false },
        },
      }) as never;
    });
  });

  it('renders receivables alert banner and daily view strip with register row', async () => {
    render(
      <MemoryRouter initialEntries={['/sales']}>
        <Sales />
      </MemoryRouter>
    );

    expect(await screen.findByText('Outstanding Debt (Receivables)')).toBeInTheDocument();
    expect(screen.getByText('₦45,000.00')).toBeInTheDocument();
    expect(screen.getByText('2 active debtor accounts')).toBeInTheDocument();
    expect(screen.getByText('Past Due / Overdue Debt')).toBeInTheDocument();
    expect(screen.getByText('₦17,500.00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View Debtors/i })).toHaveAttribute('href', '/debtors');
    expect(screen.getByRole('link', { name: /Send Reminders/i })).toHaveAttribute('href', '/debtors?status=overdue');

    expect(await screen.findByText('Daily Summary')).toBeInTheDocument();
    expect(screen.getByText('₦35,000.00')).toBeInTheDocument();
    expect(screen.getByText('Ankara Bulk Order')).toBeInTheDocument();
    expect(screen.getByText('Ngozi Okafor')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument();
    });
  });

  it('renders Monthly breakdown, filters rows, and opens TransactionDetailPanel', async () => {
    render(
      <MemoryRouter initialEntries={['/sales?tab=monthly']}>
        <Sales />
      </MemoryRouter>
    );

    expect(await screen.findByText('Monthly Summary')).toBeInTheDocument();
    expect(screen.getByText('₦120,000.00')).toBeInTheDocument();
    expect(screen.getAllByText('₦80,000.00').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('₦40,000.00').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('By Payment Type')).toBeInTheDocument();

    // Open filter drawer and set Payment Type filter
    fireEvent.click(screen.getByRole('button', { name: /Filters/i }));
    const searchInput = screen.getByPlaceholderText('Search by customer, description, reference...');
    fireEvent.change(searchInput, { target: { value: 'Wholesale' } });
    expect(screen.getByRole('button', { name: /Clear all/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear all/i }));
    expect(screen.queryByRole('button', { name: /Clear all/i })).not.toBeInTheDocument();

    // Click desktop row to open transaction detail panel
    const descCells = await screen.findAllByText('Wholesale Fabrics');
    fireEvent.click(descCells[0]);
    expect(await screen.findByTestId('detail-panel')).toHaveTextContent('Wholesale Fabrics');
  });
});
