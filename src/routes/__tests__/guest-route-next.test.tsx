import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import GuestRoute from '@/routes/GuestRoute';
import { useAuthStore, type User } from '@/stores/auth.store';

function makeUser(role: User['role']): User {
  return {
    id: `user-${role}`,
    email: `${role}@wallx.test`,
    fullName: `Test ${role}`,
    role,
    isActive: true,
    isVerified: true,
  } as User;
}

function LocationProbe({ label }: { label: string }) {
  const location = useLocation();
  return (
    <div data-testid="dest">
      {label}:{location.pathname}
      {location.search}
    </div>
  );
}

function renderGuestRoute(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<div data-testid="login-page">Login Form</div>} />
        </Route>
        <Route path="/dashboard" element={<LocationProbe label="dashboard" />} />
        <Route path="/become-seller" element={<LocationProbe label="become-seller" />} />
        <Route path="/marketplace/products" element={<LocationProbe label="marketplace-list" />} />
        <Route path="/marketplace/products/:slug" element={<LocationProbe label="marketplace-detail" />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('GuestRoute ?next= redirect handling', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isBootstrapping: false,
      hasCheckedAuth: true,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('keeps ?next=/marketplace/products/handmade-bags when user role is authenticated', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeUser('user'),
      isBootstrapping: false,
      hasCheckedAuth: true,
    });

    renderGuestRoute('/login?next=%2Fmarketplace%2Fproducts%2Fhandmade-bags');

    expect(screen.getByTestId('dest')).toHaveTextContent(
      'marketplace-detail:/marketplace/products/handmade-bags'
    );
  });

  it('keeps ?next=/become-seller when reviewer role is authenticated', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeUser('reviewer'),
      isBootstrapping: false,
      hasCheckedAuth: true,
    });

    renderGuestRoute('/login?next=%2Fbecome-seller');

    expect(screen.getByTestId('dest')).toHaveTextContent('become-seller:/become-seller');
  });

  it('blocks ?next=/dashboard for reviewer role and falls back to /marketplace/products', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeUser('reviewer'),
      isBootstrapping: false,
      hasCheckedAuth: true,
    });

    renderGuestRoute('/login?next=%2Fdashboard');

    expect(screen.getByTestId('dest')).toHaveTextContent(
      'marketplace-list:/marketplace/products'
    );
  });

  it('keeps Login outlet mounted while isAuthenticated=true and user=null during getMe()', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: null,
      isBootstrapping: false,
      hasCheckedAuth: true,
    });

    renderGuestRoute('/login?next=%2Fbecome-seller');

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
  });
});
