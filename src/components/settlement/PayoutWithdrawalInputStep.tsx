import type { FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import { formatNgn } from '@/lib/format';
import { calculateMaxWithdrawable } from '@/lib/fees';
import type { WithdrawalFeeEstimate } from '@/lib/fees';
import type { useSettlementStore } from '@/stores/settlement.store';

type SettlementPreviewData = NonNullable<
  ReturnType<typeof useSettlementStore.getState>['preview']
>;

interface PayoutWithdrawalInputStepProps {
  preview: SettlementPreviewData;
  available: number;
  numAmount: number;
  minWithdrawal: number;
  feeEstimate: WithdrawalFeeEstimate | null;
  isAmountValid: boolean;
  isLocked: boolean;
  amountStr: string;
  onAmountChange: (val: string) => void;
  narration: string;
  onNarrationChange: (val: string) => void;
  showBreakdown: boolean;
  onToggleBreakdown: () => void;
  onMaxClick: () => void;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
}

export default function PayoutWithdrawalInputStep({
  preview,
  available,
  numAmount,
  minWithdrawal,
  feeEstimate,
  isAmountValid,
  isLocked,
  amountStr,
  onAmountChange,
  narration,
  onNarrationChange,
  showBreakdown,
  onToggleBreakdown,
  onMaxClick,
  onSubmit,
  onCancel,
}: PayoutWithdrawalInputStepProps) {
  const exceedsBalance = numAmount > 0 && !isAmountValid && numAmount >= minWithdrawal;
  const maxWithdrawable = calculateMaxWithdrawable(available, preview.fees);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Withdrawable Balance Card */}
      <div className="rounded-none bg-gray-50 border border-gray-200 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-700">
            Wallet Balance
          </span>
          <span className="text-lg font-bold text-gray-900 font-mono tabular-nums">
            {formatNgn(available)}
          </span>
        </div>

        {/* Collapsible Balance Details Toggle */}
        <button
          type="button"
          onClick={onToggleBreakdown}
          className="flex items-center gap-1 text-[11px] font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer select-none"
        >
          <span>{showBreakdown ? 'Hide balance breakdown' : 'View balance breakdown'}</span>
          {showBreakdown ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>

        {showBreakdown && (
          <div className="border-t border-gray-200 pt-2 space-y-1.5 text-[11px] text-gray-600 animate-in fade-in">
            <div className="flex justify-between">
              <span className="text-gray-500">Total Inflows:</span>
              <span className="font-semibold font-mono text-gray-900">{formatNgn(preview.pooledInflows ?? preview.totalInflows)}</span>
            </div>
            {Boolean(((preview.pooledPendingSettlement ?? preview.pendingSettlement) ?? 0) > 0) && (
              <div className="flex justify-between" title="Held in settlement — available on next business day (T+1)">
                <span className="text-gray-500">In settlement (T+1):</span>
                <span className="font-semibold font-mono text-amber-700">{formatNgn((preview.pooledPendingSettlement ?? preview.pendingSettlement)!)}</span>
              </div>
            )}
            {Boolean((preview.totalSplitSettled ?? 0) > 0) && (
              <div className="flex justify-between" title="Cleared by Paystack to your commercial bank on daily schedule">
                <span className="text-gray-500">Auto-routed to bank (T+1):</span>
                <span className="font-semibold font-mono text-gray-900">{formatNgn(preview.totalSplitSettled!)}</span>
              </div>
            )}
            {((preview.pooledTotalWithdrawn ?? preview.totalWithdrawn) > 0) && (
              <div className="flex justify-between">
                <span className="text-gray-500">Withdrawn / in progress:</span>
                <span className="font-semibold font-mono text-gray-900">{formatNgn(preview.pooledTotalWithdrawn ?? preview.totalWithdrawn)}</span>
              </div>
            )}
            {Boolean((preview.dailyPayoutLimit ?? 0) > 0) && (
              <div className="flex justify-between" title="Daily rolling payout allowance across all owned businesses">
                <span className="text-gray-500">Daily limit:</span>
                <span className="font-semibold font-mono text-gray-900">{formatNgn(preview.dailyPayoutLimit!)}</span>
              </div>
            )}
            {Boolean((preview.dailyPayoutLimit ?? 0) > 0) && (
              <div className="flex justify-between">
                <span className="text-gray-500">Remaining today:</span>
                <span className="font-semibold font-mono text-emerald-700">{formatNgn(preview.dailyRemaining ?? 0)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Status Alerts */}
      {!preview.security.hasPin && (
        <div className="rounded-none bg-amber-50 border border-amber-300 p-2.5 flex items-start gap-2 text-xs">
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900">Transaction PIN Required</p>
            <p className="text-amber-800 text-[11px]">
              Configure your 4-digit PIN in Settings &gt; Security before withdrawing.
            </p>
          </div>
        </div>
      )}

      {(preview.security.isPinLocked || isLocked) && (
        <div className="rounded-none bg-red-50 border border-red-300 p-2.5 flex items-start gap-2 text-xs">
          <AlertTriangle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-900">PIN Temporarily Locked</p>
            <p className="text-red-700 text-[11px]">Locked for 15 minutes due to failed attempts.</p>
          </div>
        </div>
      )}

      {(preview.pendingWithdrawn ?? 0) > 0 && (
        <div className="rounded-none bg-amber-50 border border-amber-300 p-2.5 flex items-start gap-2 text-xs">
          <Clock className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900">Withdrawal In Progress</p>
            <p className="text-amber-800 text-[11px]">
              {formatNgn(preview.pendingWithdrawn)} is currently reserved while your transfer completes. Remaining available: {formatNgn(available)}.
            </p>
          </div>
        </div>
      )}

      {/* Amount Input Block */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="modal-withdrawal-amount" className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
            Withdrawal Amount
          </label>
          <span className="text-[11px] font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-none border border-gray-300 font-mono">
            Min: ₦1,000.00
          </span>
        </div>

        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-mono font-bold text-sm pointer-events-none">
            ₦
          </span>
          <Input
            id="modal-withdrawal-amount"
            name="withdrawal-amount"
            type="number"
            min={minWithdrawal}
            max={available}
            step={100}
            placeholder="0.00"
            value={amountStr}
            onChange={(e) => onAmountChange(e.target.value)}
            className="pl-8 pr-16 font-mono text-base font-bold text-gray-900 rounded-none border-gray-300 focus:border-gray-900 focus:ring-0"
            disabled={available < minWithdrawal}
            required
            autoComplete="off"
            autoFocus
          />
          {available >= minWithdrawal && (
            <button
              type="button"
              onClick={onMaxClick}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-bold text-gray-900 hover:bg-gray-200 bg-gray-100 border border-gray-300 rounded-none transition-colors cursor-pointer select-none"
            >
              Max
            </button>
          )}
        </div>

        <p className="text-[11px] text-gray-500">
          Minimum withdrawal: {formatNgn(preview.fees?.withdrawal?.minAmount ?? minWithdrawal)} · Withdrawal fee: {preview.fees?.withdrawal?.ratePercent ?? 1}% capped at {formatNgn(preview.fees?.withdrawal?.capAmount ?? 300)} max.
          {Boolean((preview.dailyPayoutLimit ?? 0) > 0) && (
            <span> · Daily limit: {formatNgn(preview.dailyPayoutLimit!)} ({formatNgn(preview.dailyRemaining ?? 0)} remaining)</span>
          )}
        </p>

        {/* Real-time Dynamic Fee Calculation Card */}
        {numAmount >= minWithdrawal && feeEstimate && (
          <div className="rounded-none bg-gray-50 border border-gray-200 p-3 space-y-1.5 text-xs animate-in fade-in">
            <div className="flex justify-between text-gray-600">
              <span>Amount to receive in bank:</span>
              <span className="font-mono font-bold text-emerald-700">
                {formatNgn(feeEstimate.netAmount)}
              </span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Withdrawal fee ({preview.fees?.withdrawal?.ratePercent ?? 1}%, max {formatNgn(preview.fees?.withdrawal?.capAmount ?? 300)}):</span>
              <span className="font-mono font-medium text-gray-700">
                +{formatNgn(feeEstimate.fee)}
              </span>
            </div>
            <div className="flex justify-between items-center pt-1.5 border-t border-gray-200">
              <span className="font-medium text-gray-900">Total debited from WallX balance:</span>
              <span className="font-mono font-bold text-gray-900 text-sm">
                {formatNgn(feeEstimate.debitAmount)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Live over-balance warning — fires as the user types, before submit */}
      {exceedsBalance && (
        <div className="rounded-none bg-red-50 border border-red-300 p-2.5 flex items-start gap-2 text-xs" role="alert">
          <AlertTriangle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-red-900">Amount exceeds your available balance</p>
            <p className="text-red-700 text-[11px]">
              {formatNgn(numAmount)}
              {feeEstimate && feeEstimate.fee > 0 && (
                <> + fee {formatNgn(feeEstimate.fee)} = {formatNgn(feeEstimate.debitAmount)}</>
              )}
              {' '}exceeds your available balance of {formatNgn(available)}.
            </p>
            {available >= minWithdrawal && (
              <button
                type="button"
                onClick={onMaxClick}
                className="text-[11px] font-bold text-red-800 underline underline-offset-2 hover:text-red-900 cursor-pointer"
              >
                Use maximum ({formatNgn(maxWithdrawable)})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Optional Narration */}
      <div className="space-y-1">
        <label htmlFor="modal-withdrawal-narration" className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
          Narration / Note <span className="text-gray-400 font-normal lowercase">(Optional)</span>
        </label>
        <Input
          id="modal-withdrawal-narration"
          name="withdrawal-narration"
          type="text"
          maxLength={100}
          placeholder="e.g. Supplier payment"
          value={narration}
          onChange={(e) => onNarrationChange(e.target.value)}
          className="rounded-none text-xs text-gray-900 border-gray-300 focus:border-gray-900 focus:ring-0"
          autoComplete="off"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="outline" size="sm" type="button" subscriptionExempt={true} onClick={onCancel} className="rounded-none text-xs">
          Cancel
        </Button>
        <Button
          size="sm"
          type="submit"
          subscriptionExempt={true}
          disabled={
            !isAmountValid ||
            available < 100 ||
            !preview.security.hasPin ||
            preview.security.isPinLocked ||
            isLocked
          }
          className="rounded-none text-xs"
        >
          Continue to Review <ArrowRight className="h-3.5 w-3.5 ml-1" />
        </Button>
      </div>
    </form>
  );
}
