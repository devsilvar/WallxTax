import { ArrowRight, Check, CheckCircle2 } from 'lucide-react';
import {
  getPlanPricingDetails,
  PLANS,
  type PlanOption,
} from '@/components/subscription/subscriptionPlans.ts';

interface SubscriptionPlansStepProps {
  selectedPlanId: PlanOption['id'];
  onSelectPlan: (id: PlanOption['id']) => void;
  onGoToPayment: () => void;
  currentPlan: PlanOption;
  subTier: string;
  subPlanName: string;
  subHasAccess: boolean;
  isFreeTier: boolean;
  isExpired: boolean;
  countdownLabel: string;
  percentRemaining: number;
}

export default function SubscriptionPlansStep({
  selectedPlanId,
  onSelectPlan,
  onGoToPayment,
  currentPlan,
  subTier,
  subPlanName,
  subHasAccess,
  isFreeTier,
  isExpired,
  countdownLabel,
  percentRemaining,
}: SubscriptionPlansStepProps) {
  return (
    <div className='space-y-6'>
      <div className='pb-2 border-b border-gray-100'>
        <h2 className='text-sm font-semibold text-gray-900'>
          1. Choose a Subscription Plan
        </h2>
        <p className='text-xs text-gray-500 mt-0.5'>
          Direct monthly, quarterly, or annual plans for your business.
        </p>
      </div>

      {/* ── Executive Split Freemium Spotlight Bar (Solid Black Left Anchor + Clean Descriptive Right) ── */}
      <div className='overflow-hidden rounded-2xl md:rounded-full bg-white border border-gray-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col md:flex-row items-stretch md:items-center'>
        {/* Left Block: Solid Black Anchor with Initial Short Words */}
        <div className='bg-[#0B0F17] text-white px-5 sm:px-6 py-3.5 sm:py-4 flex items-center gap-3 shrink-0 md:rounded-l-full'>
          <span className='relative flex h-2.5 w-2.5 shrink-0'>
            <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75' />
            <span className='relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500' />
          </span>
          <div className='flex items-baseline gap-2'>
            <span className='font-bold text-xs sm:text-sm tracking-tight text-white uppercase'>
              {isFreeTier ? PLANS[0].name : currentPlan.name}
            </span>
            <span className='text-emerald-400 font-extrabold text-sm sm:text-base'>
              — {isFreeTier ? '₦0' : `₦${getPlanPricingDetails(currentPlan).amount.toLocaleString()}`}
            </span>
          </div>
        </div>

        {/* Right Block: Personalized Countdown Timer + Status Pill Badge */}
        <div className='flex-1 px-4 sm:px-6 py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 bg-emerald-50/20 md:bg-transparent md:rounded-r-full'>
          <div className='flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5 min-w-0'>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-2xs shrink-0 ${
                isExpired
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-emerald-100 text-emerald-900 border-emerald-200/90'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isExpired
                    ? 'bg-amber-600'
                    : 'bg-emerald-600 animate-pulse'
                }`}
              />
              <span>
                {isFreeTier
                  ? isExpired
                    ? 'Trial Period Concluded'
                    : countdownLabel
                  : isExpired
                    ? 'Plan Expired'
                    : countdownLabel}
              </span>
            </div>
            <div className='min-w-0'>
              <p className='text-xs sm:text-sm text-gray-800 font-semibold leading-snug'>
                {isFreeTier
                  ? isExpired
                    ? 'Your 60-day trial has concluded'
                    : 'Full unrestricted access active across Starter, Business & Scale-Up'
                  : isExpired
                    ? `Your ${subPlanName} plan has expired`
                    : `${subPlanName} plan active across your account`}
                <span className='text-gray-500 font-normal hidden lg:inline ml-1.5'>
                  •{' '}
                  {isFreeTier
                    ? isExpired
                      ? 'Upgrade below to retain access.'
                      : 'Upgrade below to lock in permanent capacity.'
                    : isExpired
                      ? 'Upgrade below to retain access.'
                      : 'Renew below to extend your term.'}
                </span>
              </p>
              {!isExpired && isFreeTier && (
                <div className='w-36 h-1.5 rounded-full bg-gray-200 overflow-hidden mt-1'>
                  <div
                    className='h-full rounded-full bg-emerald-500 transition-all duration-500'
                    style={{ width: `${percentRemaining}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className='shrink-0 sm:self-center'>
            <span
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border ${
                isExpired
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}
            >
              <CheckCircle2
                className={`h-3.5 w-3.5 ${isExpired ? 'text-amber-600' : 'text-emerald-600'}`}
              />
              <span>
                {isExpired ? 'Upgrade Required' : isFreeTier ? 'Freemium Active' : `${subPlanName} Active`}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* 3 Subscription Cards — compact dashboard variant (landing page Pricing.tsx keeps its own larger treatment) */}
      <fieldset className='grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 items-stretch pt-2'>
        <legend className='sr-only'>Choose a subscription plan</legend>
        {PLANS.slice(1).map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          const pricing = getPlanPricingDetails(plan);
          const isQuarterly = plan.id === 'business';
          const isAnnual = plan.id === 'scale';
          const planBadge = isQuarterly
            ? 'Quarterly • Most Popular'
            : isAnnual
              ? 'Annual • Best Value'
              : 'Monthly Plan';
          const isCurrentPlan = plan.id === subTier;
          const isCurrentActive = isCurrentPlan && subHasAccess;

          return (
            <div
              key={plan.id}
              onClick={() => {
                if (isCurrentActive) return;
                onSelectPlan(plan.id);
              }}
              style={{ fontFamily: "'Montserrat', sans-serif" }}
              className={`h-full flex flex-col justify-between rounded-xl p-4 sm:p-5 transition-all duration-200 relative ${
                isCurrentActive ? 'cursor-default' : 'cursor-pointer'
              } ${
                isQuarterly
                  ? `bg-[#352778] text-white border-2 ${
                      isSelected
                        ? 'border-orange-400 ring-4 ring-orange-400/40 shadow-2xl'
                        : 'border-purple-400/40 shadow-xl shadow-[#352778]/30'
                    } ${!isCurrentActive ? 'lg:-translate-y-1' : ''}`
                  : `bg-white border ${
                      isSelected
                        ? 'border-[#352778] ring-4 ring-[#352778]/20 shadow-xl'
                        : 'border-gray-200 shadow-md shadow-gray-200/50 hover:border-[#352778]/40'
                    }`
              } ${isCurrentActive ? 'opacity-[0.98] ring-2 ring-emerald-400/30' : ''}`}
            >
              <input
                type='radio'
                name='subscription-plan'
                value={plan.id}
                checked={isSelected}
                onChange={() => onSelectPlan(plan.id)}
                className='sr-only'
              />

              {/* Floating Pill Badge at Top Edge */}
              <div className='absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap'>
                <span
                  style={{ fontFamily: "'Montserrat', sans-serif" }}
                  className={`px-5 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm ${
                    isQuarterly
                      ? 'bg-[#E85918] text-white'
                      : 'bg-[#352778] text-white'
                  }`}
                >
                  {planBadge}
                </span>
              </div>

              <div>
                {/* Header */}
                <div className='pt-1'>
                  <div className='flex items-center justify-between'>
                    <h3
                      style={{ fontFamily: "'Montserrat', sans-serif" }}
                      className={`text-lg sm:text-xl font-extrabold tracking-tight ${
                        isQuarterly ? 'text-white' : 'text-[#352778]'
                      }`}
                    >
                      {plan.name}
                    </h3>
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center border-2 transition-all shrink-0 ${
                        isCurrentActive
                          ? 'border-emerald-400 bg-emerald-500 text-white'
                          : isSelected
                            ? isQuarterly
                              ? 'border-orange-400 bg-[#E85918] text-white'
                              : 'border-[#352778] bg-[#352778] text-white'
                            : isQuarterly
                              ? 'border-purple-400/60 bg-transparent'
                              : 'border-gray-300 bg-white'
                      }`}
                    >
                      {(isCurrentActive || isSelected) && (
                        <Check className='h-3 w-3 stroke-[3]' />
                      )}
                    </span>
                  </div>
                  {plan.id === subTier && (
                    <span
                      className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isQuarterly
                          ? 'bg-white/15 text-white'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      <CheckCircle2 className='h-3 w-3' />
                      Your Current Plan
                    </span>
                  )}
                  <p
                    style={{ fontFamily: "'Montserrat', sans-serif" }}
                    className={`mt-1.5 text-xs font-normal leading-relaxed min-h-[32px] ${
                      isQuarterly ? 'text-purple-100/90' : 'text-gray-600'
                    }`}
                  >
                    {plan.tagline}
                  </p>
                </div>

                {/* Features List */}
                <div
                  className={`my-3 pt-3 border-t ${
                    isQuarterly ? 'border-purple-500/30' : 'border-gray-100'
                  }`}
                >
                  <ul
                    className='space-y-2'
                    style={{ fontFamily: "'Montserrat', sans-serif" }}
                  >
                    {plan.features.map((feat) => (
                      <li key={feat} className='flex items-start gap-2'>
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            isQuarterly ? 'text-white/95' : 'text-[#352778]'
                          }`}
                          strokeWidth={1.8}
                        />
                        <span
                          style={{ fontFamily: "'Montserrat', sans-serif" }}
                          className={`text-xs font-normal leading-snug tracking-[-0.01em] antialiased ${
                            isQuarterly ? 'text-white' : 'text-gray-900'
                          }`}
                        >
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Pricing and Action CTA Block */}
              <div
                className={`mt-4 pt-3 border-t ${
                  isQuarterly ? 'border-purple-500/30' : 'border-gray-100'
                }`}
              >
                <div>
                  <span
                    style={{ fontFamily: "'Montserrat', sans-serif" }}
                    className={`text-[11px] uppercase font-bold tracking-wider block mb-1 ${
                      isQuarterly ? 'text-purple-200/80' : 'text-gray-500'
                    }`}
                  >
                    Pricing
                  </span>
                  <div className='flex items-baseline gap-1.5'>
                    <span
                      style={{ fontFamily: "'Montserrat', sans-serif" }}
                      className={`text-2xl font-extrabold tracking-tight tabular-nums ${
                        isQuarterly ? 'text-white' : 'text-gray-900'
                      }`}
                    >
                      ₦{pricing.amount.toLocaleString()}
                    </span>
                    <span
                      style={{ fontFamily: "'Montserrat', sans-serif" }}
                      className={`text-xs font-normal ${
                        isQuarterly ? 'text-purple-200' : 'text-gray-500'
                      }`}
                    >
                      {pricing.period}
                    </span>
                  </div>

                  {/* Savings Pill */}
                  {plan.trialBadge ? (
                    <div className='mt-2'>
                      <span
                        style={{ fontFamily: "'Montserrat', sans-serif" }}
                        className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                          isQuarterly
                            ? 'bg-[#E85918]/20 text-orange-200 border-orange-400/40'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        {plan.trialBadge}
                      </span>
                    </div>
                  ) : (
                    <div
                      style={{ fontFamily: "'Montserrat', sans-serif" }}
                      className='mt-2 text-xs font-normal text-gray-500'
                    >
                      Billed monthly
                    </div>
                  )}
                </div>

                <button
                  type='button'
                  disabled={isCurrentActive}
                  title={isCurrentActive ? 'You are already on this plan' : undefined}
                  aria-disabled={isCurrentActive}
                  style={{ fontFamily: "'Montserrat', sans-serif" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isCurrentActive) return;
                    onSelectPlan(plan.id);
                    onGoToPayment();
                  }}
                  className={`w-full py-2.5 px-5 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-1.5 shadow-md mt-4 ${
                    isCurrentActive
                      ? 'bg-gray-100 text-gray-500 border border-gray-200 cursor-not-allowed shadow-none'
                      : isQuarterly
                        ? 'bg-[#E85918] hover:bg-[#D44E12] text-white shadow-orange-950/25 hover:shadow-lg active:scale-[0.98]'
                        : 'bg-[#352778] hover:bg-[#2A1E63] text-white shadow-purple-950/20 hover:shadow-lg active:scale-[0.98]'
                  }`}
                >
                  {isCurrentActive ? (
                    <>
                      <CheckCircle2 className='h-3.5 w-3.5' />
                      <span>Current Plan</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {isSelected
                          ? `Pay ₦${pricing.amount.toLocaleString()} via Transfer`
                          : `Choose ${plan.name}`}
                      </span>
                      <ArrowRight className='h-3.5 w-3.5' />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </fieldset>
    </div>
  );
}
