import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
 AlertTriangle,
 ArrowRight,
 CheckCircle2,
 ChevronDown,
 Info,
 Lightbulb,
 Search,
 ShieldAlert,
 Sparkles,
 XCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { formatNgn } from '@/lib/format.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import {
 CAC_NAME_GUIDE_EXAMPLES,
 CAC_NAME_GUIDE_RULES,
 evaluateClientNamePrecheck,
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
 const [guideOpen, setGuideOpen] = useState(true);
 const [formError, setFormError] = useState<string | null>(null);
 const [registering, setRegistering] = useState(false);

 const feeAmount = config?.feeAmount ?? 35000;

 const filledNames = names.map((n) => n.trim()).filter(Boolean);
 const anyNameHasQualifier = filledNames.some((n) => hasQualifier(n));

 function setNameAt(index: number, value: string) {
 setNames((prev) => {
 const next: [string, string, string] = [...prev];
 next[index] = value;
 return next;
 });
 if (index === 0) {
 clearSearch();
 }
 }

 async function handleCheckAvailability() {
 const primary = names[0].trim();
 if (primary.length < 2) return;
 try {
 await searchName(primary);
 } catch {
 // Store records searchError; card renders non-blocking degraded state.
 }
 }

 function handleUseSuggestion(suggestion: string) {
 const formatted = toTitleCaseIfAllCaps(suggestion);
 setNameAt(0, formatted);
 setFormError(null);
 }

 async function handleRegisterSubmit(e: React.FormEvent) {
 e.preventDefault();
 setFormError(null);

 if (filledNames.length === 0) {
 setFormError('Enter your first-choice business name to continue.');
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
 navigate(`/cac/info/${checkout.application.id}`);
 } catch (err: unknown) {
 setFormError(getErrorMessage(err, 'Could not register this name right now. Please try again.'));
 } finally {
 setRegistering(false);
 }
 }

 return (
 <div className="type-brand">
 <CacDossierHeader
 currentStage={1}
 title="Register Your Business Name"
 subtitle="Optional instant availability check, then register up to 3 name choices. Our specialist confirms your name against CAC records manually."
 />

 <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
 <form
 onSubmit={(e) => void handleRegisterSubmit(e)}
 className="space-y-5 rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-5"
 >
 <div className="overflow-hidden rounded-xl border border-hairline bg-canvas/50">
 <button
 type="button"
 onClick={() => setGuideOpen((v) => !v)}
 aria-expanded={guideOpen}
 aria-controls="cac-name-guide"
 className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
 >
 <span className="flex items-center gap-2">
 <Lightbulb className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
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
 <div id="cac-name-guide" className="space-y-4 border-t border-hairline px-4 pt-3 pb-4">
 <ol className="space-y-2.5">
 {CAC_NAME_GUIDE_RULES.map((rule, idx) => (
 <li key={rule.id} className="flex items-start gap-2.5">
 <span
 aria-hidden="true"
 className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-600/10 font-heading text-[11px] font-bold text-primary-700"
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

 <div className="rounded-lg border border-hairline bg-white">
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
 <ArrowRight
 className="h-3.5 w-3.5 text-ink-subtle"
 aria-hidden="true"
 />
 <span className="font-medium text-emerald-800">{example.better}</span>
 </li>
 ))}
 </ul>
 </div>
 </div>
 )}
 </div>

 <div className="space-y-1">
 <h2 className="font-heading text-sm font-semibold text-ink">
 Your name options — up to 3, in order of preference
 </h2>
 <p className="text-xs text-ink-muted">
 Only the first choice is registered as your primary name; the others are kept as backups.
 </p>
 </div>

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
 : 'border-hairline bg-white'
 }`}
 >
 <div className="flex items-center gap-2.5">
 <span
 aria-hidden="true"
 className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink font-heading text-[12px] font-bold text-white"
 >
 {idx + 1}
 </span>
 <label
 htmlFor={`cac-name-option-${idx + 1}`}
 className="sr-only"
 >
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
 <span
 className="shrink-0"
 title={issue.message}
 >
 {issue.tone === 'ok' ? (
 <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
 ) : issue.tone === 'warn' ? (
 <AlertTriangle className="h-4 w-4 text-warning-600" aria-hidden="true" />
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
 End at least one name with a qualifier like <strong className="font-medium">Enterprises</strong>, <strong className="font-medium">Ventures</strong>, <strong className="font-medium">Trading</strong>, or <strong className="font-medium">Services</strong>.
 </p>
 )}
 </div>

 {formError && (
 <div
 role="alert"
 className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-800"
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
 className="min-h-[44px] w-full rounded-full text-sm font-medium"
 >
 <span>
 {registering ? 'Registering your name…' : 'Register Business Name & Continue'}
 </span>
 <ArrowRight className="h-4 w-4" aria-hidden="true" />
 </Button>
 </form>

 <div className="space-y-6 lg:col-span-7">
 <section
 aria-label="Check name availability"
 data-testid="cac-availability-card"
 className="space-y-4 rounded-2xl border border-hairline bg-white p-5 sm:p-6"
 >
 <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
 <div className="flex items-center gap-2">
 <Search className="h-4 w-4 text-primary-600" aria-hidden="true" />
 <h2 className="font-heading text-sm font-semibold text-ink">
 Check name availability
 </h2>
 </div>
 <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
 Optional
 </span>
 </div>

 <p className="text-xs leading-relaxed text-ink-muted">
 Preview whether your first-choice name is clear before paying. You can skip this or continue even if the check is unavailable.
 </p>

 <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-canvas/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
 <p className="min-w-0 break-words text-xs text-ink-muted">
 {names[0].trim().length >= 2 ? (
 <>
 Checking:{' '}
 <strong className="font-semibold text-ink">{names[0].trim()}</strong>
 </>
 ) : (
 'Enter your first-choice name on the left to run an optional check.'
 )}
 </p>
 <Button
 type="button"
 variant="secondary"
 size="md"
 subscriptionExempt
 isLoading={searchLoading}
 disabled={names[0].trim().length < 2 || searchLoading}
 data-testid="cac-check-availability-btn"
 onClick={() => void handleCheckAvailability()}
 className="min-h-[44px] w-full shrink-0 rounded-full px-5 text-xs font-medium sm:w-auto"
 >
 {searchLoading
 ? 'Checking…'
 : searchResult || searchError
 ? 'Re-check availability'
 : 'Check availability'}
 </Button>
 </div>

 {!searchLoading && (searchResult?.degraded || Boolean(searchError)) && (
 <div
 data-testid="cac-availability-degraded"
 role="status"
 className="space-y-2 rounded-xl border border-hairline-strong bg-canvas/80 p-4 text-xs text-ink-muted"
 >
 <div className="flex items-start gap-2.5">
 <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
 <div className="min-w-0 space-y-1">
 <p className="font-semibold text-ink">
 Live check unavailable right now
 </p>
 <p className="leading-relaxed">
 {searchResult?.degradedMessage ||
 "We couldn't reach the CAC registry right now. Don't worry — our specialist verifies your name manually before filing. Continue registering whenever ready."}
 </p>
 </div>
 </div>
 {searchResult && searchResult.complianceIssues.length > 0 && (
 <ul className="space-y-1 border-t border-hairline pt-2 text-[11.5px]">
 {searchResult.complianceIssues.map((issue) => (
 <li key={`${issue.code}-${issue.term}`} className="flex items-start gap-1.5">
 <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-600" aria-hidden="true" />
 <span>{issue.message}</span>
 </li>
 ))}
 </ul>
 )}
 </div>
 )}

 {!searchLoading && searchResult && !searchResult.degraded && !searchError && (
 <div data-testid="cac-availability-result" className="space-y-3">
 <div
 className={`flex flex-wrap items-start justify-between gap-2 rounded-xl border p-3.5 text-xs ${
 searchResult.verdict === 'unavailable'
 ? 'border-danger-200 bg-danger-50/70 text-danger-950'
 : searchResult.verdict === 'caution'
 ? 'border-warning-200 bg-warning-50/70 text-warning-950'
 : 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
 }`}
 >
 <div className="flex min-w-0 items-start gap-2">
 {searchResult.verdict === 'unavailable' ? (
 <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" aria-hidden="true" />
 ) : searchResult.verdict === 'caution' ? (
 <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" aria-hidden="true" />
 ) : (
 <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
 )}
 <div className="min-w-0">
 <p className="font-semibold">
 {searchResult.verdict === 'unavailable'
 ? 'Conflict or restriction found'
 : searchResult.verdict === 'caution'
 ? 'May need examiner review'
 : searchResult.matches.length > 0
 ? 'Name is unique — check similar names below'
 : 'Name looks clear'}
 </p>
 <p className="mt-0.5 text-[11.5px] opacity-85">
 {searchResult.verdict === 'unavailable'
 ? 'Try adjusting the name or adding a distinctive word before submitting.'
 : 'Our specialist still verifies your final selection manually before filing.'}
 </p>
 </div>
 </div>
 <span className="shrink-0 rounded-full bg-white/80 px-2.5 py-0.5 text-[10.5px] font-medium text-ink-muted">
 {searchResult.source === 'cac_api' ? 'Live CAC check' : 'Local screening'}
 </span>
 </div>

 {searchResult.matches.length > 0 && (
 <div className="space-y-2 rounded-xl border border-hairline bg-canvas/40 p-3.5 text-xs">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <p className="min-w-0 break-words font-medium text-ink">
 Closest match: {searchResult.matches[0].name}
 </p>
 <div className="flex flex-wrap items-center gap-1.5">
 {searchResult.matches[0].similarityScore > 0 && (
 <span className="rounded-full border border-hairline bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-ink-muted">
 {searchResult.matches[0].similarityScore}% similar
 </span>
 )}
 {searchResult.matches[0].rcNumber && (
 <span className="rounded-full border border-hairline bg-white px-2 py-0.5 font-mono text-[11px] tabular-nums text-ink-muted">
 {searchResult.matches[0].rcNumber}
 </span>
 )}
 </div>
 </div>
 <p className="text-[11.5px] text-ink-muted">{searchResult.matches[0].reason}</p>

 <div className="flex flex-wrap gap-1.5 pt-1" data-testid="cac-similar-names-chips">
 {searchResult.matches.map((match) => (
 <span
 key={match.name}
 className="inline-flex max-w-full items-center gap-1.5 break-words rounded-full border border-hairline bg-white px-2.5 py-1 text-[11px] text-ink"
 >
 <span className="truncate">{match.name}</span>
 {match.rcNumber && (
 <span className="shrink-0 font-mono text-[10px] text-ink-subtle">
 {match.rcNumber}
 </span>
 )}
 </span>
 ))}
 </div>
 </div>
 )}

 {searchResult.complianceIssues.length > 0 && (
 <ul className="space-y-1.5 rounded-xl border border-warning-200 bg-warning-50/40 p-3 text-[11.5px] text-ink-muted">
 {searchResult.complianceIssues.map((issue) => (
 <li key={`${issue.code}-${issue.term}`} className="flex items-start gap-2">
 <ShieldAlert
 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
 issue.severity === 'blocker' ? 'text-danger-600' : 'text-warning-600'
 }`}
 aria-hidden="true"
 />
 <span>{issue.message}</span>
 </li>
 ))}
 </ul>
 )}

 {searchResult.suggestions.length > 0 && (
 <div className="space-y-2 rounded-xl border border-primary-200 bg-primary-50/40 p-3.5 text-xs">
 <div className="flex items-center gap-1.5 font-medium text-primary-900">
 <Sparkles className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
 <span>
 {searchResult.source === 'cac_api'
 ? 'CAC suggests'
 : 'Suggested alternatives'}
 </span>
 </div>
 <div className="flex flex-wrap gap-2">
 {searchResult.suggestions.map((suggestion) => (
 <div
 key={suggestion}
 className="flex max-w-full flex-wrap items-center gap-2 rounded-lg border border-primary-200 bg-white px-2.5 py-1.5"
 >
 <span className="min-w-0 break-words text-xs font-medium text-ink">
 {suggestion}
 </span>
 <button
 type="button"
 data-testid="cac-use-suggestion-btn"
 onClick={() => handleUseSuggestion(suggestion)}
 className="min-h-[36px] shrink-0 rounded-full bg-primary-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
 >
 Use suggestion
 </button>
 </div>
 ))}
 </div>
 </div>
 )}
 </div>
 )}
 </section>

 <section
 aria-label="What happens next"
 className="space-y-4 rounded-2xl border border-hairline bg-white p-5 sm:p-6"
 >
 <div className="flex items-center gap-2 border-b border-hairline pb-3.5">
 <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
 <h2 className="font-heading text-sm font-semibold text-ink">What happens after you register</h2>
 </div>

 <ul className="space-y-3 text-xs leading-relaxed text-ink-muted">
 <li className="flex items-start gap-2.5">
 <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
 <span>
 <strong className="font-medium text-ink">Your name is registered immediately:</strong> It is held under your application with a name hold code, and a PayMyTax specialist reviews it against CAC records manually.
 </span>
 </li>
 <li className="flex items-start gap-2.5">
 <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
 <span>
 <strong className="font-medium text-ink">Optional instant check, specialist verification:</strong> You can preview availability anytime — and regardless, a real specialist confirms your name against CAC records and contacts you if it needs adjusting.
 </span>
 </li>
 <li className="flex items-start gap-2.5">
 <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
 <span>
 <strong className="font-medium text-ink">Next, add company info, pay, and complete your form:</strong> Choose what your business does, confirm the one-time filing fee, and unlock the owner &amp; document steps.
 </span>
 </li>
 </ul>

 <div className="rounded-xl bg-ink px-5 py-4 text-white">
 <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/60">
 All-in registration fee
 </p>
 <p className="mt-1 font-heading text-[24px] font-semibold leading-tight tabular-nums tracking-[-0.02em]">
 {formatNgn(feeAmount)}
 </p>
 <p className="mt-1 text-[11.5px] text-white/60">
 Covers name registration, CAC filing, certificate &amp; status report
 </p>
 </div>
 </section>
 </div>
 </div>
 </div>
 );
}