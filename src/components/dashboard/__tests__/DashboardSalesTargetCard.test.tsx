import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import api from '@/lib/axios.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useDashboardEvents } from '@/stores/dashboard.store.ts';
import type { Business } from '@/types/index.ts';

import { DashboardSalesTargetCard } from '../DashboardSalesTargetCard.tsx';

const ownerBusiness: Business = {
  id: 'biz-target-1',
  userId: 'user-owner-1',
  businessName: 'Zara Textiles Ltd',
  ownerName: 'Adebayo',
  merchantId: 'PMTW0001234',
  defaultProfitMargin: 20,
  taxReminderDay: 25,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  myRole: 'owner',
};

const viewerBusiness: Business = {
  ...ownerBusiness,
  myRole: 'viewer',
  userId: 'someone-else',
  myPermissions: {
    'sales.read': true,
    'sales.update': false,
  },
};

function mockActiveUser(): void {
  const futureTrial = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  useAuthStore.setState({
    user: {
      id: 'user-owner-1',
      email: 'owner@wallx.test',
      role: 'user',
      isVerified: true,
      isActive: true,
      createdAt: futureTrial,
      trialEndsAt: futureTrial,
      subscriptionTier: 'starter',
    },
    isAuthenticated: true,
  });
}

describe('DashboardSalesTargetCard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useDashboardEvents.getState().reset();
    mockActiveUser();
  });

  it('renders a one-line skeleton while the target request is pending', () => {
    vi.spyOn(api, 'get').mockImplementation(() => new Promise(() => {}) as never);

    render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    expect(screen.getByTestId('sales-target-skeleton')).toBeInTheDocument();
  });

  it('renders nothing when the API returns 500 error', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('Request failed with status code 500'));

    const { container } = render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.queryByTestId('sales-target-skeleton')).not.toBeInTheDocument();
    });
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when API returns data: null', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { success: true, data: null },
    } as never);

    const { container } = render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.queryByTestId('sales-target-skeleton')).not.toBeInTheDocument();
    });
    expect(container.firstChild).toBeNull();
  });

  it('renders the set-target strip with empty input and populates input on suggestion click without auto-saving', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          month: '2026-12',
          target: null,
          monthToDateSales: 0,
          daysInMonth: 31,
          dayOfMonth: 29,
          suggestion: 420000,
        },
      },
    } as never);
    const putSpy = vi.spyOn(api, 'put').mockResolvedValue({
      data: {
        success: true,
        data: {
          id: 'tgt-1',
          businessId: ownerBusiness.id,
          month: '2026-12',
          amount: 420000,
          setAt: '2026-12-29T10:00:00Z',
          updatedAt: '2026-12-29T10:00:00Z',
        },
      },
    } as never);

    render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Set a December sales target')).toBeInTheDocument();
    const input = screen.getByLabelText('Set a December sales target') as HTMLInputElement;
    // Suggestion is NEVER pre-filled
    expect(input.value).toBe('');

    const chip = screen.getByRole('button', {
      name: /Based on your last 3 months/i,
    });
    fireEvent.click(chip);

    expect(input.value).toBe('420000');
    expect(putSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith(
        `/businesses/${ownerBusiness.id}/sales/target`,
        { amount: 420000 }
      );
    });
  });

  it('renders On track state at 64% when pace meets 95% threshold', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          month: '2026-11',
          target: { amount: 500000, setAt: '2026-11-01T00:00:00Z' },
          monthToDateSales: 320000,
          daysInMonth: 30,
          dayOfMonth: 15,
          suggestion: null,
        },
      },
    } as never);

    render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    expect(await screen.findByText('On track')).toBeInTheDocument();
    expect(screen.getByText(/64% ·/)).toBeInTheDocument();
    expect(screen.getByText(/15 days left/)).toBeInTheDocument();
    expect(screen.getByText(/Projected:/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Log sale/i })).toHaveAttribute('href', '/sales');
  });

  it('renders Behind state at 50% when pace is between 70% and 95%', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          month: '2026-11',
          target: { amount: 500000, setAt: '2026-11-01T00:00:00Z' },
          monthToDateSales: 250000,
          daysInMonth: 30,
          dayOfMonth: 20,
          suggestion: null,
        },
      },
    } as never);

    render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Behind')).toBeInTheDocument();
    expect(screen.getByText(/50% ·/)).toBeInTheDocument();
    expect(screen.getByText(/gets you back on pace/)).toBeInTheDocument();
  });

  it('renders Target reached when >=100%, caps progress bar at 100, and hides projection on day 1', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          month: '2026-12',
          target: { amount: 500000, setAt: '2026-12-01T00:00:00Z' },
          monthToDateSales: 550000,
          daysInMonth: 31,
          dayOfMonth: 1,
          suggestion: null,
        },
      },
    } as never);

    render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Target reached')).toBeInTheDocument();
    expect(screen.getByText(/110% ·/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    expect(screen.queryByText(/Projected:/)).not.toBeInTheDocument();
  });

  it('hides the edit pencil for view-only members lacking sales.update', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          month: '2026-12',
          target: { amount: 500000, setAt: '2026-12-01T00:00:00Z' },
          monthToDateSales: 320000,
          daysInMonth: 31,
          dayOfMonth: 20,
          suggestion: null,
        },
      },
    } as never);

    render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={viewerBusiness} />
      </MemoryRouter>
    );

    expect(await screen.findByText('December sales target')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Edit monthly sales target' })
    ).not.toBeInTheDocument();
  });

  it('pre-fills current target on edit, handles PUT failure inline without closing, and retries cleanly', async () => {
    const getSpy = vi
      .spyOn(api, 'get')
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            month: '2026-12',
            target: { amount: 500000, setAt: '2026-12-01T00:00:00Z' },
            monthToDateSales: 320000,
            daysInMonth: 31,
            dayOfMonth: 20,
            suggestion: 420000,
          },
        },
      } as never)
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            month: '2026-12',
            target: { amount: 600000, setAt: '2026-12-01T00:00:00Z' },
            monthToDateSales: 320000,
            daysInMonth: 31,
            dayOfMonth: 20,
            suggestion: 420000,
          },
        },
      } as never);

    const putSpy = vi
      .spyOn(api, 'put')
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            id: 'tgt-1',
            businessId: ownerBusiness.id,
            month: '2026-12',
            amount: 600000,
            setAt: '2026-12-01T00:00:00Z',
            updatedAt: '2026-12-29T10:00:00Z',
          },
        },
      } as never);

    render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    const pencil = await screen.findByRole('button', {
      name: 'Edit monthly sales target',
    });
    fireEvent.click(pencil);

    const input = screen.getByLabelText('Update December sales target') as HTMLInputElement;
    expect(input.value).toBe('500000');

    fireEvent.change(input, { target: { value: '600000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Network unavailable');
    expect(screen.getByLabelText('Update December sales target')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledTimes(2);
      expect(getSpy).toHaveBeenCalledTimes(2);
      expect(screen.getByText('December sales target')).toBeInTheDocument();
    });
  });

  it('refetches when invalidationCounter increments', async () => {
    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          month: '2026-12',
          target: { amount: 500000, setAt: '2026-12-01T00:00:00Z' },
          monthToDateSales: 100000,
          daysInMonth: 31,
          dayOfMonth: 15,
          suggestion: null,
        },
      },
    } as never);

    render(
      <MemoryRouter>
        <DashboardSalesTargetCard business={ownerBusiness} />
      </MemoryRouter>
    );

    await screen.findByText('December sales target');
    expect(getSpy).toHaveBeenCalledTimes(1);

    act(() => {
      useDashboardEvents.getState().invalidateDashboard('sale_created');
    });

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(2);
    });
  });
});
