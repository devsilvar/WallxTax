import { CheckCircle2, Clock } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { formatNgn } from '@/lib/format';
import type { SettlementPayoutItem } from '@/stores/settlement.store';

interface PayoutWithdrawalSuccessStepProps {
  completedPayout: SettlementPayoutItem;
  onDone: () => void;
}

export default function PayoutWithdrawalSuccessStep({
  completedPayout,
  onDone,
}: PayoutWithdrawalSuccessStepProps) {
  const isPending = completedPayout.status === 'pending';

  return (
    <div className="flex flex-col items-center text-center py-2 space-y-3.5 animate-in fade-in">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-none ${
          isPending ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
        }`}
      >
        {isPending ? <Clock className="h-6 w-6" /> : <CheckCircle2 className="h-6 w-6" />}
      </div>

      <div>
        <h4 className="text-sm font-bold text-gray-900">
          {isPending ? 'Withdrawal Queued' : 'Transfer Started!'}
        </h4>
        <p className="text-xs text-gray-500 mt-0.5 max-w-[280px]">
          {isPending
            ? "Your funds are reserved. We'll transfer as soon as our gateway is funded."
            : 'Your funds are on their way to your bank.'}
        </p>
      </div>

      <div className="w-full rounded-none bg-gray-50 p-3.5 border border-gray-200 text-left space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-gray-500">Amount</span>
          <span className="font-mono font-bold text-gray-900">
            {formatNgn(completedPayout.amount)}
          </span>
        </div>
        {completedPayout.fee > 0 && (
          <div className="flex justify-between">
            <span className="text-gray-500">Withdrawal fee</span>
            <span className="font-mono font-medium text-gray-700">
              +{formatNgn(completedPayout.fee)}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-gray-500">Net Receivable</span>
          <span className="font-mono font-bold text-emerald-700">
            {formatNgn(completedPayout.netAmount)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Destination</span>
          <span className="font-medium text-gray-800">
            {completedPayout.destinationBankName} (••••
            {completedPayout.destinationAccountNum?.slice(-4)})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Reference</span>
          <span className="font-mono text-gray-600 font-semibold">
            {completedPayout.transferReference}
          </span>
        </div>
        {isPending && (
          <div className="flex justify-between items-center pt-1 border-t border-gray-200">
            <span className="text-gray-500">Status</span>
            <span className="inline-flex items-center gap-1 rounded-none bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 border border-amber-300">
              <Clock className="h-3 w-3" /> Queued
            </span>
          </div>
        )}
      </div>

      <Button
        size="sm"
        subscriptionExempt={true}
        className="w-full rounded-none text-xs mt-1"
        onClick={onDone}
      >
        Done
      </Button>
    </div>
  );
}
