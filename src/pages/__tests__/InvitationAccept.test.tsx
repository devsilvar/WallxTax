import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { TeamInvitation, ValidateInviteResponse } from '@/types/index.ts';

const {
  mockAuthState,
  mockBusinessState,
  mockBusinessSetState,
  mockTeamState,
} = vi.hoisted(() => ({
  mockAuthState: {
    user: null as { id: string; email: string; isOwnerAccount?: boolean } | null,
    isAuthenticated: false,
    login: vi.fn(),
    logout: vi.fn(),
    fetchMe: vi.fn(),
    setAuthSession: vi.fn(),
  },
  mockBusinessState: {
    businesses: [] as Array<{ id: string; businessName: string }>,
    fetchBusinesses: vi.fn(),
  },
  mockBusinessSetState: vi.fn(),
  mockTeamState: {
    validateInviteToken: vi.fn(),
    acceptOnboarding: vi.fn(),
    acceptInvitation: vi.fn(),
    declineInvitation: vi.fn(),
    myInvitations: [] as TeamInvitation[],
    fetchMyInvitations: vi.fn(),
    isLoading: false,
  },
}));

vi.mock('@/stores/auth.store.ts', () => ({
  useAuthStore: (selector?: (s: typeof mockAuthState) => unknown) =>
    selector ? selector(mockAuthState) : mockAuthState,
}));

vi.mock('@/stores/business.store.ts', () => {
  const fn = (selector?: (s: typeof mockBusinessState) => unknown) =>
    selector ? selector(mockBusinessState) : mockBusinessState;
  fn.setState = mockBusinessSetState;
  return { useBusinessStore: fn };
});

vi.mock('@/stores/team.store.ts', () => ({
  useTeamStore: () => mockTeamState,
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import InvitationAccept from '@/pages/InvitationAccept.tsx';

function renderInvitePage(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path='/invite' element={<InvitationAccept />} />
        <Route path='/dashboard' element={<div>Dashboard Route</div>} />
        <Route path='/login' element={<div>Login Route</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('InvitationAccept characterization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState.user = null;
    mockAuthState.isAuthenticated = false;
    mockAuthState.fetchMe.mockResolvedValue(undefined);
    mockAuthState.login.mockResolvedValue(undefined);
    mockBusinessState.businesses = [];
    mockBusinessState.fetchBusinesses.mockResolvedValue(undefined);
    mockTeamState.myInvitations = [];
    mockTeamState.isLoading = false;
    mockTeamState.fetchMyInvitations.mockResolvedValue(undefined);
    mockTeamState.declineInvitation.mockResolvedValue(undefined);
  });

  it('shows expired state for an expired invitation token', async () => {
    mockTeamState.validateInviteToken.mockResolvedValue({
      valid: false,
      reason: 'expired',
    } satisfies ValidateInviteResponse);

    renderInvitePage('/invite?token=tok-expired');

    expect(
      await screen.findByRole('heading', { name: 'Invitation Expired' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Sign In' })).toBeInTheDocument();
  });

  it('lets matching signed-in existing user accept workspace invitation', async () => {
    const user = userEvent.setup();
    mockAuthState.isAuthenticated = true;
    mockAuthState.user = {
      id: 'u-1',
      email: 'ada@example.com',
      isOwnerAccount: true,
    };
    mockTeamState.validateInviteToken.mockResolvedValue({
      valid: true,
      accountExists: true,
      email: 'ada@example.com',
      role: 'manager',
      business: {
        id: 'biz-1',
        businessName: 'Acme Stores',
        ownerName: 'Chidi',
      },
    } satisfies ValidateInviteResponse);
    mockTeamState.acceptInvitation.mockResolvedValue({
      business: { id: 'biz-1', businessName: 'Acme Stores' },
    });

    renderInvitePage('/invite?token=tok-match');

    expect(
      await screen.findByRole('heading', { name: 'Join as Manager' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Invited by Acme Stores')).toBeInTheDocument();
    expect(screen.getByText('Account Notice')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Accept & Join Workspace/i }),
    );

    await waitFor(() => {
      expect(mockTeamState.acceptInvitation).toHaveBeenCalledWith('tok-match');
    });
    expect(
      await screen.findByRole('heading', { name: 'Welcome to Acme Stores!' }),
    ).toBeInTheDocument();
  });

  it('shows Account Mismatch card when authenticated as a different email', async () => {
    mockAuthState.isAuthenticated = true;
    mockAuthState.user = { id: 'u-other', email: 'other@example.com' };
    mockTeamState.validateInviteToken.mockResolvedValue({
      valid: true,
      accountExists: true,
      email: 'ada@example.com',
      role: 'viewer',
      business: {
        id: 'biz-1',
        businessName: 'Acme Stores',
        ownerName: 'Chidi',
      },
    } satisfies ValidateInviteResponse);

    renderInvitePage('/invite?token=tok-mismatch');

    expect(
      await screen.findByRole('heading', { name: 'Account Mismatch' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Sign Out & Switch Account/i }),
    ).toBeInTheDocument();
  });

  it('shows inline sign-in card for logged-out existing account and new-user onboarding password rules', async () => {
    const user = userEvent.setup();
    mockTeamState.validateInviteToken.mockResolvedValueOnce({
      valid: true,
      accountExists: true,
      email: 'ada@example.com',
      role: 'accountant',
      business: {
        id: 'biz-1',
        businessName: 'Acme Stores',
        ownerName: 'Chidi',
      },
    } satisfies ValidateInviteResponse);

    const { unmount } = renderInvitePage('/invite?token=tok-login');
    expect(
      await screen.findByRole('heading', { name: 'Sign In to Accept' }),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue('ada@example.com')).toBeDisabled();
    unmount();

    mockTeamState.validateInviteToken.mockResolvedValueOnce({
      valid: true,
      accountExists: false,
      email: 'newbie@example.com',
      fullName: 'Newbie User',
      role: 'sales_staff',
      business: {
        id: 'biz-2',
        businessName: 'Beta Trading',
        ownerName: 'Bola',
      },
    } satisfies ValidateInviteResponse);
    mockTeamState.acceptOnboarding.mockResolvedValue({
      user: { id: 'u-new', email: 'newbie@example.com' },
      accessToken: 'acc',
      refreshToken: 'ref',
      business: { id: 'biz-2', businessName: 'Beta Trading', role: 'sales_staff' },
    });

    renderInvitePage('/invite?token=tok-onboard');

    expect(
      await screen.findByRole('heading', { name: 'Join as Sales Staff' }),
    ).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', {
      name: /Create Account & Join Team/i,
    });
    expect(submitBtn).toBeDisabled();

    await user.type(
      screen.getByPlaceholderText('Enter a secure password'),
      'StrongPass1',
    );
    expect(screen.getByText('8+ Characters')).toBeInTheDocument();
    expect(screen.getByText('Uppercase letter')).toBeInTheDocument();
    await user.type(
      screen.getByPlaceholderText('Repeat your password'),
      'StrongPass1',
    );

    expect(submitBtn).toBeEnabled();
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockTeamState.acceptOnboarding).toHaveBeenCalledWith({
        token: 'tok-onboard',
        password: 'StrongPass1',
      });
    });
    expect(
      await screen.findByRole('heading', { name: 'Welcome to Beta Trading!' }),
    ).toBeInTheDocument();
  });

  it('lists pending invitations in no-token inbox mode for authenticated users', async () => {
    mockAuthState.isAuthenticated = true;
    mockAuthState.user = { id: 'u-1', email: 'ada@example.com' };
    mockTeamState.myInvitations = [
      {
        id: 'inv-1',
        email: 'ada@example.com',
        role: 'manager',
        status: 'pending',
        expiresAt: new Date(Date.now() + 3 * 86400_000).toISOString(),
        createdAt: new Date().toISOString(),
        business: {
          id: 'biz-9',
          businessName: 'Gamma Ventures',
          ownerName: 'Tunde',
        },
      },
    ];

    renderInvitePage('/invite');

    expect(
      await screen.findByRole('heading', { name: /Review & Accept Invitations/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Gamma Ventures')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Accept & Join Workspace/i }),
    ).toBeInTheDocument();
  });
});
