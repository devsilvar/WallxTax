import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PayoutWithdrawalModal from '../PayoutWithdrawalModal.tsx';
import { useSettlementStore } from '@/stores/settlement.store';
import { usePinStore } from '@/stores/pin.store';

describe('PayoutWithdrawalModal 3-stage withdrawal flow', () => {
  const verifyPinMock = vi.fn();
  const withdrawBalanceMock = vi.fn();
  const fetchStatusMock = vi.fn();
  const onCloseMock = vi.fn();
  const onSuccessMock = vi.fn();

  const mockPreview = {
    availableForWithdrawal: 50000,
    totalInflows: 80000,
    pendingSettlement: 5000,
    totalWithdrawn: 25000,
    pendingWithdrawn: 0,
    dailyPayoutLimit: 200000,
    dailyRemaining: 175000,
    settlementAccount: {
      bankName: 'GTBank',
      accountNumber: '0123456789',
      accountName: 'ACME TRADING LTD',
    },
    security: {
      hasPin: true,
      isPinLocked: false,
    },
    fees: {
      currency: 'NGN',
      minWithdrawal: 1000,
      dvaInflow: { pct: 1, cap: 500, borneBy: 'merchant' as const, note: '' },
      withdrawal: {
        bearer: 'merchant' as const,
        ratePct: 1,
        ratePercent: 1,
        cap: 300,
        capAmount: 300,
        minAmount: 1000,
        bands: [{ upTo: null, fee: 50 }],
        stampDuty: { amount: 0, from: 10000 },
        note: '',
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    verifyPinMock.mockResolvedValue({ valid: true, stepUpToken: 'step-up-tok-1' });
    withdrawBalanceMock.mockResolvedValue({
      id: 'payout-1',
      amount: 10000,
      fee: 100,
      netAmount: 9900,
      status: 'processing',
      destinationBankName: 'GTBank',
      destinationAccountNum: '0123456789',
      transferReference: 'TRF-100001',
    });

    useSettlementStore.setState({
      preview: mockPreview as never,
      withdrawing: false,
      withdrawBalance: withdrawBalanceMock as never,
    });

    usePinStore.setState({
      isLocked: false,
      remainingAttempts: 5,
      verifyPin: verifyPinMock as never,
      fetchStatus: fetchStatusMock as never,
    });
  });

  it('walks input stage through PIN confirmation to transfer success summary', async () => {
    render(
      <PayoutWithdrawalModal
        businessId="biz-set-1"
        isOpen={true}
        onClose={onCloseMock}
        onSuccess={onSuccessMock}
      />
    );

    expect(screen.getByText('Withdraw Funds')).toBeInTheDocument();
    expect(screen.getByText('Wallet Balance')).toBeInTheDocument();

    // Expand balance breakdown
    fireEvent.click(screen.getByRole('button', { name: /View balance breakdown/i }));
    expect(screen.getByText('Total Inflows:')).toBeInTheDocument();

    // Enter amount & narration
    const amountInput = screen.getByLabelText(/Withdrawal Amount/i);
    fireEvent.change(amountInput, { target: { value: '10000' } });
    fireEvent.change(screen.getByLabelText(/Narration \/ Note/i), {
      target: { value: 'Supplier settlement' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Continue to Review/i }));

    // Stage 2: Review & 4-Digit PIN
    expect(await screen.findByText('Authorize Withdrawal')).toBeInTheDocument();
    expect(screen.getByText('Enter 4-Digit Transaction PIN')).toBeInTheDocument();
    expect(screen.getByText('Supplier settlement')).toBeInTheDocument();

    // Enter 4 digits (auto-submits on 4th digit)
    for (let i = 0; i < 4; i += 1) {
      const box = document.getElementById(`payout-pin-digit-${i}`) as HTMLInputElement;
      fireEvent.change(box, { target: { value: String(i + 1) } });
    }

    await waitFor(() => {
      expect(verifyPinMock).toHaveBeenCalledWith('1234');
      expect(withdrawBalanceMock).toHaveBeenCalledWith('biz-set-1', {
        amount: 10000,
        stepUpToken: 'step-up-tok-1',
        narration: 'Supplier settlement',
      });
    });

    // Stage 3: Success state
    expect(await screen.findByText('Transfer Started!')).toBeInTheDocument();
    expect(screen.getByText('TRF-100001')).toBeInTheDocument();
    expect(onSuccessMock).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onCloseMock).toHaveBeenCalled();
  });

  it('shows warning alert and disables Continue when user has no Transaction PIN', () => {
    useSettlementStore.setState({
      preview: {
        ...mockPreview,
        security: { hasPin: false, isPinLocked: false },
      } as never,
    });

    render(
      <PayoutWithdrawalModal
        businessId="biz-set-1"
        isOpen={true}
        onClose={onCloseMock}
      />
    );

    expect(screen.getByText('Transaction PIN Required')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue to Review/i })).toBeDisabled();
  });

  it('shows live red warning when amount plus fee exceeds available balance', () => {
    render(
      <PayoutWithdrawalModal
        businessId="biz-set-1"
        isOpen={true}
        onClose={onCloseMock}
      />
    );

    const amountInput = screen.getByLabelText(/Withdrawal Amount/i);
    fireEvent.change(amountInput, { target: { value: '60000' } });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Amount exceeds your available balance/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue to Review/i })).toBeDisabled();

    // Max shortcut clears the warning
    fireEvent.click(screen.getByRole('button', { name: /^Use maximum/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
