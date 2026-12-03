import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MobileTabBar } from '../MobileTabBar.tsx';
import { QuickActionSheet } from '../QuickActionSheet.tsx';
import { MoreNavSheet } from '../MoreNavSheet.tsx';
import { MobileFilterChips } from '../MobileFilterChips.tsx';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import type { Business, User } from '@/types/index.ts';

vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>();
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string, opts?: { defaultValue?: string }) =>
        opts?.defaultValue || key,
      i18n: { changeLanguage: () => Promise.resolve() },
    }),
  };
});

describe('Mobile Navigation & Action Sheets', () => {
  const ownerBiz = {
    id: 'biz-mob-1',
    businessName: 'Zobo Mart',
    currency: 'NGN',
    myRole: 'owner',
    userId: 'user-mob-1',
  } as unknown as Business;

  const secondBiz = {
    id: 'biz-mob-2',
    businessName: 'Zobo Wholesale',
    currency: 'NGN',
    myRole: 'manager',
    userId: 'user-mob-other',
  } as unknown as Business;

  const ownerUser = {
    id: 'user-mob-1',
    email: 'owner@zobo.ng',
    role: 'user',
    isOwnerAccount: true,
    subscriptionTier: 'growth',
  } as unknown as User;

  beforeEach(() => {
    useBusinessStore.setState({
      activeBusiness: ownerBiz,
      businesses: [ownerBiz, secondBiz],
    });
    useAuthStore.setState({
      user: ownerUser,
      isAuthenticated: true,
    });
  });

  it('renders mobile bottom navigation slots and triggers sheet callbacks', () => {
    const onOpenQuickActions = vi.fn();
    const onOpenMore = vi.fn();

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileTabBar
          moreOpen={false}
          onOpenMore={onOpenMore}
          onOpenQuickActions={onOpenQuickActions}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('navigation', { name: 'Mobile navigation' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sales' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ask AI' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Quick actions' }));
    expect(onOpenQuickActions).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'More navigation' }));
    expect(onOpenMore).toHaveBeenCalledTimes(1);
  });

  it('navigates cleanly from QuickActionSheet and blocks writes when trial expired', () => {
    const onClose = vi.fn();
    useAuthStore.setState({
      user: {
        ...ownerUser,
        subscriptionTier: 'free',
        createdAt: '2019-01-01T00:00:00.000Z',
        trialEndsAt: '2020-01-01T00:00:00.000Z',
      } as unknown as User,
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route
            path='/dashboard'
            element={<QuickActionSheet isOpen={true} onClose={onClose} />}
          />
          <Route path='/sales' element={<div data-testid='sales-route'>Sales</div>} />
          <Route path='/ai' element={<div data-testid='ai-route'>AI</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Subscription plan expired')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Record Sale/i }));
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByTestId('sales-route')).not.toBeInTheDocument();
  });

  it('switches active business inside MoreNavSheet', () => {
    const onClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MoreNavSheet
          isOpen={true}
          onClose={onClose}
          onOpenPalette={vi.fn()}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Zobo Mart/i }));
    fireEvent.click(screen.getByRole('button', { name: /Zobo Wholesale/i }));

    expect(useBusinessStore.getState().activeBusiness?.id).toBe('biz-mob-2');
  });

  it('renders MobileFilterChips active badges, removal button, and clear-all handler', () => {
    const onOpenFilters = vi.fn();
    const onRemoveSource = vi.fn();
    const onClearAll = vi.fn();

    render(
      <MobileFilterChips
        activeCount={1}
        chips={[
          { id: 'source', label: 'Bank Transfer', onRemove: onRemoveSource },
        ]}
        onOpenFilters={onOpenFilters}
        onClearAll={onClearAll}
        resultLabel='14 total'
      />,
    );

    expect(screen.getByText('14 total')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Filters/i }));
    expect(onOpenFilters).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove filter Bank Transfer' }),
    );
    expect(onRemoveSource).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onClearAll).toHaveBeenCalledTimes(1);
  });
});
