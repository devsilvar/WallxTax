import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SalesTransaction } from '@/types/index.ts';

const {
  mockApiGet,
  mockApiPost,
  mockApiPut,
  mockInvalidateDashboard,
  mockCreateCredit,
} = vi.hoisted(() => ({
  mockApiGet: vi.fn(),
  mockApiPost: vi.fn(),
  mockApiPut: vi.fn(),
  mockInvalidateDashboard: vi.fn(),
  mockCreateCredit: vi.fn(),
}));

vi.mock('@/lib/axios.ts', () => ({
  default: {
    get: mockApiGet,
    post: mockApiPost,
    put: mockApiPut,
  },
  getErrorMessage: (_err: unknown, fallback: string) => fallback,
}));

vi.mock('@/stores/dashboard.store.ts', () => ({
  useDashboardEvents: (selector: (s: { invalidateDashboard: typeof mockInvalidateDashboard }) => unknown) =>
    selector({ invalidateDashboard: mockInvalidateDashboard }),
}));

vi.mock('@/stores/credit.store.ts', () => ({
  useCreditStore: {
    getState: () => ({ createCredit: mockCreateCredit }),
  },
}));

vi.mock('@/stores/customer.store.ts', () => ({
  useCustomerStore: (selector: (s: { customers: never[] }) => unknown) =>
    selector({ customers: [] }),
}));

vi.mock('@/hooks/useSubscriptionWriteGate.ts', () => ({
  useSubscriptionWriteGate: () => ({
    writesBlocked: false,
    blockIfNeeded: () => false,
  }),
}));

vi.mock('@/hooks/useSSE', () => ({
  useSSE: vi.fn(),
}));

vi.mock('@/hooks/useDisplayCurrency', () => ({
  useDisplayCurrency: () => 'NGN',
}));

vi.mock('@/components/SaleItemsEditor.tsx', () => ({
  default: () => <div data-testid='sale-items-editor'>Sale Items Editor</div>,
}));

vi.mock('@/components/customers/CustomerAutocomplete.tsx', () => ({
  default: ({ label }: { label: string }) => (
    <div data-testid='customer-autocomplete'>{label}</div>
  ),
}));

vi.mock('@/components/customers/VoucherAuthModal.tsx', () => ({
  default: () => null,
}));

vi.mock('@/components/customers/CustomerVoucherCreateModal.tsx', () => ({
  default: () => null,
}));

vi.mock('@/components/ui/PhoneInput.tsx', () => ({
  default: ({
    value,
    onChange,
    placeholder,
  }: {
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
  }) => (
    <input
      aria-label='Customer Phone (Auto-Capture)'
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import AddSaleModal from '@/components/AddSaleModal.tsx';

describe('AddSaleModal characterization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApiGet.mockImplementation((url: string) => {
      if (url === '/transaction-classifications') {
        return Promise.resolve({
          data: {
            data: [
              { id: 'c-1', name: 'Product Sale', category: 'revenue', description: null },
            ],
          },
        });
      }
      if (url.includes('/sales/unverified')) {
        return Promise.resolve({ data: { data: [] } });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    mockApiPost.mockResolvedValue({ data: { data: { id: 'sale-new' } } });
    mockApiPut.mockResolvedValue({ data: { data: { id: 'sale-1' } } });
    mockCreateCredit.mockResolvedValue({ id: 'cr-1' });
  });

  it('switches to service mode and creates a cash sale', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSaved = vi.fn();

    render(
      <AddSaleModal
        isOpen
        businessId='biz-1'
        editSale={null}
        onClose={onClose}
        onSaved={onSaved}
      />,
    );

    expect(screen.getByText('New Sale')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /Professional Service/i }),
    );
    await user.type(screen.getByPlaceholderText('0.00'), '4500');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith(
        '/businesses/biz-1/sales',
        expect.objectContaining({
          source: 'cash',
          amount: 4500,
        }),
      );
    });
    expect(onSaved).toHaveBeenCalledWith('created');
    expect(onClose).toHaveBeenCalled();
  });

  it('shows credit sale fields and DVA/voucher payment sections on source change', async () => {
    const user = userEvent.setup();

    render(
      <AddSaleModal
        isOpen
        businessId='biz-1'
        editSale={null}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    const paymentSelect = screen.getByLabelText('Payment Type');
    await user.selectOptions(paymentSelect, 'credit');

    expect(
      screen.getByText(/Revenue Counted at Point of Sale/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Record Credit Sale' }),
    ).toBeInTheDocument();

    await user.selectOptions(paymentSelect, 'bank_transfer');
    expect(
      await screen.findByText(/Link to pending bank transfer/i),
    ).toBeInTheDocument();

    await user.selectOptions(paymentSelect, 'store_voucher');
    expect(screen.getByText('No voucher verified yet')).toBeInTheDocument();
  });

  it('prefills Edit Sale mode and submits PUT update', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();

    const editSale: SalesTransaction = {
      id: 'sale-1',
      businessId: 'biz-1',
      amount: 12000,
      source: 'pos',
      description: 'Counter POS',
      customerName: 'Tunde',
      transactionDate: '2026-06-01T00:00:00.000Z',
      finalClassification: 'Product Sale',
      createdAt: '2026-06-01T00:00:00.000Z',
    };

    render(
      <AddSaleModal
        isOpen
        businessId='biz-1'
        editSale={editSale}
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    );

    expect(screen.getByText('Edit Sale')).toBeInTheDocument();
    expect(screen.getByDisplayValue('12000')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Update' }));

    await waitFor(() => {
      expect(mockApiPut).toHaveBeenCalledWith(
        '/businesses/biz-1/sales/sale-1',
        expect.objectContaining({
          source: 'pos',
          amount: 12000,
        }),
      );
    });
    expect(onSaved).toHaveBeenCalledWith('updated');
  });
});
