import { AlertTriangle, ArrowLeft, Loader2 } from 'lucide-react';
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.tsx';
import SubscriptionOnlineCheckout, {
  type PendingOnlineIntent,
} from '@/components/subscription/SubscriptionOnlineCheckout.tsx';
import type {
  PlanOption,
  PlanPricingDetails,
} from '@/components/subscription/subscriptionPlans.ts';

interface SubscriptionPaymentStepProps {
  onCurrentPlan: boolean;
  subPlanName: string;
  selectedPlan: PlanOption;
  selectedPricing: PlanPricingDetails;
  payableAmount: number;
  onGoToPlans: () => void;
  whatsappUrl: string;
  userEmail?: string | null;
  userId?: string | null;
  activeBusinessId?: string | null;
  onlineEnabled?: boolean;
  onlineLoading?: boolean;
  feeBearer?: 'payer_charged' | 'merchant_deducted';
  initialPendingIntent?: PendingOnlineIntent | null;
  onOnlinePaymentCompleted?: () => Promise<void>;
}

export default function SubscriptionPaymentStep({
  onCurrentPlan,
  subPlanName,
  selectedPlan,
  selectedPricing,
  payableAmount,
  onGoToPlans,
  whatsappUrl,
  userEmail,
  userId,
  activeBusinessId,
  onlineEnabled = false,
  onlineLoading = false,
  feeBearer = 'payer_charged',
  initialPendingIntent = null,
  onOnlinePaymentCompleted,
}: SubscriptionPaymentStepProps) {
  return (
    <div className='space-y-6'>
      {/* ── Step 2: Payment summary header ── */}
      <div className='rounded-xl border border-primary-100 bg-primary-50/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
        <div className='flex items-start sm:items-center gap-3'>
          <button
            type='button'
            onClick={onGoToPlans}
            className='inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors shrink-0 shadow-2xs'
          >
            <ArrowLeft className='h-3.5 w-3.5' />
            <span>Change plan</span>
          </button>
          <div>
            <h2 className='text-sm font-bold text-gray-900'>
              {onCurrentPlan
                ? `You're renewing your ${subPlanName} plan`
                : `You're upgrading to ${selectedPlan.name}`}
            </h2>
            <p className='text-xs text-gray-600 mt-0.5'>
              One step away from unlocking it —{' '}
              {selectedPricing.termLabel}.
            </p>
          </div>
        </div>
        <div className='text-left sm:text-right shrink-0'>
          <span className='text-2xl font-extrabold text-primary-700 tabular-nums'>
            ₦{payableAmount.toLocaleString()}
          </span>
          <p className='text-xs text-gray-500 mt-0.5'>
            {selectedPricing.period === '/yr'
              ? 'per year'
              : selectedPricing.period === '/quarter'
                ? 'per quarter'
                : 'per month'}
          </p>
        </div>
      </div>

      {onlineLoading ? (
        <div className='rounded-xl border border-gray-200/90 bg-white p-8 text-center space-y-3'>
          <Loader2 className='h-6 w-6 animate-spin text-primary-600 mx-auto' />
          <p className='text-xs sm:text-sm font-medium text-gray-600'>
            Preparing online checkout…
          </p>
        </div>
      ) : onlineEnabled ? (
        <SubscriptionOnlineCheckout
          userId={userId}
          userEmail={userEmail}
          activeBusinessId={activeBusinessId}
          selectedPlan={selectedPlan}
          selectedPricing={selectedPricing}
          feeBearer={feeBearer}
          initialPendingIntent={initialPendingIntent}
          onPaymentCompleted={
            onOnlinePaymentCompleted ?? (async () => {})
          }
        />
      ) : (
        <div className='rounded-xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8 text-center space-y-4'>
          <div className='mx-auto h-11 w-11 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center'>
            <AlertTriangle className='h-6 w-6' />
          </div>
          <div className='space-y-1 max-w-md mx-auto'>
            <h3 className='text-base font-bold text-gray-900'>
              Online Checkout Unavailable
            </h3>
            <p className='text-xs sm:text-sm text-gray-700'>
              Instant online subscription checkout is not currently enabled on the server. Please try again shortly or reach out to support for assistance.
            </p>
          </div>
          <div className='pt-1 flex flex-wrap items-center justify-center gap-3'>
            <button
              type='button'
              onClick={onGoToPlans}
              className='inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white hover:bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 transition-colors'
            >
              <ArrowLeft className='h-3.5 w-3.5' />
              <span>Back to Plans</span>
            </button>
            <a
              href={whatsappUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 text-xs font-bold transition-colors'
            >
              <WhatsAppIcon className='h-3.5 w-3.5' />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
