import type { ClipboardEvent, KeyboardEvent, RefObject } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { formatNgn } from '@/lib/format';
import type { WithdrawalFeeEstimate } from '@/lib/fees';
import type { useSettlementStore } from '@/stores/settlement.store';

type SettlementPreviewData = NonNullable<
  ReturnType<typeof useSettlementStore.getState>['preview']
>;

interface PayoutWithdrawalConfirmStepProps {
  preview: SettlementPreviewData;
  numAmount: number;
  feeEstimate: WithdrawalFeeEstimate | null;
  narration: string;
  digits: string[];
  showPin: boolean;
  onToggleShowPin: () => void;
  remainingAttempts: number;
  verifyingPin: boolean;
  withdrawing: boolean;
  pinInputRefs: Array<RefObject<HTMLInputElement | null>>;
  onDigitChange: (index: number, val: string) => void;
  onKeyDown: (index: number, e: KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (e: ClipboardEvent<HTMLInputElement>) => void;
  onBack: () => void;
  onSubmitPin: () => void;
}

export default function PayoutWithdrawalConfirmStep({
  preview,
  numAmount,
  feeEstimate,
  narration,
  digits,
  showPin,
  onToggleShowPin,
  remainingAttempts,
  verifyingPin,
  withdrawing,
  pinInputRefs,
  onDigitChange,
  onKeyDown,
  onPaste,
  onBack,
  onSubmitPin,
}: PayoutWithdrawalConfirmStepProps) {
  return (
    <div className="space-y-4 animate-in fade-in">
      {/* Summary Receipt Box */}
      <div className="rounded-none bg-gray-50 p-3.5 border border-gray-200 space-y-2.5 text-xs">
        <div className="flex justify-between items-center">
          <span className="text-gray-500">Amount to your bank</span>
          <span className="font-mono font-bold text-emerald-700 text-sm">
            {formatNgn(feeEstimate ? feeEstimate.netAmount : numAmount)}
          </span>
        </div>
        {feeEstimate && (
          <div className="flex justify-between items-center text-gray-500">
            <span>Withdrawal fee ({preview.fees?.withdrawal?.ratePercent ?? 1}%, max {formatNgn(preview.fees?.withdrawal?.capAmount ?? 300)})</span>
            <span className="font-mono font-medium text-gray-700">
              +{formatNgn(feeEstimate.fee)}
            </span>
          </div>
        )}
        <div className="flex justify-between items-center pt-1.5 border-t border-gray-200">
          <span className="font-semibold text-gray-900">Total debited from balance</span>
          <span className="font-mono font-bold text-gray-900 text-base">
            {formatNgn(feeEstimate ? feeEstimate.debitAmount : numAmount)}
          </span>
        </div>
        <div className="pt-2 border-t border-gray-200 space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-500">Destination Bank</span>
            <span className="font-medium text-gray-900">
              {preview.settlementAccount.bankName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Account</span>
            <span className="font-mono font-medium text-gray-800">
              {preview.settlementAccount.accountNumber} ({preview.settlementAccount.accountName})
            </span>
          </div>
          {narration && (
            <div className="flex justify-between">
              <span className="text-gray-500">Narration</span>
              <span className="text-gray-700 truncate max-w-[180px]">{narration}</span>
            </div>
          )}
        </div>
      </div>

      {/* 4-Digit PIN Entry */}
      <div className="space-y-2 pt-1 text-center">
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-800">
          <Lock className="h-3.5 w-3.5 text-gray-900" />
          <span>Enter 4-Digit Transaction PIN</span>
        </div>

        <div className="flex justify-center items-center gap-2.5">
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={pinInputRefs[i]}
              id={`payout-pin-digit-${i}`}
              name={`payout-pin-digit-${i}`}
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="one-time-code"
              data-lpignore="true"
              data-1p-ignore="true"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              onChange={(e) => onDigitChange(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              onPaste={onPaste}
              disabled={verifyingPin || withdrawing}
              className={`w-11 h-12 text-center text-xl font-bold font-mono rounded-none border transition-all outline-none text-gray-900 ${
                digit
                  ? 'border-gray-900 bg-gray-50'
                  : 'border-gray-300 bg-white hover:border-gray-400'
              } focus:border-gray-900 focus:bg-white focus:ring-0`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between text-[11px] text-gray-500 px-4 pt-1">
          <button
            type="button"
            onClick={onToggleShowPin}
            className="flex items-center gap-1 text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
          >
            {showPin ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            <span>{showPin ? 'Hide PIN' : 'Show PIN'}</span>
          </button>

          {remainingAttempts < 5 && (
            <span className="text-amber-700 font-medium">
              {remainingAttempts} attempts remaining
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-2.5 pt-2">
        <Button
          variant="outline"
          size="sm"
          type="button"
          subscriptionExempt={true}
          onClick={onBack}
          disabled={verifyingPin || withdrawing}
          className="rounded-none text-xs"
        >
          Back
        </Button>
        <Button
          size="sm"
          type="button"
          subscriptionExempt={true}
          onClick={onSubmitPin}
          isLoading={verifyingPin || withdrawing}
          disabled={digits.some((d) => !d) || verifyingPin || withdrawing}
          className="rounded-none text-xs"
        >
          Authorize &amp; Submit
        </Button>
      </div>
    </div>
  );
}
