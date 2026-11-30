import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Settings from '../Settings.tsx';
import api from '@/lib/axios.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { usePinStore } from '@/stores/pin.store.ts';
import type { User, Business } from '@/types/index.ts';

vi.mock('@/components/settings/TeamSettingsTab.tsx', () => ({
  default: () => <div data-testid="team-settings-tab">TeamSettingsTab</div>,
}));
vi.mock('@/components/TaxProfileCard.tsx', () => ({
  default: ({ businessName }: { businessName?: string }) => (
    <div data-testid="tax-profile-card">TaxProfileCard:{businessName}</div>
  ),
}));
vi.mock('@/components/voucher/VoucherBonusCard.tsx', () => ({
  default: ({ businessId }: { businessId: string }) => (
    <div data-testid="voucher-bonus-card">VoucherBonusCard:{businessId}</div>
  ),
}));
vi.mock('@/components/voucher/VoucherThresholdCard.tsx', () => ({
  default: ({ businessId, isManagerOrOwner }: { businessId: string; isManagerOrOwner: boolean }) => (
    <div data-testid="voucher-threshold-card">
      VoucherThresholdCard:{businessId}:{String(isManagerOrOwner)}
    </div>
  ),
}));

const ownerUser = {
  id: 'user-owner-1',
  fullName: 'Amaka Obi',
  email: 'amaka@acme.ng',
  role: 'user',
  isActive: true,
  isVerified: true,
  isOwnerAccount: true,
  bvnLast4: '4321',
  bvnVerifiedAt: '2026-01-10T00:00:00.000Z',
  primaryBusinessId: 'biz-1',
  subscriptionTier: 'business',
} as unknown as User;

const staffUser = {
  id: 'user-staff-1',
  fullName: 'Chidi Staff',
  email: 'chidi@acme.ng',
  role: 'user',
  isActive: true,
  isVerified: true,
  isOwnerAccount: false,
  isSubscriptionInherited: true,
  subscriptionTier: 'business',
} as unknown as User;

const primaryBiz = {
  id: 'biz-1',
  userId: 'user-owner-1',
  businessName: 'Acme Trading Ltd',
  ownerName: 'Amaka Obi',
  businessType: 'llc',
  taxId: 'TIN-12345',
  address: '10 Marina Road',
  city: 'Lagos',
  state: 'Lagos',
  defaultProfitMargin: 25,
  taxReminderDay: 20,
  myRole: 'owner',
  logoUrl: null,
  virtualAccountNumber: '1234567890',
  virtualAccountBank: 'Wema Bank',
  voucherBonusPct: 5,
  voucherAdjustmentThreshold: 50000,
} as unknown as Business;

const secondBiz = {
  id: 'biz-2',
  userId: 'user-owner-1',
  businessName: 'Acme Logistics',
  ownerName: 'Amaka Obi',
  businessType: 'sole_proprietorship',
  merchantId: 'PMT-0000002',
  myRole: 'owner',
} as unknown as Business;

function setupPinStore(overrides?: Partial<ReturnType<typeof usePinStore.getState>>) {
  usePinStore.setState({
    hasPin: true,
    pinSetAt: '2026-01-15T10:00:00.000Z',
    sessions: [
      {
        id: 'sess-1',
        deviceInfo: 'Chrome on Windows',
        ipAddress: '102.89.1.1',
        lastActiveAt: '2026-02-01T12:00:00.000Z',
        createdAt: '2026-01-20T10:00:00.000Z',
        isCurrent: true,
      },
      {
        id: 'sess-2',
        deviceInfo: 'Safari on iOS',
        ipAddress: '102.89.1.2',
        lastActiveAt: '2026-01-29T08:00:00.000Z',
        createdAt: '2026-01-28T08:00:00.000Z',
        isCurrent: false,
      },
    ],
    loadingSessions: false,
    fetchStatus: vi.fn().mockResolvedValue(undefined),
    fetchSessions: vi.fn().mockResolvedValue(undefined),
    setupPin: vi.fn().mockResolvedValue(true),
    changePin: vi.fn().mockResolvedValue(true),
    revokeSession: vi.fn().mockResolvedValue(true),
    revokeOtherSessions: vi.fn().mockResolvedValue(true),
    ...overrides,
  });
}

describe('Settings page characterization smoke tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: ownerUser,
      isAuthenticated: true,
      fetchMe: vi.fn().mockResolvedValue(undefined),
    });
    useBusinessStore.setState({
      activeBusiness: primaryBiz,
      businesses: [primaryBiz, secondBiz],
      fetchBusinesses: vi.fn().mockResolvedValue(undefined),
      setActiveBusiness: vi.fn(),
    });
    setupPinStore();
  });

  it('renders header, all owner nav tabs, and Profile tab content including multi-business default card', async () => {
    const patchSpy = vi.spyOn(api, 'patch').mockResolvedValue({ data: { success: true } } as never);

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <Settings />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Profile' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: 'Business' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: 'Team & Roles' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: 'Security' }).length).toBeGreaterThanOrEqual(1);

    expect(screen.getByText('Profile details')).toBeInTheDocument();
    expect(screen.getByText('Account information')).toBeInTheDocument();
    expect(screen.getByText('Identity verification')).toBeInTheDocument();
    expect(screen.getByText('•••••4321')).toBeInTheDocument();
    expect(screen.getByText('Current workspace')).toBeInTheDocument();
    expect(screen.getByText('1234567890')).toBeInTheDocument();
    expect(screen.getByText('Default Inflow Business')).toBeInTheDocument();

    const fullNameInput = screen.getByLabelText('Full name');
    fireEvent.change(fullNameInput, { target: { value: 'Amaka Obi-Nwosu' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/auth/me', { fullName: 'Amaka Obi-Nwosu' });
    });
  });

  it('hides Team & Roles tab and owner-only BVN/PIN cards for a non-owner staff member', () => {
    useAuthStore.setState({ user: staffUser, isAuthenticated: true });
    useBusinessStore.setState({
      activeBusiness: { ...primaryBiz, myRole: 'staff' } as unknown as Business,
      businesses: [{ ...primaryBiz, myRole: 'staff' } as unknown as Business],
    });

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <Settings />
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: 'Team & Roles' })).not.toBeInTheDocument();
    expect(screen.queryByText('Identity verification')).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Security' })[0]);

    expect(screen.queryByText('4-Digit Transaction PIN')).not.toBeInTheDocument();
    expect(screen.getByText('Active Device Sessions')).toBeInTheDocument();
    expect(screen.getByText('Change Password')).toBeInTheDocument();
  });

  it('renders Business tab logo, voucher, form fields, dirty bar, and submits PUT /businesses/:id', async () => {
    const putSpy = vi.spyOn(api, 'put').mockResolvedValue({ data: { success: true } } as never);

    render(
      <MemoryRouter initialEntries={['/settings?tab=business']}>
        <Settings />
      </MemoryRouter>
    );

    expect(screen.getByTestId('tax-profile-card')).toHaveTextContent('TaxProfileCard:Acme Trading Ltd');
    expect(screen.getByTestId('voucher-bonus-card')).toHaveTextContent('VoucherBonusCard:biz-1');
    expect(screen.getByTestId('voucher-threshold-card')).toHaveTextContent('VoucherThresholdCard:biz-1:true');
    expect(screen.getByText('Company logo')).toBeInTheDocument();
    expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();
    expect(screen.getByText('Basic information')).toBeInTheDocument();
    expect(screen.getByText('Changes saved')).toBeInTheDocument();

    const bizNameInput = screen.getByLabelText('Business name');
    fireEvent.change(bizNameInput, { target: { value: 'Acme Trading PLC' } });
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith(
        '/businesses/biz-1',
        expect.objectContaining({ businessName: 'Acme Trading PLC' })
      );
    });
  });

  it('renders empty state when activeBusiness is null on Business tab', () => {
    useBusinessStore.setState({ activeBusiness: null, businesses: [] });

    render(
      <MemoryRouter initialEntries={['/settings?tab=business']}>
        <Settings />
      </MemoryRouter>
    );

    expect(screen.getByText('No business selected')).toBeInTheDocument();
  });

  it('renders Security tab PIN, sessions, Change Password checklist, and submits /auth/change-password', async () => {
    const putSpy = vi.spyOn(api, 'put').mockResolvedValue({ data: { success: true } } as never);

    render(
      <MemoryRouter initialEntries={['/settings?tab=security']}>
        <Settings />
      </MemoryRouter>
    );

    expect(screen.getByText('4-Digit Transaction PIN')).toBeInTheDocument();
    expect(screen.getByText('Transaction PIN Active')).toBeInTheDocument();
    expect(screen.getByText('Active Device Sessions')).toBeInTheDocument();
    expect(screen.getByText('Chrome on Windows')).toBeInTheDocument();
    expect(screen.getByText('Safari on iOS')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Log Out All Other Devices/i })).toBeInTheDocument();
    expect(screen.getByText('Change Password')).toBeInTheDocument();
    expect(screen.getByText('Account Overview')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Enter your current password'), {
      target: { value: 'OldPass123' },
    });
    fireEvent.change(screen.getByPlaceholderText('At least 8 characters'), {
      target: { value: 'NewPass123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Re-enter the new password'), {
      target: { value: 'NewPass123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Update password/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith('/auth/change-password', {
        currentPassword: 'OldPass123',
        newPassword: 'NewPass123',
      });
    });
  });
});
