import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GuestRoute from '@/routes/GuestRoute.tsx';
import ProtectedRoute from '@/routes/ProtectedRoute.tsx';
import { getSafeNextPath } from '@/pages/Login.tsx';
import Register from '@/pages/Register.tsx';
import BecomeSeller from '@/pages/BecomeSeller.tsx';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import api from '@/lib/axios.ts';
import type { User } from '@/types/index.ts';

vi.mock('@/lib/axios.ts', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    defaults: { headers: { common: {} } },
  },
}));

const baseUser: User = {
  id: 'u-1',
  email: 'shopper@e2e.com',
  fullName: 'Test Shopper',
  role: 'reviewer',
  isVerified: true,
  isActive: true,
  createdAt: new Date().toISOString(),
};

describe('Phase 4 QA Hunter: Reviewer Route Guards, Login Redirects & Registration', () => {
  const initialAuth = useAuthStore.getState();
  const initialBiz = useBusinessStore.getState();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isBootstrapping: false,
      hasCheckedAuth: true,
    });
    useBusinessStore.setState({
      businesses: [],
      activeBusiness: null,
      isLoading: false,
      lastFetchedAt: null,
    });
  });

  afterEach(() => {
    useAuthStore.setState(initialAuth);
    useBusinessStore.setState(initialBiz);
  });

  describe('1. GuestRoute & ProtectedRoute isolation for reviewers', () => {
    it('GuestRoute sends authenticated reviewer to /marketplace/products and regular user to /dashboard', () => {
      useAuthStore.setState({
        user: { ...baseUser, role: 'reviewer' },
        isAuthenticated: true,
        hasCheckedAuth: true,
        isBootstrapping: false,
      });

      const { unmount } = render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<div>Login View</div>} />
            </Route>
            <Route path="/marketplace/products" element={<div>Marketplace Feed</div>} />
            <Route path="/dashboard" element={<div>SME Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      );
      expect(screen.getByText('Marketplace Feed')).toBeInTheDocument();
      unmount();

      useAuthStore.setState({
        user: { ...baseUser, role: 'user' },
        isAuthenticated: true,
      });

      render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<div>Login View</div>} />
            </Route>
            <Route path="/marketplace/products" element={<div>Marketplace Feed</div>} />
            <Route path="/dashboard" element={<div>SME Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      );
      expect(screen.getByText('SME Dashboard')).toBeInTheDocument();
    });

    it('ProtectedRoute blocks reviewer from /dashboard even while businessStore.isLoading is true', () => {
      useAuthStore.setState({
        user: { ...baseUser, role: 'reviewer' },
        isAuthenticated: true,
        hasCheckedAuth: true,
        isBootstrapping: false,
      });
      useBusinessStore.setState({ isLoading: true });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>SME Dashboard Secret</div>} />
            </Route>
            <Route path="/marketplace/products" element={<div>Marketplace Safe</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.queryByText('SME Dashboard Secret')).not.toBeInTheDocument();
      expect(screen.getByText('Marketplace Safe')).toBeInTheDocument();
    });

    it('ProtectedRoute allows upgraded user into /dashboard and bounces guest to /login', () => {
      useAuthStore.setState({
        user: { ...baseUser, role: 'user' },
        isAuthenticated: true,
        hasCheckedAuth: true,
        isBootstrapping: false,
      });
      useBusinessStore.setState({ isLoading: false });

      const { unmount } = render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>SME Dashboard Allowed</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );
      expect(screen.getByText('SME Dashboard Allowed')).toBeInTheDocument();
      unmount();

      useAuthStore.setState({ user: null, isAuthenticated: false });
      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>SME Dashboard Allowed</div>} />
            </Route>
            <Route path="/login" element={<div>Login Screen</div>} />
          </Routes>
        </MemoryRouter>
      );
      expect(screen.getByText('Login Screen')).toBeInTheDocument();
    });
  });

  describe('2. Open-redirect defense & role-aware Login redirects', () => {
    it('allows internal marketplace paths, blocks external/protocol-relative URLs, and blocks reviewer -> /dashboard', () => {
      expect(getSafeNextPath('/marketplace/products/leather-bag', 'reviewer')).toBe(
        '/marketplace/products/leather-bag'
      );
      expect(getSafeNextPath('/marketplace/products/leather-bag', 'user')).toBe(
        '/marketplace/products/leather-bag'
      );
      expect(getSafeNextPath(null, 'reviewer')).toBe('/marketplace/products');
      expect(getSafeNextPath(null, 'user')).toBe('/dashboard');

      // Security: open redirect payloads must fall back cleanly
      expect(getSafeNextPath('https://evil.com/phish', 'reviewer')).toBe('/marketplace/products');
      expect(getSafeNextPath('//evil.com/phish', 'user')).toBe('/dashboard');
      expect(getSafeNextPath('/\\evil.com', 'user')).toBe('/dashboard');

      // Privilege boundary: reviewer cannot bounce to /dashboard via ?next=
      expect(getSafeNextPath('/dashboard', 'reviewer')).toBe('/marketplace/products');
      expect(getSafeNextPath('/invoices', 'reviewer')).toBe('/marketplace/products');
    });
  });

  describe('3. Auth & Business store contracts', () => {
    it('auth.store.register sends role="reviewer" only when specified as 9th positional param', async () => {
      vi.mocked(api.post).mockResolvedValue({
        data: { data: { user: { email: 'r@e2e.com' }, verificationLink: 'http://link' } },
      });

      await useAuthStore
        .getState()
        .register('r@e2e.com', '+2348031234567', 'Pass123!', 'free', 'marketplace', true, 'Jane Doe', 'NG', 'reviewer');

      expect(api.post).toHaveBeenCalledWith(
        '/auth/register',
        expect.objectContaining({
          email: 'r@e2e.com',
          acquisitionSource: 'marketplace',
          role: 'reviewer',
        })
      );

      vi.clearAllMocks();
      await useAuthStore
        .getState()
        .register('u@e2e.com', '+2348031234568', 'Pass123!', 'free', undefined, true, 'John Doe', 'NG');

      const secondPayload = vi.mocked(api.post).mock.calls[0][1] as Record<string, unknown>;
      expect(secondPayload.role).toBeUndefined();
    });

    it('business.store.createBusiness refreshes auth user via fetchMe when user was reviewer', async () => {
      localStorage.setItem('accessToken', 'tok-123');
      useAuthStore.setState({ user: { ...baseUser, role: 'reviewer' }, isAuthenticated: true });
      vi.mocked(api.post).mockResolvedValue({
        data: { data: { id: 'biz-1', businessName: 'New Store', baseCurrency: 'NGN' } },
      });
      vi.mocked(api.get).mockResolvedValue({
        data: { data: { ...baseUser, role: 'user', primaryBusinessId: 'biz-1' } },
      });

      await useBusinessStore.getState().createBusiness({ businessName: 'New Store' });

      expect(api.get).toHaveBeenCalledWith('/auth/me', expect.any(Object));
      expect(useAuthStore.getState().user?.role).toBe('user');
    });

    it('Register page keeps ?src=marketplace for merchant signups unless ?role=reviewer is explicit', async () => {
      const registerSpy = vi.fn(async () => ({ email: 'merchant@e2e.com' }));
      useAuthStore.setState({ register: registerSpy });

      const user = userEvent.setup();
      const { unmount } = render(
        <MemoryRouter initialEntries={['/register?src=marketplace']}>
          <Routes>
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email-pending" element={<div>Pending Verify</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.queryByText(/Marketplace Reviewer Account/i)).not.toBeInTheDocument();

      await user.type(screen.getByPlaceholderText('e.g. Amaka Obi'), 'Amaka Store');
      await user.type(screen.getByPlaceholderText('you@example.com'), 'merchant@e2e.com');
      await user.type(screen.getByPlaceholderText('Create a strong password'), 'Password123!');
      await user.type(screen.getByPlaceholderText('Repeat your password'), 'Password123!');
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: /Create account/i }));

      await waitFor(() => {
        expect(registerSpy).toHaveBeenCalledTimes(1);
      });
      const merchantArgs = (registerSpy.mock.calls as any[])[0];
      expect(merchantArgs[4]).toBe('marketplace');
      expect(merchantArgs[8]).toBeUndefined();
      unmount();

      vi.clearAllMocks();
      render(
        <MemoryRouter initialEntries={['/register?src=marketplace&role=reviewer']}>
          <Routes>
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email-pending" element={<div>Pending Verify</div>} />
          </Routes>
        </MemoryRouter>
      );
      expect(screen.getByText(/Marketplace Reviewer Account/i)).toBeInTheDocument();
      await user.type(screen.getByPlaceholderText('e.g. Amaka Obi'), 'Ada Reviewer');
      await user.type(screen.getByPlaceholderText('you@example.com'), 'rev@e2e.com');
      await user.type(screen.getByPlaceholderText('Create a strong password'), 'Password123!');
      await user.type(screen.getByPlaceholderText('Repeat your password'), 'Password123!');
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: /Create account/i }));

      await waitFor(() => {
        expect(registerSpy).toHaveBeenCalledTimes(1);
      });
      const revArgs = (registerSpy.mock.calls as any[])[0];
      expect(revArgs[4]).toBe('marketplace');
      expect(revArgs[8]).toBe('reviewer');
    });

    it('Step G: getSafeNextPath allows /become-seller for reviewers while blocking /dashboard & /inventory', () => {
      expect(getSafeNextPath('/become-seller', 'reviewer')).toBe('/become-seller');
      expect(getSafeNextPath('/become-seller?src=marketplace', 'reviewer')).toBe(
        '/become-seller?src=marketplace'
      );
      expect(getSafeNextPath('/dashboard', 'reviewer')).toBe('/marketplace/products');
      expect(getSafeNextPath('/inventory', 'reviewer')).toBe('/marketplace/products');
      expect(getSafeNextPath('//evil.example.com', 'reviewer')).toBe('/marketplace/products');
    });

    it('Step G: BecomeSeller renders onboarding CTA for reviewer and redirects to /dashboard once role upgrades to user', async () => {
      useAuthStore.setState({
        user: { ...baseUser, role: 'reviewer' },
        isAuthenticated: true,
        hasCheckedAuth: true,
        isBootstrapping: false,
      });

      const { rerender } = render(
        <MemoryRouter initialEntries={['/become-seller']}>
          <Routes>
            <Route path="/become-seller" element={<BecomeSeller />} />
            <Route path="/dashboard" element={<div>Upgraded SME Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText(/Sell on WallX Marketplace/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Create Seller Business/i })).toBeInTheDocument();

      useAuthStore.setState({
        user: { ...baseUser, role: 'user', primaryBusinessId: 'biz-99' },
      });

      rerender(
        <MemoryRouter initialEntries={['/become-seller']}>
          <Routes>
            <Route path="/become-seller" element={<BecomeSeller />} />
            <Route path="/dashboard" element={<div>Upgraded SME Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Upgraded SME Dashboard')).toBeInTheDocument();
      });
    });
  });
});
