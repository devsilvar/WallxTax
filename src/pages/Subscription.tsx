import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  Crown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '@/lib/axios.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useDocumentTitle } from '@/components/marketing/useDocumentTitle.ts';
import { canonicalTier, useSubscriptionStatus } from '@/hooks/useSubscriptionStatus.ts';
import TeamMemberSubscriptionOverview from '@/components/subscription/TeamMemberSubscriptionOverview';
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.tsx';
import SubscriptionPlansStep from '@/components/subscription/SubscriptionPlansStep.tsx';
import SubscriptionPaymentStep from '@/components/subscription/SubscriptionPaymentStep.tsx';
import {
  BANK_DETAILS,
  getPlanPricingDetails,
  PLANS,
  WHATSAPP_NUMBER,
  type PlanOption,
} from '@/components/subscription/subscriptionPlans.ts';

export default function Subscription() {
  useDocumentTitle(
    'Subscription & Plans | WallXERP',
    'Manage your subscription plan tier, direct Zenith Bank payment transfer, and proof of payment upload.',
  );

  const [searchParams] = useSearchParams();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);

  // Default to query param if provided, otherwise 'business' (most popular upgrade)
  const isNewBiz =
    searchParams.get('new') === 'true' ||
    searchParams.get('firstBiz') === 'true';
  const initialPlanParam = searchParams.get('plan');
  const validInitial: 'starter' | 'business' | 'scale' =
    initialPlanParam === 'starter' ||
    initialPlanParam === 'business' ||
    initialPlanParam === 'scale'
      ? initialPlanParam
      : 'business';

  const [selectedPlanId, setSelectedPlanId] =
    useState<PlanOption['id']>(validInitial);
  // Two-step flow: pick a tier first, then reveal bank transfer + receipt upload.
  const [step, setStep] = useState<'plans' | 'payment'>('plans');

  const selectedPlan = PLANS.find((p) => p.id === selectedPlanId) || PLANS[2];


  const selectedPricing = getPlanPricingDetails(selectedPlan);
  const payableAmount = selectedPricing.amount;
  const billingCycle = selectedPricing.cycle;

  const sub = useSubscriptionStatus();
  const currentPlan = PLANS.find((p) => p.id === sub.tier) || PLANS[0];
  const onCurrentPlan = selectedPlanId === sub.tier;
  const isFreeTier = sub.tier === 'free';
  const isExpired = sub.isExpired && !sub.hasAccess ? true : sub.isExpired && sub.isReadOnlyGrace ? false : sub.isExpired;

  // Live countdown derived from the server-backed expiry (trialEndsAt or
  // subscriptionExpiresAt). This is the single source of truth for every
  // tier — it updates when the admin re-assigns a plan, including the 60-day
  // trial reset which writes a fresh trialEndsAt.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1_000);
    return () => clearInterval(id);
  }, []);
  const live = (() => {
    if (!sub.expiresAt) return null;
    const remainingMs = Math.max(0, sub.expiresAt.getTime() - nowMs);
    const totalMs = isFreeTier ? 60 * 24 * 60 * 60 * 1000 : null;
    const daysLeft = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
    const hoursLeft = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutesLeft = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
    const secondsLeft = Math.floor((remainingMs % (60 * 1000)) / 1000);
    const percentRemaining =
      totalMs != null ? Math.max(0, Math.min(100, Math.round((remainingMs / totalMs) * 100))) : 0;
    return { remainingMs, daysLeft, hoursLeft, minutesLeft, secondsLeft, percentRemaining };
  })();
  const statusLabel = sub.formattedCountdown;
  const countdown = live
    ? `${live.daysLeft}d : ${live.hoursLeft}h : ${live.minutesLeft}m : ${live.secondsLeft}s Left`
    : statusLabel;
  const countdownLabel = live ? countdown : statusLabel;
  const percentRemaining = live?.percentRemaining ?? 0;

  // Form fields
  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [businessName, setBusinessName] = useState(
    activeBusiness?.businessName || '',
  );
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [showCustomDetails, setShowCustomDetails] = useState(false);

  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [startingTrial, setStartingTrial] = useState(false);
  const pendingPlan = (user as any)?.pendingPlan as string | null | undefined;
  const hasActiveTrial =
    sub.tier === 'free' &&
    !!user?.trialEndsAt &&
    new Date(user.trialEndsAt).getTime() > Date.now();
  const isPaywalled = !!pendingPlan && pendingPlan !== 'free' && sub.tier === 'free' && !hasActiveTrial;
  const pendingPlanLabel = pendingPlan ? (PLANS.find(p => p.id === pendingPlan)?.name ?? pendingPlan) : '';

  const handleStartTrial = async () => {
    setStartingTrial(true);
    try {
      await api.post('/subscription/start-trial');
      await useAuthStore.getState().fetchMe();
      localStorage.removeItem('signupPlan');
      toast.success('Free trial activated — welcome!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not start trial'));
    } finally {
      setStartingTrial(false);
    }
  };

  // Evict stale signupPlan when server already confirms activation/trial,
  // even if user lands directly on /subscription without visiting Dashboard.
  useEffect(() => {
    if (!user) return;
    const sp = localStorage.getItem('signupPlan');
    if (!sp || sp === 'free') return;
    const tier = canonicalTier(user.subscriptionTier);
    const hasTrial = hasActiveTrial;
    if (tier !== 'free' || hasTrial) localStorage.removeItem('signupPlan');
  }, [user, hasActiveTrial]);

  useEffect(() => {
    if (user?.fullName && !name) setName(user.fullName);
    if (user?.email && !email) setEmail(user.email);
    if (user?.phone && !phone) setPhone(user.phone);
    if (activeBusiness?.businessName && !businessName) {
      setBusinessName(activeBusiness.businessName);
    }
  }, [user, activeBusiness, name, email, phone, businessName]);

  const copyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(BANK_DETAILS.accountNumber);
      setCopied(true);
      toast.success('Zenith Bank account number copied!');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Failed to copy account number');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      if (selected.size > 10 * 1024 * 1024) {
        toast.error('File size must be under 10MB');
        return;
      }
      setFile(selected);
    }
  };

  const handleSubmitProof = async (e: FormEvent) => {
    e.preventDefault();

    if (!file) {
      toast.error('Please select your payment receipt or transfer screenshot');
      return;
    }

    setSubmitting(true);
    try {
      const resolvedName =
        name.trim() || user?.fullName || user?.email?.split('@')[0] || 'Subscriber';
      const resolvedEmail = email.trim() || user?.email || '';
      const resolvedPhone = phone.trim() || user?.phone || '';
      const resolvedBusinessName =
        businessName.trim() || activeBusiness?.businessName || '';

      const formData = new FormData();
      formData.append('name', resolvedName);
      if (resolvedEmail) formData.append('email', resolvedEmail);
      if (resolvedPhone) formData.append('phone', resolvedPhone);
      if (resolvedBusinessName) {
        formData.append('businessName', resolvedBusinessName);
      }
      formData.append(
        'plan',
        `${selectedPlan.name} (${billingCycle.toUpperCase()})`,
      );
      formData.append('amount', payableAmount.toLocaleString());
      if (notes.trim()) {
        formData.append('notes', notes.trim());
      }
      formData.append('file', file, file.name);

      await api.post('/subscription/proof', formData, {
        headers: { 'Content-Type': undefined },
      });

      setSubmitted(true);
      toast.success('Proof of payment received! Sent to subscription@wallx.co');
    } catch (err) {
      toast.error(
        getErrorMessage(
          err,
          'Failed to submit proof. You can also chat on WhatsApp.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=Hello%20WallXERP%20Billing,%20I%20have%20transferred%20₦${payableAmount.toLocaleString()}%20for%20the%20${encodeURIComponent(
    selectedPlan.name,
  )}%20(${billingCycle})%20plan%20to%20Zenith%20Bank%201214382269.%20Email:%20${encodeURIComponent(
    email || name || 'Subscriber',
  )}`;

  // The scroll container is <main> inside AppLayout, not window.
  const scrollMainToTop = () => {
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToPayment = () => {
    setStep('payment');
    scrollMainToTop();
  };

  const goToPlans = () => {
    setStep('plans');
    scrollMainToTop();
  };

  // Non-owner team members see dedicated organization subscription overview
  if (isAuthenticated && user && user.isOwnerAccount === false) {
    return (
      <div
        className={`space-y-5 ${
          !isAuthenticated ? 'mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-10' : ''
        }`}
      >
        <TeamMemberSubscriptionOverview />
      </div>
    );
  }

  return (
    <div
      className={`space-y-5 ${
        !isAuthenticated ? 'mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-10' : ''
      }`}
    >
      {/* ── 0. Current subscription banner ── */}
      <div className='flex flex-col gap-3 rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-start gap-3 min-w-0'>
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
              sub.isPaid
                ? 'bg-primary-600 text-white'
                : sub.hasAccess
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
            }`}
          >
            <Crown className='h-5 w-5' />
          </div>
          <div className='min-w-0'>
            <p className='text-[11px] font-semibold uppercase tracking-wider text-gray-500'>
              Current Subscription
            </p>
            <p className='text-base sm:text-lg font-bold text-gray-900 truncate'>
              {sub.planName}
              <span
                className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  sub.isPaid
                    ? 'bg-emerald-100 text-emerald-800'
                    : sub.hasAccess
                      ? 'bg-gray-100 text-gray-700'
                      : 'bg-amber-100 text-amber-800'
                }`}
              >
                {sub.isPaid ? 'Paid' : sub.hasAccess ? 'Free Trial' : 'Expired'}
              </span>
            </p>
            <p className='text-xs text-gray-600 mt-0.5'>
              {sub.isPaid
                ? sub.expiresAt
                  ? `Active until ${new Date(sub.expiresAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} — ${sub.formattedCountdown}`
                  : 'Active — no expiry'
                : sub.expiresAt
                  ? `Trial ends ${new Date(sub.expiresAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`
                  : statusLabel}
            </p>
          </div>
        </div>
      </div>

      {isPaywalled && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:p-6 shadow-sm">
          <h2 className="text-sm font-bold text-gray-900">You selected {pendingPlanLabel} — choose how to continue</h2>
          <p className="text-xs text-gray-600 mt-1">Start your free trial or pay for {pendingPlanLabel} to get activated by an admin.</p>
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleStartTrial}
              disabled={startingTrial}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm px-6 py-3 transition-colors"
            >
              {startingTrial ? 'Activating…' : 'Start Free Trial (60 days)'}
            </button>
            <button
              type="button"
              onClick={() => { const id = pendingPlan as PlanOption['id']; if (['starter','business','scale'].includes(id)) setSelectedPlanId(id); setStep('payment'); document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm px-6 py-3 transition-colors"
            >
              Pay for {pendingPlanLabel}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── 1. Page Header ── */}
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-center gap-2'>
          <h1 className='text-xl sm:text-2xl font-bold tracking-tight text-gray-900'>
            Subscription & Plans
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isExpired
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {isFreeTier
              ? isExpired
                ? 'Trial Ended'
                : 'Free Trial Active'
              : 'Paid Plan Active'}
          </span>
        </div>

        <div className='flex items-center gap-3'>
          {/* Step indicator — gives a sense of forward motion through the flow */}
          <div className='hidden sm:flex items-center gap-2 text-xs font-semibold text-gray-500'>
            <span
              className={
                step === 'plans' ? 'text-primary-700' : 'text-gray-500'
              }
            >
              1. Plan
            </span>
            <span className='h-px w-4 bg-gray-200' />
            <span
              className={
                step === 'payment' ? 'text-primary-700' : 'text-gray-500'
              }
            >
              2. Payment
            </span>
          </div>
          <a
            href={whatsappUrl}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors shadow-2xs'
          >
            <WhatsAppIcon className='h-3.5 w-3.5 text-emerald-600' />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>

      {/* ── Optional: New Business Setup Banner ── */}
      {isNewBiz && step === 'plans' && (
        <div className='rounded-2xl border border-primary-200/90 bg-primary-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-2xs'>
          <div className='flex items-start sm:items-center gap-3'>
            <div className='h-9 w-9 rounded-full bg-primary-600 text-white flex items-center justify-center shrink-0 shadow-2xs'>
              <Crown className='h-5 w-5' />
            </div>
            <div>
              <p className='text-xs sm:text-sm font-bold text-gray-900'>
                Business created successfully!
              </p>
              <p className='text-xs text-gray-600 mt-0.5'>
                Choose your <strong>{selectedPlan.name}</strong> plan below,
                then transfer to Zenith Bank Plc to activate it — or explore
                your dashboard and pay whenever you are ready.
              </p>
            </div>
          </div>
          <Link
            to='/dashboard'
            className='inline-flex items-center justify-center px-4 py-2 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition-colors shrink-0 shadow-2xs'
          >
            <span>Skip for now, Go to Dashboard →</span>
          </Link>
        </div>
      )}

      {/* ── Step 1: Choose a plan tier ── */}
      {step === 'plans' ? (
        <SubscriptionPlansStep
          selectedPlanId={selectedPlanId}
          onSelectPlan={setSelectedPlanId}
          onGoToPayment={goToPayment}
          currentPlan={currentPlan}
          subTier={sub.tier}
          subPlanName={sub.planName}
          subHasAccess={sub.hasAccess}
          isFreeTier={isFreeTier}
          isExpired={isExpired}
          countdownLabel={countdownLabel}
          percentRemaining={percentRemaining}
        />
      ) : (
        <SubscriptionPaymentStep
          onCurrentPlan={onCurrentPlan}
          subPlanName={sub.planName}
          selectedPlan={selectedPlan}
          selectedPricing={selectedPricing}
          payableAmount={payableAmount}
          copied={copied}
          onCopyAccountNumber={copyAccountNumber}
          onGoToPlans={goToPlans}
          whatsappUrl={whatsappUrl}
          submitted={submitted}
          onResetSubmitted={() => {
            setSubmitted(false);
            setFile(null);
          }}
          onSubmitProof={handleSubmitProof}
          submitting={submitting}
          file={file}
          onFileChange={handleFileChange}
          notes={notes}
          onNotesChange={setNotes}
          name={name}
          onNameChange={setName}
          email={email}
          onEmailChange={setEmail}
          phone={phone}
          onPhoneChange={setPhone}
          businessName={businessName}
          onBusinessNameChange={setBusinessName}
          showCustomDetails={showCustomDetails}
          onToggleCustomDetails={() => setShowCustomDetails((v) => !v)}
          userFallbackName={user?.fullName}
          userEmail={user?.email}
          userPhone={user?.phone}
          activeBusinessName={activeBusiness?.businessName}
        />
      )}
    </div>
  );
}
