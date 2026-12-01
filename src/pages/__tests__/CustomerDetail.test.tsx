import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CustomerDetail from '../CustomerDetail.tsx';
import api from '@/lib/axios.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCustomerStore } from '@/stores/customer.store.ts';
import { useAuthStore } from '@/stores/auth.store.ts';

const baseCustomer = {
  id: 'cust-1',
  businessId: 'biz-1',
  name: 'Adebayo Ogunlesi',
  email: 'adebayo@example.com',
  phone: '+2348031234567',
  address: '12 Broad St',
  city: 'Ikeja',
  state: 'Lagos',
  taxId: 'TIN-123456',
  notes: 'Prefers morning delivery',
  isActive: true,
  voucherBonusPct: 5,
  createdAt: '2026-01-05T10:00:00.000Z',
};

const baseCard = {
  id: 'card-1',
  businessId: 'biz-1',
  customerId: 'cust-1',
  cardCode: 'WXC-1001',
  balance: 5000,
  isActive: true,
  createdAt: '2026-01-10T10:00:00.000Z',
  updatedAt: '2026-01-10T10:00:00.000Z',
};

const baseKpis = {
  totalSpent: 45000,
  orderCount: 2,
  avgOrder: 22500,
  lastPurchaseAt: '2026-02-14T10:00:00.000Z',
  firstSeenAt: '2026-01-06T10:00:00.000Z',
  outstandingCredit: 12000,
  voucherBalance: 5000,
  totalInvoices: 1,
  totalCredits: 1,
  totalCreditPayments: 8000,
};

const baseHistory = [
  {
    id: 'tl-1',
    kind: 'sale',
    date: '2026-02-14T10:00:00.000Z',
    amount: 25000,
    status: 'confirmed',
    title: 'Purchase #1',
    subtitle: '2 bags of rice',
    refId: 'REF-001',
  },
];

function renderCustomerPage(initialPath = '/customers/cust-1') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path='/customers/:customerId' element={<CustomerDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('CustomerDetail page characterization tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useCustomerStore.getState().clear();
    useBusinessStore.setState({
      activeBusiness: {
        id: 'biz-1',
        businessName: 'WallX Test Shop',
        currency: 'NGN',
        myRole: 'owner',
        userId: 'user-1',
        voucherBonusPct: 2,
      } as never,
    });
    useAuthStore.setState({
      user: { id: 'user-1', email: 'owner@test.com', isOwnerAccount: true } as never,
      isAuthenticated: true,
    });
  });

  function setupDefaultApi(kpisOverride = baseKpis) {
    const getSpy = vi.spyOn(api, 'get').mockImplementation((url: string) => {
      if (url === '/businesses/biz-1/customers/cust-1') {
        return Promise.resolve({
          data: {
            success: true,
            data: { customer: baseCustomer, card: baseCard, kpis: kpisOverride },
          },
        }) as never;
      }
      if (url === '/businesses/biz-1/customers/cust-1/history') {
        return Promise.resolve({
          data: {
            success: true,
            data: baseHistory,
            pagination: { page: 1, limit: 20, total: 1, totalPages: 1, hasPrev: false, hasNext: false },
          },
        }) as never;
      }
      if (url === '/businesses/biz-1/sales') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'sale-1',
                description: 'Bulk Flour Sale',
                referenceId: 'S-100',
                transactionDate: '2026-02-14T10:00:00.000Z',
                source: 'bank_transfer',
                amount: 25000,
                status: 'confirmed',
              },
            ],
          },
        }) as never;
      }
      if (url === '/businesses/biz-1/invoices') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'inv-1',
                customerId: 'cust-1',
                customerName: 'Adebayo Ogunlesi',
                invoiceNumber: 'INV-0042',
                issueDate: '2026-02-01T00:00:00.000Z',
                dueDate: '2026-02-15T00:00:00.000Z',
                total: 15000,
                status: 'sent',
              },
            ],
          },
        }) as never;
      }
      return Promise.resolve({ data: { success: true, data: null } }) as never;
    });
    return { getSpy };
  }

  it('renders header profile, contact details, KPI strip, and overview timeline with sub-filter', async () => {
    const { getSpy } = setupDefaultApi();
    renderCustomerPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Adebayo Ogunlesi' })).toBeInTheDocument();
    });

    expect(screen.getByText('+2348031234567')).toBeInTheDocument();
    expect(screen.getByText('adebayo@example.com')).toBeInTheDocument();
    expect(screen.getByText('12 Broad St, Ikeja, Lagos')).toBeInTheDocument();
    expect(screen.getByText('TIN-123456')).toBeInTheDocument();
    expect(screen.getByText('Prefers morning delivery')).toBeInTheDocument();

    expect(screen.getByText('₦45,000.00')).toBeInTheDocument();
    expect(screen.getByText('WXC-1001')).toBeInTheDocument();
    expect(screen.getByText('Purchase #1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Repayments' }));
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(
        '/businesses/biz-1/customers/cust-1/history',
        { params: { page: 1, limit: 20, type: 'credit_payment' } },
      );
    });
  });

  it('switches cleanly across Sales, Invoices, Credit Obligations, and Store Card tabs', async () => {
    setupDefaultApi();
    renderCustomerPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Sales (2)' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Sales (2)' }));
    await waitFor(() => {
      expect(screen.getByText('Bulk Flour Sale')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Invoices (1)' }));
    await waitFor(() => {
      expect(screen.getByText('INV-0042')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Credit Obligations (1)' }));
    expect(screen.getByText('Outstanding Balance')).toBeInTheDocument();
    expect(screen.getByText('Total Repaid')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Store Card' }));
    expect(screen.getByText('Virtual Card Privileges')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Top Up Voucher' })).toBeInTheDocument();
  });

  it('opens Edit Customer Profile modal with disclosure sections and submits PATCH payload', async () => {
    setupDefaultApi();
    const patchSpy = vi.spyOn(api, 'patch').mockResolvedValue({
      data: { success: true, data: { ...baseCustomer, name: 'Adebayo Updated' } },
    } as never);

    renderCustomerPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByText('Edit Customer Profile')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Location & Address/i }));
    expect(screen.getByPlaceholderText('12 Commercial Avenue')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Advanced Settings/i }));
    expect(screen.getByPlaceholderText('Leave blank')).toBeInTheDocument();

    const nameInput = screen.getByDisplayValue('Adebayo Ogunlesi');
    fireEvent.change(nameInput, { target: { value: 'Adebayo Updated' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/businesses/biz-1/customers/cust-1', {
        name: 'Adebayo Updated',
      });
    });
  });

  it('shows Delete button when customer has zero transactions and triggers DELETE on confirm', async () => {
    setupDefaultApi({
      ...baseKpis,
      orderCount: 0,
      totalInvoices: 0,
      totalCredits: 0,
    });
    const deleteSpy = vi.spyOn(api, 'delete').mockResolvedValue({ data: { success: true } } as never);

    renderCustomerPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Adebayo Ogunlesi' })).toBeInTheDocument();
    });

    // Trash delete button is rendered alongside Archive/Edit when counts are all 0
    const buttons = screen.getAllByRole('button');
    const trashBtn = buttons.find((b) => b.querySelector('svg.lucide-trash-2'));
    expect(trashBtn).toBeDefined();

    fireEvent.click(trashBtn!);
    expect(screen.getByText('Delete Customer Profile')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/businesses/biz-1/customers/cust-1');
    });
  });
});
