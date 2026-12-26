import { useState, useEffect, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuthStore } from "@/stores/auth.store.ts";
import Button from "@/components/ui/Button.tsx";
import Input from "@/components/ui/Input.tsx";
import PhoneInput from "@/components/ui/PhoneInput.tsx";
import TermsAndIndemnityModal from "@/components/legal/TermsAndIndemnityModal.tsx";
import { SUPPORTED_COUNTRIES, countryByCode, flagEmojiFor, isSupportedCountry } from "@/lib/countries.ts";
import toast from "react-hot-toast";
import { Eye, EyeOff, ArrowRight, Check, X, Crown } from "lucide-react";

function PasswordRule({ met, label }: { met: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      {met ? (
        <Check className="h-4 w-4 text-green-500" strokeWidth={2.5} />
      ) : (
        <X className="h-4 w-4 text-gray-300" strokeWidth={2.5} />
      )}
      <span
        className={`text-xs font-body ${met ? "text-green-600" : "text-gray-400"}`}
      >
        {label}
      </span>
    </div>
  );
}

const PLAN_DETAILS: Record<
  string,
  {
    name: string;
    price: string;
    period: string;
    term: string;
    badge?: string;
    highlight: string;
  }
> = {
  free: {
    name: "60-days FREE Trial (Freemiums)",
    price: "₦0",
    period: "for 60 days",
    term: "60-Day Free Trial",
    badge: "60-Day Free Trial Account",
    highlight:
      "Every feature unlocked for 60 days. No credit card required.",
  },
  starter: {
    name: "Monthly PLAN (Starter)",
    price: "₦5,000",
    period: "/month",
    term: "Monthly Plan",
    highlight: "Up to 3 team members • Manage up to 2 businesses",
  },
  business: {
    name: "Quarterly (Business)",
    price: "₦12,000",
    period: "/quarter",
    term: "Quarterly Plan",
    badge: "Saving ₦3,000",
    highlight: "Up to 10 team members • Customer Credit (BNPL)",
  },
  scale: {
    name: "Annual (Scale-Up)",
    price: "₦45,000",
    period: "/year",
    term: "Annual Plan",
    badge: "Saving ₦15,000",
    highlight: "Unlimited team members • Bulk invoicing & triggers",
  },
};

export default function Register() {
  const [searchParams] = useSearchParams();
  const rawPlan = searchParams.get("plan")?.toLowerCase();
  const srcParam = searchParams.get("src");
  const roleParam = searchParams.get("role");
  const nextParam = searchParams.get("next");
  const isExplicitReviewerRole = roleParam === "reviewer";
  const initialPlan = ["starter", "business", "scale", "free"].includes(
    rawPlan || "",
  )
    ? rawPlan!
    : localStorage.getItem("signupPlan") || "free";

  const [selectedPlan, setSelectedPlan] = useState<string>(initialPlan);

  useEffect(() => {
    if (rawPlan && ["starter", "business", "scale", "free"].includes(rawPlan)) {
      setSelectedPlan(rawPlan);
      localStorage.setItem("signupPlan", rawPlan);
    } else if (!localStorage.getItem("signupPlan")) {
      localStorage.setItem("signupPlan", "free");
    }
  }, [rawPlan]);

  const countryParam = searchParams.get("country");
const [countryCode, setCountryCode] = useState(isSupportedCountry(countryParam) ? countryParam.toUpperCase() : "NG");
const selectedCountry = countryByCode(countryCode);
const [fullName, setFullName] = useState("");
  const [fullNameError, setFullNameError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [localDigits, setLocalDigits] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();

  const rules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
  };
  const allMet = Object.values(rules).every(Boolean);
  const passwordTouched = password.length > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (localDigits.length > 0 && localDigits.length < selectedCountry.nsnLength) {
      setPhoneError(
        "Please enter all 10 digits of your mobile number (e.g. 803 123 4567)",
      );
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (!allMet) {
      toast.error("Password does not meet requirements");
      return;
    }
    if (!acceptedTerms) {
      toast.error(
        "Please accept the Terms of Service & Tax Indemnity Agreement to continue",
      );
      return;
    }

    const trimmedName = fullName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setFullNameError("Please enter your full name (at least 2 characters)");
      toast.error("Please enter your full name (at least 2 characters)");
      return;
    }
    if (trimmedName.length > 100) {
      setFullNameError("Name cannot exceed 100 characters");
      toast.error("Name cannot exceed 100 characters");
      return;
    }

    setIsLoading(true);
    try {
      const acquisitionSource =
        srcParam === "marketplace" ? "marketplace" : undefined;
      const role = isExplicitReviewerRole ? "reviewer" : undefined;
      const result = await register(
        email,
        phone,
        password,
        selectedPlan,
        acquisitionSource,
        acceptedTerms,
        trimmedName,
        countryCode,
        role,
      );
      const userEmail = result.email || email;
      sessionStorage.setItem("pendingVerificationEmail", userEmail);
      // Trial clock is now purely backend-driven (User.trialEndsAt set on
      // admin Save Plan Changes / startFreeTrial). No wallx_trial_started_at.
      toast.success("Account created successfully!");

      // Navigate directly to email verification
      navigate(`/verify-email-pending?email=${encodeURIComponent(userEmail)}`, {
        state: { email: userEmail },
      });
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { error?: { message?: string } } } })
          ?.response?.data?.error?.message || "Registration failed";
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">
          Create your account
        </h2>
        {isExplicitReviewerRole && (
          <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            Marketplace Reviewer Account — rate &amp; review verified products
          </p>
        )}

        {/* Selected Plan Display & Interactive Selector */}
        {(() => {
          const currentPlan = PLAN_DETAILS[selectedPlan] || PLAN_DETAILS.free;
          const isFree = selectedPlan === "free";
          return (
            <div className="mt-4">
              {isFree ? (
                <div className="relative overflow-hidden rounded-2xl border border-white/10 p-4 sm:p-5 text-white shadow-xl shadow-primary-950/25 ring-1 ring-white/10" style={{ background: "linear-gradient(120deg, #7c3aed 0%, #31117f 55%, #230e49 100%)" }}>
                  <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
                  <div className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
                  <div className="relative flex items-start justify-between gap-4 sm:items-center">
                    <div className="flex items-start gap-3 sm:items-center">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30 backdrop-blur">
                        <Crown
                          className="h-5 w-5 text-amber-300"
                          strokeWidth={2.5}
                        />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-extrabold tracking-tight">
                            {currentPlan.name}
                          </span>
                          <span className="rounded-full border border-amber-300/40 bg-amber-300/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 backdrop-blur">
                            60-Day Free Trial Account
                          </span>
                        </div>
                        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-purple-100/90">
                          {currentPlan.highlight}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-2xl font-extrabold leading-none tabular-nums">
                        ₦0
                      </span>
                      <span className="mt-1 block text-[10px] leading-tight text-purple-200/80">
                        for 60 days
                      </span>
                    </div>
                  </div>
                  <div className="relative mt-3 flex items-center gap-2 text-[11px] text-purple-100/85">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_2px_rgba(110,231,183,0.6)]" />
                    No credit card required — full access from day one
                  </div>
                </div>
              ) : (
                <div className="p-3.5 sm:p-4 rounded-xl bg-primary-50/80 border border-primary-200/90 text-xs shadow-xs">
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <div className="flex items-start sm:items-center gap-2.5">
                      <Crown className="h-4 w-4 text-primary-600 shrink-0 mt-0.5 sm:mt-0" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-gray-900 text-sm">
                            {currentPlan.name}
                          </span>
                          {currentPlan.badge && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                              {currentPlan.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                          {currentPlan.highlight}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-extrabold text-primary-700 text-base tabular-nums">
                        {currentPlan.price}
                      </span>
                      <span className="text-[10px] text-gray-500 block leading-tight">
                        {currentPlan.period}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          label="Full name"
          type="text"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (fullNameError) setFullNameError(null);
          }}
          placeholder="e.g. Amaka Obi"
          required
          error={fullNameError ?? undefined}
          autoComplete="name"
        />

        <Input
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />

        <div>
          <label htmlFor="country-picker" className="block text-sm font-medium text-gray-700 mb-1">Country</label>
          <select id="country-picker" value={countryCode} onChange={(e)=>{setCountryCode(e.target.value);setPhone("");setLocalDigits("");setPhoneError(null);}} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-[15px] focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500">
            {SUPPORTED_COUNTRIES.map(c=><option key={c.code} value={c.code}>{flagEmojiFor(c.code)} {c.name} ({c.dialCode}) · {c.currency}{c.taxFilingSupported?"":" · Tax filing coming soon"}</option>)}
          </select>
        </div>

        <PhoneInput
          label="Phone number"
          value={phone}
          countryCode={countryCode}
          dialCode={selectedCountry.dialCode}
          flagKey={selectedCountry.flagKey}
          nsnLength={selectedCountry.nsnLength}
          countryName={selectedCountry.name}
          onChange={(fullE164, digits) => {
            setPhone(fullE164);
            setLocalDigits(digits);
            if (digits.length > 0 && digits.length < selectedCountry.nsnLength) {
              setPhoneError(`Please enter all ${selectedCountry.nsnLength} digits`);
            } else {
              setPhoneError(null);
            }
          }}
          error={phoneError}
          helperText={`Enter ${selectedCountry.nsnLength} digits. Saved as ${selectedCountry.dialCode}... (${selectedCountry.name})`}
        />

        <div>
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" strokeWidth={2.5} />
              ) : (
                <Eye className="h-5 w-5" strokeWidth={2.5} />
              )}
            </button>
          </div>

          {/* Password strength rules */}
          {passwordTouched && (
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
              <PasswordRule met={rules.length} label="8+ characters" />
              <PasswordRule met={rules.uppercase} label="Uppercase letter" />
              <PasswordRule met={rules.lowercase} label="Lowercase letter" />
              <PasswordRule met={rules.number} label="Number" />
            </div>
          )}
        </div>

        <div className="relative">
          <Input
            label="Confirm password"
            type={showConfirm ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat your password"
            required
            error={
              confirmPassword.length > 0 && password !== confirmPassword
                ? "Passwords do not match"
                : undefined
            }
          />
          <button
            type="button"
            onClick={() => setShowConfirm(!showConfirm)}
            className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600 transition-colors"
            tabIndex={-1}
          >
            {showConfirm ? (
              <EyeOff className="h-5 w-5" strokeWidth={2.5} />
            ) : (
              <Eye className="h-5 w-5" strokeWidth={2.5} />
            )}
          </button>
        </div>

        {/* Terms of Service & Tax Indemnity Checkbox */}
        <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 transition-colors hover:bg-gray-50">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              id="accepted-terms-checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 cursor-pointer shrink-0"
              required
            />
            <span className="text-xs text-gray-600 leading-relaxed font-body">
              I agree to WallX&apos;s{" "}
              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                className="font-bold text-purple-700 underline hover:text-purple-900 transition-colors inline cursor-pointer"
              >
                Terms of Service &amp; Tax Indemnity Agreement
              </button>{" "}
              and confirm that all financial and tax data entered will be
              accurate under Nigerian law.
            </span>
          </label>
        </div>

        <Button
          type="submit"
          isLoading={isLoading}
          className="w-full py-3 text-[15px] rounded-full"
        >
          Create account
          {!isLoading && (
            <ArrowRight className="h-4.5 w-4.5 ml-2" strokeWidth={2.5} />
          )}
        </Button>
      </form>

      <TermsAndIndemnityModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        onAccept={() => setAcceptedTerms(true)}
      />

      <div className="mt-8 border-t border-gray-100 pt-6">
        <p className="text-center font-body text-[15px] text-gray-500">
          Already have an account?{" "}
          <Link
            to={
              nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
                ? `/login?next=${encodeURIComponent(nextParam)}`
                : "/login"
            }
            className="font-semibold text-primary-600 hover:text-primary-500 transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
