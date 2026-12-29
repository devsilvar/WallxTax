import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';

import api from '@/lib/axios.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import type { Business } from '@/types/index.ts';

import TaxProfileMigrationBanner from '../TaxProfileMigrationBanner.tsx';

vi.mock('@/components/TaxAssessmentModal.tsx', () => ({
  default: () => null,
}));

const bizA: Business = {
  id: 'biz-banner-a',
  userId: 'user-1',
  businessName: 'Alpha Retail',
  ownerName: 'Ada',
  merchantId: 'PMTW101',
  defaultProfitMargin: 20,
  taxReminderDay: 25,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  myRole: 'owner',
};

const bizB: Business = {
  ...bizA,
  id: 'biz-banner-b',
  businessName: 'Beta Foods',
  merchantId: 'PMTW102',
};

describe('TaxProfileMigrationBanner', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    useAuthStore.setState({
      user: {
        id: 'user-1',
        email: 'ada@wallx.test',
        role: 'user',
        isVerified: true,
        isActive: true,
        createdAt: '2026-01-01T00:00:00Z',
      },
      isAuthenticated: true,
    });
    useBusinessStore.setState({
      activeBusiness: bizA,
      businesses: [bizA, bizB],
      isLoading: false,
    });
  });

  it('renders banner when profile is incomplete and closes when dismiss button is clicked', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { success: true, data: null },
    } as never);

    render(<TaxProfileMigrationBanner />);

    expect(
      await screen.findByText(/Action Recommended: Complete Your NTA 2025 Tax Assessment/i)
    ).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', {
      name: 'Dismiss tax assessment banner',
    });
    fireEvent.click(closeBtn);

    expect(
      screen.queryByText(/Action Recommended: Complete Your NTA 2025 Tax Assessment/i)
    ).not.toBeInTheDocument();
    expect(localStorage.getItem(`tax_profile_banner_dismissed:${bizA.id}`)).toBe('1');
  });

  it('keeps dismissal scoped per business and persists across remounts', async () => {
    localStorage.setItem(`tax_profile_banner_dismissed:${bizA.id}`, '1');
    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
      data: { success: true, data: null },
    } as never);

    const { rerender } = render(<TaxProfileMigrationBanner />);
    expect(getSpy).not.toHaveBeenCalled();
    expect(
      screen.queryByText(/Action Recommended: Complete Your NTA 2025 Tax Assessment/i)
    ).not.toBeInTheDocument();

    act(() => {
      useBusinessStore.setState({ activeBusiness: bizB });
      rerender(<TaxProfileMigrationBanner />);
    });

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(`/businesses/${bizB.id}/tax-profile`);
    });
    expect(
      await screen.findByText(/Action Recommended: Complete Your NTA 2025 Tax Assessment/i)
    ).toBeInTheDocument();
  });
});
