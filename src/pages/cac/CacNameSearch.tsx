import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  ShieldAlert,
  XCircle,
} from 'lucide-react';

import Button from '@/components/ui/Button.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { formatNgn } from '@/lib/format.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import { CacAvailabilityStudio } from '@/components/cac/CacAvailabilityStudio.tsx';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import {
  CAC_LINE_OF_BUSINESS_OPTIONS,
  CAC_NAME_GUIDE_EXAMPLES,
  CAC_NAME_GUIDE_RULES,
  evaluateClientNamePrecheck,
  saveSelectedLineOfBusinessCategory,
} from '@/components/cac/cacData.ts';
import {
  hasQualifier,
  validateProposedBusinessName,
  validateQualifierPresence,
} from '@/components/cac/cacValidation.ts';

const OPTION_LABELS = ['First choice', 'Second choice', 'Third choice'] as const;
const OPTION_PLACEHOLDERS = [
  'e.g. Kolawole Fresh Foods Enterprises',
  'A clearly different second idea (optional)',
  'A third fallback — optional',
] as const;

function toTitleCaseIfAllCaps(value: string): string {
  const trimmed = value.trim();
  const letters = trimmed.replace(/[^A-Za-z]/g, '');
  if (letters.length < 3 || letters !== letters.toUpperCase()) {
    return trimmed;
  }
  return trimmed
    .toLowerCase()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function liveNameIssue(name: string): { tone: 'ok' | 'warn' | 'block'; message: string } | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const formatIssue = validateProposedBusinessName(trimmed);
  if (formatIssue) return { tone: 'block', message: formatIssue.message };
  const hints = evaluateClientNamePrecheck(trimmed);
  const blocker = hints.find((issue) => issue.severity === 'blocker');
  if (blocker) return { tone: 'block', message: blocker.message };
  if (hints.length > 0) return { tone: 'warn', message: hints[0].message };
  return { tone: 'ok', message: 'Looks clear — no restricted words detected.' };
}

/**
 * Stage 1 of CAC registration: collect 1-3 preferred business names, run an optional live
 * line-of-business availability check, and proceed straight to Company & Ownership Info.
 */
export default function CacNameSearch() {
  const navigate = useNavigate();

  const config = useCacStore((s) => s.config);
  const createApplication = useCacStore((s) => s.createApplication);
  const searchResult = useCacStore((s) => s.searchResult);
  const searchLoading = useCacStore((s) => s.searchLoading);
  const searchError = useCacStore((s) => s.searchError);
  const searchName = useCacStore((s) => s.searchName);
  const clearSearch = useCacStore((s) => s.clearSearch);
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);

  const [names, setNames] = useState<[string, string, string]>(['', '', '']);
  const [lineOfBusiness, setLineOfBusiness] = useState('');
  const [lineOfBusinessError, setLineOfBusinessError] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  const feeAmount = config?.feeAmount ?? 35000;
  const filledNames = names.map((n) => n.trim()).filter(Boolean);
  const anyNameHasQualifier = filledNames.some((n) => hasQualifier(n));

  function setNameAt(index: number, value: string): void {
    setNames((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
    if (index === 0) {
      clearSearch();
      setLineOfBusinessError(null);
    }
  }

  function focusAvailabilitySection(): void {
    const studioEl = document.getElementById('cac-availability-studio');
    studioEl?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    const target = lineOfBusiness.trim()
      ? document.querySelector<HTMLElement>('[data-testid="cac-check-availability-btn"]')
      : document.getElementById('cac-search-line-of-business');
    target?.focus();
  }

  async function handleCheckAvailability(): Promise<void> {
    const primary = names[0].trim();
    if (primary.length < 2) {
      document.getElementById('cac-name-option-1')?.focus();
      return;
    }
    if (!lineOfBusiness.trim()) {
      setLineOfBusinessError('Select a line of business so CAC can check this name.');
      document.getElementById('cac-search-line-of-business')?.focus();
      return;
    }
    setLineOfBusinessError(null);
    try {
      await searchName(primary, lineOfBusiness);
    } catch {
      // Store records searchError; card renders non-blocking degraded state.
    }
  }

  function handleUseSuggestion(suggestion: string): void {
    const formatted = toTitleCaseIfAllCaps(suggestion);
    setNameAt(0, formatted);
    setFormError(null);
  }

  async function handleRegisterSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setFormError(null);

    if (filledNames.length < 2) {
      setFormError('Enter at least 2 business name options to continue.');
      return;
    }
    for (const name of filledNames) {
      const nameErr = validateProposedBusinessName(name);
      if (nameErr) {
        setFormError(nameErr.message);
        return;
      }
    }
    const qualifierErr = validateQualifierPresence(filledNames);
    if (qualifierErr) {
      setFormError(qualifierErr.message);
      return;
    }

    setRegistering(true);
    try {
      const checkout = await createApplication({
        proposedName: filledNames[0],
        alternateName: filledNames[1] || undefined,
        alternateName2: filledNames[2] || undefined,
        businessId: activeBusiness?.id ?? null,
      });
      if (lineOfBusiness.trim()) {
        const matchedOpt = CAC_LINE_OF_BUSINESS_OPTIONS.find(
          (opt) => opt.value === lineOfBusiness,
        );
        saveSelectedLineOfBusinessCategory(
          checkout.application.id,
          matchedOpt?.label || lineOfBusiness,
        );
      }
      navigate(`/cac/info/${checkout.application.id}`);
    } catch (err: unknown) {
      setFormError(
        getErrorMessage(err, 'Could not register this name right now. Please try again.'),
      );
    } finally {
      setRegistering(false);
    }
  }

  return (
    <div className="type-brand space-y-6">
      <CacDossierHeader
        currentStage={1}
        title="Register Your Business Name"
        subtitle="Enter up to 3 name options, run an optional live CAC check with your line of business, then complete your form before paying."
      />

      <form
        noValidate
        onSubmit={(e) => void handleRegisterSubmit(e)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
      >
        <div className="space-y-5 lg:col-span-6">
          <section
            aria-label="How to choose a name CAC will approve"
            className="overflow-hidden rounded-2xl border border-primary-100 bg-primary-50/45"
          >
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              aria-expanded={guideOpen}
              aria-controls="cac-name-guide"
              className="flex min-h-[44px] w-full items-center justify-between gap-2 px-5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <span className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 shrink-0 text-primary-700" aria-hidden="true" />
                <span className="font-heading text-[13px] font-semibold text-ink">
                  How to choose a name CAC will approve
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                  guideOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {guideOpen && (
              <div
                id="cac-name-guide"
                className="space-y-4 border-t border-primary-100 px-5 pt-3.5 pb-4"
              >
                <ol className="space-y-2.5">
                  {CAC_NAME_GUIDE_RULES.map((rule, idx) => (
                    <li key={rule.id} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-600/15 font-heading text-[11px] font-bold text-primary-800"
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink">{rule.rule}</p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-muted">
                          {rule.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="rounded-xl border border-primary-100 bg-white">
                  <p className="border-b border-hairline px-3 py-2 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                    Weak vs. better (examples)
                  </p>
                  <ul className="divide-y divide-hairline">
                    {CAC_NAME_GUIDE_EXAMPLES.map((example) => (
                      <li
                        key={example.weak}
                        className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 text-[11.5px]"
                      >
                        <span className="text-ink-subtle line-through decoration-danger-400/60">
                          {example.weak}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                        <span className="font-medium text-emerald-800">{example.better}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>

          <section
            aria-label="Enter up to 3 business name choices"
            className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary-700">
                  Step 1A · Your Business Name Options
                </p>
                <h2 className="mt-0.5 font-heading text-sm font-semibold text-ink sm:text-base">
                  Up to 3 choices, in order of preference
                </h2>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-ink-muted">
              Only your first choice is checked and registered as primary; choices 2 and 3 act as
              fallbacks if CAC needs an alternative.
            </p>

            <div className="space-y-2.5">
              {names.map((name, idx) => {
                const issue = liveNameIssue(name);
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3 transition-colors ${
                      issue?.tone === 'block'
                        ? 'border-danger-200 bg-danger-50/40'
                        : issue?.tone === 'warn'
                          ? 'border-warning-200 bg-warning-50/30'
                          : idx === 0
                            ? 'border-primary-200 bg-primary-50/20'
                            : 'border-hairline bg-canvas/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-heading text-[12px] font-bold ${
                          idx === 0
                            ? 'bg-primary-700 text-white'
                            : 'bg-ink/10 text-ink'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <label htmlFor={`cac-name-option-${idx + 1}`} className="sr-only">
                        {OPTION_LABELS[idx]}
                      </label>
                      <input
                        id={`cac-name-option-${idx + 1}`}
                        name={`nameOption${idx + 1}`}
                        type="text"
                        value={name}
                        onChange={(e) => setNameAt(idx, e.target.value)}
                        placeholder={OPTION_PLACEHOLDERS[idx]}
                        required={idx === 0}
                        className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 text-sm text-ink placeholder:text-ink-subtle focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                      />
                      {issue && (
                        <span className="shrink-0" title={issue.message}>
                          {issue.tone === 'ok' ? (
                            <CheckCircle2
                              className="h-4 w-4 text-emerald-600"
                              aria-hidden="true"
                            />
                          ) : issue.tone === 'warn' ? (
                            <AlertTriangle
                              className="h-4 w-4 text-warning-600"
                              aria-hidden="true"
                            />
                          ) : (
                            <XCircle className="h-4 w-4 text-danger-600" aria-hidden="true" />
                          )}
                        </span>
                      )}
                    </div>
                    {issue && issue.tone !== 'ok' && (
                      <p
                        role={idx === 0 ? 'status' : undefined}
                        className="mt-1.5 pl-9 text-[11.5px] leading-relaxed text-ink-muted"
                      >
                        <ShieldAlert
                          className={`mr-1 inline h-3 w-3 align-[-2px] ${
                            issue.tone === 'block' ? 'text-danger-600' : 'text-warning-600'
                          }`}
                          aria-hidden="true"
                        />
                        {issue.message}
                      </p>
                    )}
                  </div>
                );
              })}

              {filledNames.length > 0 && !anyNameHasQualifier && (
                <p
                  data-testid="cac-qualifier-hint"
                  className="rounded-lg border border-warning-200 bg-warning-50/60 px-3 py-2 text-[11.5px] leading-relaxed text-warning-900"
                >
                  End at least one name with a qualifier like{' '}
                  <strong className="font-medium">Enterprises</strong>,{' '}
                  <strong className="font-medium">Ventures</strong>,{' '}
                  <strong className="font-medium">Trading</strong>, or{' '}
                  <strong className="font-medium">Services</strong>.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3.5">
              <p className="text-[11.5px] text-ink-muted">
                Done typing your names? Verify availability next.
              </p>
              <button
                type="button"
                data-testid="cac-goto-availability-btn"
                onClick={focusAvailabilitySection}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-4 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <span>Check Name Availability</span>
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>

        <div className="space-y-5 lg:col-span-6">
          <CacAvailabilityStudio
            primaryName={names[0]}
            lineOfBusiness={lineOfBusiness}
            lineOfBusinessError={lineOfBusinessError}
            lineOfBusinessOptions={CAC_LINE_OF_BUSINESS_OPTIONS}
            searchResult={searchResult}
            searchLoading={searchLoading}
            searchError={searchError}
            onLineOfBusinessChange={(val) => {
              setLineOfBusiness(val);
              setLineOfBusinessError(null);
            }}
            onCheckAvailability={() => void handleCheckAvailability()}
            onUseSuggestion={handleUseSuggestion}
          />

          <section
            aria-label="What happens next"
            className="space-y-4 rounded-2xl border border-[#e3dfd4] bg-[#fdfcf9] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3dfd4] pb-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-emerald-800">
                  Step 1C · Reserve &amp; Start Application
                </p>
                <h2 className="mt-0.5 font-heading text-sm font-semibold text-ink">
                  Finish your full form before paying
                </h2>
              </div>
            </div>

            <ul className="space-y-2.5 text-xs leading-relaxed text-ink-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-medium text-ink">1. Company &amp; ownership info:</strong>{' '}
                  Pick Sole Proprietorship or Partnership (2+ partners) and what your business
                  does.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-medium text-ink">2. Owner details &amp; 3 uploads:</strong>{' '}
                  Add proprietor/partner details and attach your NIN slip, passport photo, and
                  signature first.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-medium text-ink">3. Pay only at the final step:</strong>{' '}
                  Confirm the all-in fee below right before submitting your completed dossier to our
                  CAC specialist.
                </span>
              </li>
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/65">
                  All-in registration fee (paid last)
                </p>
                <p className="mt-0.5 text-[11.5px] text-white/65">
                  Covers name filing, certificate &amp; status report
                </p>
              </div>
              <p className="font-heading text-[24px] font-semibold leading-tight tabular-nums tracking-[-0.02em]">
                {formatNgn(feeAmount)}
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-xs font-medium text-danger-800"
              >
                {formError}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              subscriptionExempt
              isLoading={registering}
              data-testid="cac-search-submit"
              className="min-h-[46px] w-full rounded-full text-sm font-semibold"
            >
              <span>
                {registering ? 'Saving your name choices…' : 'Register Business Name & Continue'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </section>
        </div>
      </form>
    </div>
  );
}
