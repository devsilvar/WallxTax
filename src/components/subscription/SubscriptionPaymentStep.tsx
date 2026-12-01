import type { ChangeEvent, FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  UploadCloud,
} from 'lucide-react';
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.tsx';
import zenithLogo from '@/assets/zenith.png';
import {
  BANK_DETAILS,
  type PlanOption,
  type PlanPricingDetails,
} from '@/components/subscription/subscriptionPlans.ts';

// Real Zenith Bank lockup (asset is opaque with a white ground — only valid on
// white surfaces). Its red is the brand's, so no brand hex is hard-coded here.
function ZenithBankLogo({ className = 'h-10' }: { className?: string }) {
  return (
    <img
      src={zenithLogo}
      alt='Zenith Bank Plc'
      width={173}
      height={183}
      className={`w-auto shrink-0 object-contain ${className}`}
    />
  );
}

interface SubscriptionPaymentStepProps {
  onCurrentPlan: boolean;
  subPlanName: string;
  selectedPlan: PlanOption;
  selectedPricing: PlanPricingDetails;
  payableAmount: number;
  copied: boolean;
  onCopyAccountNumber: () => void;
  onGoToPlans: () => void;
  whatsappUrl: string;
  submitted: boolean;
  onResetSubmitted: () => void;
  onSubmitProof: (e: FormEvent) => void;
  submitting: boolean;
  file: File | null;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  name: string;
  onNameChange: (val: string) => void;
  email: string;
  onEmailChange: (val: string) => void;
  phone: string;
  onPhoneChange: (val: string) => void;
  businessName: string;
  onBusinessNameChange: (val: string) => void;
  showCustomDetails: boolean;
  onToggleCustomDetails: () => void;
  userFallbackName?: string | null;
  userEmail?: string | null;
  userPhone?: string | null;
  activeBusinessName?: string | null;
}

export default function SubscriptionPaymentStep({
  onCurrentPlan,
  subPlanName,
  selectedPlan,
  selectedPricing,
  payableAmount,
  copied,
  onCopyAccountNumber,
  onGoToPlans,
  whatsappUrl,
  submitted,
  onResetSubmitted,
  onSubmitProof,
  submitting,
  file,
  onFileChange,
  notes,
  onNotesChange,
  name,
  onNameChange,
  email,
  onEmailChange,
  phone,
  onPhoneChange,
  businessName,
  onBusinessNameChange,
  showCustomDetails,
  onToggleCustomDetails,
  userFallbackName,
  userEmail,
  userPhone,
  activeBusinessName,
}: SubscriptionPaymentStepProps) {
  return (
    <div className='space-y-6'>
      {/* ── Step 2: Payment transfer & upload ── */}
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
              One transfer away from unlocking it —{' '}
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

      <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
        {/* Zenith Bank Account Details Card */}
        <div className='lg:col-span-5 rounded-xl border border-gray-200/90 bg-white p-6 shadow-2xs space-y-5'>
          <div>
            <div className='flex items-center justify-between pb-3 border-b border-gray-100'>
              <div className='flex items-center gap-2.5'>
                <ZenithBankLogo className='h-9' />
                <div>
                  <h3 className='text-sm font-bold text-gray-900 leading-snug'>
                    {BANK_DETAILS.bankName}
                  </h3>
                  <p className='text-xs text-gray-500 leading-snug'>
                    Official Collection Account
                  </p>
                </div>
              </div>

              <span className='inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20'>
                Verified
              </span>
            </div>
          </div>

          {/* Account Number Box */}
          <div className='rounded-lg border border-gray-200 bg-gray-50/60 p-3.5'>
            <div className='text-xs font-semibold uppercase tracking-wider text-gray-600 leading-snug mb-1'>
              Account Number
            </div>
            <div className='flex items-center justify-between gap-2'>
              <span className='font-mono text-2xl font-bold tracking-wider text-gray-900 tabular-nums select-all'>
                {BANK_DETAILS.accountNumber}
              </span>
              <button
                type='button'
                onClick={onCopyAccountNumber}
                className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  copied
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 shadow-2xs'
                }`}
              >
                {copied ? (
                  <>
                    <Check className='h-3 w-3' /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className='h-3 w-3' /> Copy
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Details Table */}
          <div className='rounded-lg border border-gray-100 divide-y divide-gray-100 text-[13px] leading-snug'>
            <div className='flex items-center justify-between gap-3 p-3'>
              <span className='text-gray-600'>Account Name</span>
              <span className='font-semibold text-gray-900 text-right'>
                {BANK_DETAILS.accountName}
              </span>
            </div>
            <div className='flex items-center justify-between gap-3 p-3'>
              <span className='text-gray-600'>Plan Selected</span>
              <span className='font-semibold text-gray-900 text-right'>
                {selectedPlan.name}
              </span>
            </div>
            <div className='flex items-center justify-between gap-3 p-3'>
              <span className='text-gray-600'>Amount to Transfer</span>
              <span className='font-extrabold text-primary-700 text-sm tabular-nums'>
                ₦{payableAmount.toLocaleString()}
              </span>
            </div>
          </div>

          <p className='text-xs text-gray-600 leading-relaxed'>
            Put your business name or email in the transfer narration so we
            can match your payment automatically.
          </p>

          {/* Direct WhatsApp Quick Chat */}
          <div className='pt-2 border-t border-gray-100'>
            <a
              href={whatsappUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors'
            >
              <WhatsAppIcon className='h-4 w-4 text-emerald-600' />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Proof of Payment Upload Card */}
        <div className='lg:col-span-7 rounded-xl border border-gray-200/90 bg-white p-6 shadow-2xs'>
          <div className='pb-3 border-b border-gray-100 mb-5'>
            <h2 className='text-sm font-semibold text-gray-900'>
              Upload Proof of Payment
            </h2>
            <p className='text-xs text-gray-600 mt-1 leading-relaxed'>
              Upload your receipt and we'll send it to{' '}
              <span className='font-medium text-gray-800'>
                subscription@wallx.co
              </span>
              .
            </p>
          </div>

          {submitted ? (
            <div className='p-8 rounded-lg bg-emerald-50/60 border border-emerald-200 text-center space-y-3'>
              <div className='h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto'>
                <CheckCircle2 className='h-8 w-8' />
              </div>
              <h3 className='text-lg font-bold text-gray-900'>
                You're all set 🎉
              </h3>
              <p className='text-[13px] text-gray-600 leading-relaxed max-w-md mx-auto'>
                Your receipt for the <strong>{selectedPlan.name}</strong>{' '}
                plan is in. We're activating it now — welcome to the
                upgrade.
              </p>
              <div className='pt-2 flex flex-wrap items-center justify-center gap-2'>
                <a
                  href={whatsappUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors'
                >
                  <WhatsAppIcon className='h-3.5 w-3.5' />
                  <span>Notify Support on WhatsApp</span>
                </a>
                <button
                  type='button'
                  onClick={onResetSubmitted}
                  className='inline-flex items-center px-4 py-2.5 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold'
                >
                  Upload Another Receipt
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmitProof} className='space-y-5'>
              {/* Verified Subscriber Identity Card */}
              <div className='rounded-xl border border-primary-200/80 bg-primary-50/40 p-4'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='flex items-center gap-3'>
                    <div className='h-10 w-10 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs'>
                      {(name || userFallbackName || userEmail || 'U')
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                    <div className='min-w-0'>
                      <div className='flex items-center gap-2'>
                        <p className='text-sm font-bold text-gray-900 truncate'>
                          {name ||
                            userFallbackName ||
                            userEmail?.split('@')[0] ||
                            'Subscriber'}
                        </p>
                        <span className='inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800'>
                          <CheckCircle2 className='h-3 w-3 text-emerald-600' />
                          Verified Account
                        </span>
                      </div>
                      <p className='text-xs text-gray-600 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5'>
                        <span>{email || userEmail}</span>
                        {(phone || userPhone) && (
                          <>
                            <span className='text-gray-300'>•</span>
                            <span>{phone || userPhone}</span>
                          </>
                        )}
                      </p>
                      <p className='text-xs font-semibold text-primary-800 mt-1 flex items-center gap-1'>
                        <span>Business:</span>
                        <span className='font-bold text-gray-900'>
                          {businessName ||
                            activeBusinessName ||
                            'Current Business'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type='button'
                    onClick={onToggleCustomDetails}
                    className='text-[11px] font-semibold text-primary-700 hover:text-primary-900 underline shrink-0'
                  >
                    {showCustomDetails ? 'Hide details' : 'Change contact details'}
                  </button>
                </div>

                {/* Optional Collapsible Alternate Details */}
                {showCustomDetails && (
                  <div className='mt-4 pt-3.5 border-t border-primary-200/60 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-200'>
                    <div>
                      <label className='block text-[11px] font-semibold text-gray-700 mb-1'>
                        Receipt Contact Name
                      </label>
                      <input
                        type='text'
                        value={name}
                        onChange={(e) => onNameChange(e.target.value)}
                        placeholder='Subscriber Name'
                        className='w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:border-primary-500 focus:outline-none'
                      />
                    </div>
                    <div>
                      <label className='block text-[11px] font-semibold text-gray-700 mb-1'>
                        Notification Email
                      </label>
                      <input
                        type='email'
                        value={email}
                        onChange={(e) => onEmailChange(e.target.value)}
                        placeholder='name@company.com'
                        className='w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:border-primary-500 focus:outline-none'
                      />
                    </div>
                    <div>
                      <label className='block text-[11px] font-semibold text-gray-700 mb-1'>
                        WhatsApp / Phone (for fast activation)
                      </label>
                      <input
                        type='tel'
                        value={phone}
                        onChange={(e) => onPhoneChange(e.target.value)}
                        placeholder='08012345678'
                        className='w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:border-primary-500 focus:outline-none'
                      />
                    </div>
                    <div>
                      <label className='block text-[11px] font-semibold text-gray-700 mb-1'>
                        Billing Business Name
                      </label>
                      <input
                        type='text'
                        value={businessName}
                        onChange={(e) => onBusinessNameChange(e.target.value)}
                        placeholder='Business Name'
                        className='w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:border-primary-500 focus:outline-none'
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Selected Plan Summary */}
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-xs'>
                <span className='text-gray-600'>
                  Paying for{' '}
                  <strong className='text-gray-900'>
                    {selectedPlan.name}
                  </strong>
                </span>
                <span className='font-extrabold text-primary-700 tabular-nums'>
                  ₦{payableAmount.toLocaleString()}
                </span>
              </div>

              {/* File Upload Dropzone */}
              <div>
                <label className='block text-xs font-semibold text-gray-700 mb-1.5'>
                  Upload Payment Receipt / Transfer Screenshot *
                </label>
                <div className='relative rounded-lg border-2 border-dashed border-gray-300 hover:border-primary-500 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/30 transition-colors p-5 text-center bg-gray-50/50 hover:bg-white cursor-pointer'>
                  <input
                    type='file'
                    required
                    accept='image/jpeg,image/png,image/webp,application/pdf'
                    onChange={onFileChange}
                    className='absolute inset-0 w-full h-full opacity-0 cursor-pointer'
                  />
                  {file ? (
                    <div className='flex items-center justify-center gap-2.5 text-emerald-700'>
                      <FileText className='h-6 w-6 text-emerald-600 shrink-0' />
                      <div className='text-left min-w-0'>
                        <p className='text-xs font-bold text-gray-900 truncate max-w-xs'>
                          {file.name}
                        </p>
                        <p className='text-xs text-gray-600 mt-0.5'>
                          {(file.size / 1024 / 1024).toFixed(2)} MB • Click
                          to replace file
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <UploadCloud className='mx-auto h-7 w-7 text-gray-400 mb-1.5' />
                      <p className='text-[13px] font-semibold text-gray-700 mt-1'>
                        Click or drag transfer receipt here
                      </p>
                      <p className='text-xs text-gray-600 mt-1'>
                        PNG, JPG, WebP or PDF (up to 10MB)
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className='block text-xs font-semibold text-gray-700 mb-1.5'>
                  Transaction Reference or Notes (Optional)
                </label>
                <input
                  type='text'
                  value={notes}
                  onChange={(e) => onNotesChange(e.target.value)}
                  placeholder='e.g. Session ID 000015'
                  className='w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500'
                />
              </div>

              {/* Submit Button */}
              <div className='pt-1'>
                <button
                  type='submit'
                  disabled={submitting}
                  className='w-full py-3.5 px-6 rounded-full bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white font-bold text-xs sm:text-sm shadow-md shadow-primary-900/15 hover:shadow-lg hover:shadow-primary-900/20 transition-all flex items-center justify-center gap-1.5'
                >
                  {submitting ? (
                    <>
                      <span className='animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent' />
                      <span>Submitting…</span>
                    </>
                  ) : (
                    <>
                      <span>Complete My Upgrade</span>
                      <ArrowRight className='h-3.5 w-3.5' />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
