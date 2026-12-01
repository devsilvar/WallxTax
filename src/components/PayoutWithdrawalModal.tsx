import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Building2,
  ArrowLeft,
} from 'lucide-react';
import PayoutWithdrawalInputStep from '@/components/settlement/PayoutWithdrawalInputStep.tsx';
import PayoutWithdrawalConfirmStep from '@/components/settlement/PayoutWithdrawalConfirmStep.tsx';
import PayoutWithdrawalSuccessStep from '@/components/settlement/PayoutWithdrawalSuccessStep.tsx';
import { formatNgn } from '@/lib/format';
import { estimateWithdrawal, calculateMaxWithdrawable } from '@/lib/fees';
import { useSettlementStore, type SettlementPayoutItem } from '@/stores/settlement.store';
import { usePinStore } from '@/stores/pin.store';
import toast from 'react-hot-toast';

interface PayoutWithdrawalModalProps {
  businessId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type ModalStage = 'input' | 'confirm' | 'success';

export default function PayoutWithdrawalModal({
  businessId,
  isOpen,
  onClose,
  onSuccess,
}: PayoutWithdrawalModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const { preview, withdrawBalance, withdrawing } = useSettlementStore();
  const { verifyPin, isLocked, remainingAttempts, fetchStatus } = usePinStore();

  const [stage, setStage] = useState<ModalStage>('input');
  const [amountStr, setAmountStr] = useState('');
  const [narration, setNarration] = useState('');
  const [showBreakdown, setShowBreakdown] = useState(false);

  // In-modal PIN authorization state
  const [digits, setDigits] = useState(['', '', '', '']);
  const [showPin, setShowPin] = useState(false);
  const [verifyingPin, setVerifyingPin] = useState(false);
  const pinInputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  const [completedPayout, setCompletedPayout] = useState<SettlementPayoutItem | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStage('input');
      setAmountStr('');
      setNarration('');
      setShowBreakdown(false);
      setDigits(['', '', '', '']);
      setShowPin(false);
      setCompletedPayout(null);
      fetchStatus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (stage === 'confirm') {
      setDigits(['', '', '', '']);
      setTimeout(() => {
        pinInputRefs[0].current?.focus();
      }, 100);
    }
  }, [stage]);

  if (!isOpen || !preview) return null;

  const available = preview.availableForWithdrawal || 0;
  const numAmount = parseFloat(amountStr) || 0;
  const minWithdrawal = preview.fees?.withdrawal?.minAmount ?? preview.fees?.minWithdrawal ?? 1000;
  const feeEstimate = preview.fees ? estimateWithdrawal(preview.fees, numAmount) : null;
  const isAmountValid =
    numAmount >= minWithdrawal &&
    numAmount <= available &&
    (!feeEstimate || feeEstimate.debitAmount <= available);

  const handleMaxClick = () => {
    if (available < minWithdrawal) return;
    let maxBudget = available;
    if (preview?.dailyPayoutLimit && preview.dailyPayoutLimit > 0 && typeof preview.dailyRemaining === 'number') {
      maxBudget = Math.min(available, preview.dailyRemaining);
    }
    const maxRequested = calculateMaxWithdrawable(maxBudget, preview.fees);
    setAmountStr(String(maxRequested));
  };

  const handleProceedToConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAmountValid) {
      if (numAmount < minWithdrawal) {
        toast.error(`Minimum withdrawal amount is ${formatNgn(minWithdrawal)}`);
      } else if (numAmount > available) {
        if ((preview.pendingWithdrawn ?? 0) > 0) {
          toast.error(
            `${formatNgn(preview.pendingWithdrawn)} is currently reserved by a withdrawal that's in flight. Check the Withdrawals tab.`,
            { duration: 6000 }
          );
        } else {
          toast.error('Amount exceeds available withdrawable balance');
        }
      } else {
        toast.error('Amount plus fee exceeds your available balance');
      }
      return;
    }

    if (preview?.dailyPayoutLimit && preview.dailyPayoutLimit > 0 && typeof preview.dailyRemaining === 'number') {
      const requiredDebit = feeEstimate ? feeEstimate.debitAmount : numAmount;
      if (requiredDebit > preview.dailyRemaining) {
        toast.error(`Amount exceeds your remaining daily payout allowance of ${formatNgn(preview.dailyRemaining)}`);
        return;
      }
    }

    if (!preview.security.hasPin) {
      toast.error('Please configure your 4-digit Transaction PIN in Settings first');
      return;
    }

    if (preview.security.isPinLocked || isLocked) {
      toast.error('Transaction PIN is currently locked due to previous failed attempts');
      return;
    }

    setStage('confirm');
  };

  const handleDigitChange = (index: number, val: string) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);

    if (digit && index < 3) {
      pinInputRefs[index + 1].current?.focus();
    }

    // Auto submit on 4th digit
    if (digit && index === 3) {
      const fullPin = newDigits.join('');
      if (fullPin.length === 4) {
        executeWithdrawalWithPin(fullPin);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      pinInputRefs[index - 1].current?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (pasted.length === 4) {
      const newDigits = pasted.split('');
      setDigits(newDigits);
      pinInputRefs[3].current?.focus();
      executeWithdrawalWithPin(pasted);
    }
  };

  const executeWithdrawalWithPin = async (pinValue?: string) => {
    const pin = pinValue || digits.join('');
    if (pin.length !== 4) {
      toast.error('Please enter your complete 4-digit PIN');
      return;
    }

    setVerifyingPin(true);
    try {
      const verifyRes = await verifyPin(pin);
      if (!verifyRes.valid || !verifyRes.stepUpToken) {
        setDigits(['', '', '', '']);
        pinInputRefs[0].current?.focus();
        return;
      }

      const result = await withdrawBalance(businessId, {
        amount: numAmount,
        stepUpToken: verifyRes.stepUpToken,
        narration: narration.trim() || undefined,
      });

      if (result) {
        setCompletedPayout(result);
        setStage('success');
        if (onSuccess) onSuccess();
      }
    } catch {
      setDigits(['', '', '', '']);
      pinInputRefs[0].current?.focus();
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleCloseAll = () => {
    setCompletedPayout(null);
    setAmountStr('');
    setNarration('');
    setStage('input');
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] w-screen h-screen min-h-screen flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-hidden">
      {/* Backdrop */}
      <div className="absolute inset-0 cursor-default" onClick={handleCloseAll} />

      {/* Modal Dialog */}
      <div className="relative z-10 w-full max-w-md max-h-[88vh] flex flex-col rounded-none bg-white shadow-2xl border border-gray-300 animate-in fade-in zoom-in-95 duration-150">
        {/* Pinned Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5 bg-gray-50/50 shrink-0">
          <div className="flex items-center gap-2.5">
            {stage === 'confirm' ? (
              <button
                type="button"
                onClick={() => setStage('input')}
                className="flex h-7 w-7 items-center justify-center rounded-none border border-gray-300 text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer"
                title="Back to amount"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-none bg-gray-900 text-white">
                <Building2 className="h-4 w-4" />
              </div>
            )}
            <div>
              <h3 className="text-sm font-bold text-gray-900 leading-tight">
                {stage === 'confirm'
                  ? 'Authorize Withdrawal'
                  : stage === 'success'
                  ? 'Withdrawal Status'
                  : 'Withdraw Funds'}
              </h3>
              <p className="text-[11px] text-gray-500 font-mono">
                {preview.settlementAccount.bankName} ••••
                {preview.settlementAccount.accountNumber?.slice(-4)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseAll}
            className="rounded-none border border-transparent p-1.5 text-gray-400 hover:border-gray-300 hover:bg-gray-100 hover:text-gray-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* STAGE 1: AMOUNT INPUT */}
          {stage === 'input' && (
            <PayoutWithdrawalInputStep
              preview={preview}
              available={available}
              numAmount={numAmount}
              minWithdrawal={minWithdrawal}
              feeEstimate={feeEstimate}
              isAmountValid={isAmountValid}
              isLocked={isLocked}
              amountStr={amountStr}
              onAmountChange={setAmountStr}
              narration={narration}
              onNarrationChange={setNarration}
              showBreakdown={showBreakdown}
              onToggleBreakdown={() => setShowBreakdown(!showBreakdown)}
              onMaxClick={handleMaxClick}
              onSubmit={handleProceedToConfirm}
              onCancel={handleCloseAll}
            />
          )}

          {/* STAGE 2: IN-MODAL REVIEW & 4-DIGIT PIN */}
          {stage === 'confirm' && (
            <PayoutWithdrawalConfirmStep
              preview={preview}
              numAmount={numAmount}
              feeEstimate={feeEstimate}
              narration={narration}
              digits={digits}
              showPin={showPin}
              onToggleShowPin={() => setShowPin(!showPin)}
              remainingAttempts={remainingAttempts}
              verifyingPin={verifyingPin}
              withdrawing={withdrawing}
              pinInputRefs={pinInputRefs}
              onDigitChange={handleDigitChange}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              onBack={() => setStage('input')}
              onSubmitPin={() => executeWithdrawalWithPin()}
            />
          )}

          {/* STAGE 3: SUCCESS STATE */}
          {stage === 'success' && completedPayout && (
            <PayoutWithdrawalSuccessStep
              completedPayout={completedPayout}
              onDone={handleCloseAll}
            />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
