import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Button from '@/components/ui/Button.tsx';
import { useAuthStore } from '@/stores/auth.store.ts';

describe('Button subscription gating vs subscriptionExempt', () => {
  const initialState = useAuthStore.getState();

  afterEach(() => {
    useAuthStore.setState(initialState);
    vi.restoreAllMocks();
  });

  function seedExpiredUser() {
    const fetchMeSpy = vi.fn().mockResolvedValue(undefined);
    useAuthStore.setState({
      isAuthenticated: true,
      hasCheckedAuth: true,
      user: {
        id: 'u_btn_exp',
        email: 'expired-btn@test.com',
        role: 'user',
        isVerified: true,
        isActive: true,
        createdAt: '2024-01-01T00:00:00.000Z',
        subscriptionTier: 'starter',
        subscriptionExpiresAt: '2020-01-01T00:00:00.000Z',
        trialEndsAt: '2020-01-01T00:00:00.000Z',
      },
      fetchMe: fetchMeSpy,
    });
    return fetchMeSpy;
  }

  it('blocks non-exempt primary button on expired subscription', async () => {
    const fetchMeSpy = seedExpiredUser();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Save Invoice</Button>);

    const btn = screen.getByRole('button', { name: 'Save Invoice' });
    await waitFor(() => {
      expect(fetchMeSpy).toHaveBeenCalledTimes(1);
    });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps subscriptionExempt marketplace button enabled without calling fetchMe', () => {
    const fetchMeSpy = seedExpiredUser();
    const onClick = vi.fn();

    render(
      <Button subscriptionExempt onClick={onClick}>
        Save as Draft
      </Button>,
    );

    const btn = screen.getByRole('button', { name: 'Save as Draft' });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(fetchMeSpy).not.toHaveBeenCalled();
  });
});
