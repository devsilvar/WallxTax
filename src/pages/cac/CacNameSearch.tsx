import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
 AlertTriangle,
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
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import {
 CAC_NAME_GUIDE_EXAMPLES,
 CAC_NAME_GUIDE_RULES,
 DEFAULT_NATURE_OF_BUSINESS_CATALOG,
 evaluateClientNamePrecheck,
} from '@/components/cac/cacData.ts';
import { validateProposedBusinessName } from '@/components/cac/cacValidation.ts';
import type { CacNatureOfBusinessItem } from '@/types/index.ts';

const OPTION_LABELS = ['First choice', 'Second choice', 'Third choice'] as const;
const OPTION_PLACEHOLDERS = [
 'e.g. Kolawole Fresh Foods Enterprises',
 'A clearly different second idea (optional)',
 'A third fallback — optional',
] as const;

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
 const activeBusiness = useBusinessStore((s) => s.activeBusiness);

 const catalog = useMemo(
 () =>
 config?.natureOfBusinessCatalog?.length
 ? config.natureOfBusinessCatalog
 : DEFAULT_NATURE_OF_BUSINESS_CATALOG,
 [config],
 );

 const groupedCatalog = useMemo(() => {
 const groups = new Map<string, CacNatureOfBusinessItem[]>();
 for (const item of catalog) {
 const existing = groups.get(item.category) ?? [];
 existing.push(item);
 groups.set(item.category, existing);
 }
 return Array.from(groups.entries());
 }, [catalog]);

 const [names, setNames] = useState<[string, string, string]>(['', '', '']);
 const [natureOfBusiness, setNatureOfBusiness] = useState(
 catalog[0]?.label ?? 'General Trading & Merchandising',
 );
 const [guideOpen, setGuideOpen] = useState(true);
 const [formError, setFormError] = useState<string | null>(null);
 const [registering, setRegistering] = useState(false);

 const feeAmount = config?.feeAmount ?? 35000;

 const filledNames = names.map((n) => n.trim()).filter(Boolean);

 function setNameAt(index: number, value: string) {
 setNames((prev) => {
 const next: [string, string, string] = [...prev];
 next[index] = value;
 return next;
 });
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

 setRegistering(true);
 try {
 const checkout = await createApplication({
 proposedName: filledNames[0],
 alternateName: filledNames[1] || undefined,
 alternateName2: filledNames[2] || undefined,
 natureOfBusiness,
 businessId: activeBusiness?.id ?? null,
 });
 navigate(`/cac/pay/${checkout.application.id}`);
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
 subtitle="Tell us the name you want registered with CAC. Our specialist manually checks it against CAC records — you do not need to search anything."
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
 </div>

 <div className="space-y-1.5">
 <label
 htmlFor="cac-nature-of-business"
 className="block text-[13px] font-medium text-gray-700"
 >
 What your business does
 </label>
 <select
 id="cac-nature-of-business"
 name="natureOfBusiness"
 value={natureOfBusiness}
 onChange={(e) => setNatureOfBusiness(e.target.value)}
 className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
 >
 {groupedCatalog.map(([category, items]) => (
 <optgroup key={category} label={category}>
 {items.map((item) => (
 <option key={item.code} value={item.label}>
 {item.label}
 </option>
 ))}
 </optgroup>
 ))}
 </select>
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

 <section
 aria-label="What happens next"
 className="space-y-4 rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-7"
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
 <strong className="font-medium text-ink">Manual verification, no search tools:</strong> We do not connect to the CAC portal — a real person confirms availability and contacts you if the name needs adjusting.
 </span>
 </li>
 <li className="flex items-start gap-2.5">
 <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
 <span>
 <strong className="font-medium text-ink">Then you pay and fill the form:</strong> After the one-time filing fee, the guided registration form unlocks and progress saves automatically.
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
 );
}