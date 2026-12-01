import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {
  BusinessMember,
  TeamCap,
  TeamInvitation,
} from '@/types/index.ts';

const {
  mockAuthState,
  mockBusinessState,
  mockTeamState,
} = vi.hoisted(() => ({
  mockAuthState: {
    user: { id: 'u-owner', email: 'owner@acme.ng' },
  },
  mockBusinessState: {
    activeBusiness: {
      id: 'biz-1',
      userId: 'u-owner',
      businessName: 'Acme Stores',
      ownerName: 'Chidi Owner',
      myRole: 'owner',
    } as {
      id: string;
      userId: string;
      businessName: string;
      ownerName?: string;
      myRole?: string;
    },
    fetchBusinesses: vi.fn(),
  },
  mockTeamState: {
    members: [] as BusinessMember[],
    pendingInvitations: [] as TeamInvitation[],
    cap: null as TeamCap | null,
    roleDefaults: {
      sales_staff: { 'sales.read': true, 'sales.create': true },
      accountant: { 'expenses.read': true, 'expenses.create': true },
      manager: { 'sales.read': true, 'team.manage': true },
      viewer: { 'dashboard.read': true },
    } as Record<string, Record<string, boolean>>,
    fetchTeam: vi.fn(),
    fetchRoleDefaults: vi.fn(),
    inviteMember: vi.fn(),
    updateMember: vi.fn(),
    removeMember: vi.fn(),
    revokeInvitation: vi.fn(),
    resendInvitation: vi.fn(),
  },
}));

vi.mock('@/stores/auth.store.ts', () => ({
  useAuthStore: (selector: (s: typeof mockAuthState) => unknown) =>
    selector(mockAuthState),
}));

vi.mock('@/stores/business.store.ts', () => ({
  useBusinessStore: (selector: (s: typeof mockBusinessState) => unknown) =>
    selector(mockBusinessState),
}));

vi.mock('@/stores/team.store.ts', () => ({
  useTeamStore: () => mockTeamState,
}));

vi.mock('@/hooks/useSubscriptionWriteGate', () => ({
  useSubscriptionWriteGate: () => ({
    writesBlocked: false,
    blockIfNeeded: () => false,
  }),
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import TeamSettingsTab from '@/components/settings/TeamSettingsTab.tsx';

describe('TeamSettingsTab characterization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState.user = { id: 'u-owner', email: 'owner@acme.ng' };
    mockBusinessState.activeBusiness = {
      id: 'biz-1',
      userId: 'u-owner',
      businessName: 'Acme Stores',
      ownerName: 'Chidi Owner',
      myRole: 'owner',
    };
    mockTeamState.members = [
      {
        id: 'mem-1',
        businessId: 'biz-1',
        userId: 'u-owner',
        role: 'owner',
        joinedAt: '2026-01-01T00:00:00.000Z',
        user: { id: 'u-owner', email: 'owner@acme.ng', fullName: 'Chidi Owner' },
      },
      {
        id: 'mem-2',
        businessId: 'biz-1',
        userId: 'u-staff',
        role: 'sales_staff',
        joinedAt: '2026-02-01T00:00:00.000Z',
        user: { id: 'u-staff', email: 'ada@acme.ng', fullName: 'Ada Cashier' },
      },
    ];
    mockTeamState.pendingInvitations = [
      {
        id: 'inv-1',
        email: 'tunde@acme.ng',
        fullName: 'Tunde Pending',
        role: 'accountant',
        status: 'pending',
        expiresAt: new Date(Date.now() + 5 * 86400_000).toISOString(),
        createdAt: new Date().toISOString(),
      },
    ];
    mockTeamState.cap = {
      maxInvitedMembers: 3,
      activeInvitedCount: 1,
      pendingCount: 1,
      remainingSlots: 1,
    };
    mockTeamState.fetchTeam.mockResolvedValue(undefined);
    mockTeamState.fetchRoleDefaults.mockResolvedValue(mockTeamState.roleDefaults);
    mockTeamState.inviteMember.mockResolvedValue(undefined);
    mockTeamState.updateMember.mockResolvedValue(undefined);
    mockTeamState.removeMember.mockResolvedValue(undefined);
    mockTeamState.resendInvitation.mockResolvedValue(undefined);
    mockTeamState.revokeInvitation.mockResolvedValue(undefined);
  });

  it('renders seat summary, active roster, and pending invitations and supports inviting a member', async () => {
    const user = userEvent.setup();
    render(<TeamSettingsTab />);

    expect(screen.getByText('Team & Roles')).toBeInTheDocument();
    expect(screen.getByText('1 of 3 Seats Used')).toBeInTheDocument();
    expect(screen.getByText('Chidi Owner')).toBeInTheDocument();
    expect(screen.getByText('Ada Cashier')).toBeInTheDocument();
    expect(screen.getByText('Tunde Pending')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Invite Member/i }));
    expect(
      screen.getByRole('heading', { name: 'Invite Team Member' }),
    ).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('e.g. Adeola Johnson'), 'Bola Tax');
    await user.type(
      screen.getByPlaceholderText('colleague@example.com'),
      'Bola@Acme.NG',
    );
    await user.click(
      screen.getByRole('button', { name: /Customize Additional Permissions/i }),
    );
    await user.click(screen.getByLabelText(/Log expenses/i));
    await user.click(screen.getByRole('button', { name: 'Send Invitation' }));

    await waitFor(() => {
      expect(mockTeamState.inviteMember).toHaveBeenCalledWith(
        'biz-1',
        expect.objectContaining({
          email: 'bola@acme.ng',
          fullName: 'Bola Tax',
          role: 'sales_staff',
        }),
      );
    });
  });

  it('edits an existing member name and role and supports Leave Business flow for non-owners', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<TeamSettingsTab />);

    await user.click(screen.getByTitle('Edit Member Name, Role & Permissions'));
    expect(
      screen.getByRole('heading', { name: 'Edit Team Member' }),
    ).toBeInTheDocument();

    const nameInput = screen.getByPlaceholderText('e.g. Adebayo Ogunlesi');
    await user.clear(nameInput);
    await user.type(nameInput, 'Ada Lead');
    await user.selectOptions(screen.getByRole('combobox'), 'accountant');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(mockTeamState.updateMember).toHaveBeenCalledWith(
        'biz-1',
        'mem-2',
        expect.objectContaining({
          fullName: 'Ada Lead',
          role: 'accountant',
        }),
      );
    });

    mockAuthState.user = { id: 'u-staff', email: 'ada@acme.ng' };
    mockBusinessState.activeBusiness = {
      id: 'biz-1',
      userId: 'u-owner',
      businessName: 'Acme Stores',
      myRole: 'sales_staff',
    };
    rerender(<TeamSettingsTab />);

    await user.click(screen.getByRole('button', { name: /Leave Business/i }));
    expect(
      screen.getByRole('heading', { name: 'Leave Business Team' }),
    ).toBeInTheDocument();
  });
});
