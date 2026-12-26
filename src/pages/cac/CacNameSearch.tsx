import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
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
import type { CacNatureOfBusinessItem, CacSearchResult } from '@/types/index.ts';

const OPTION_LABELS = ['First choice', 'Second choice', 'Third choice'] as const;
const OPTION_PLACEHOLDERS = [
  'e.g. Kolawole Fresh Foods Enterprises',
  'A clearly different second idea',
  'A third fallback — the more distinct, the better',
] as const;

interface CheckedName {
  name: string;
  result: CacSearchResult;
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
  const verdictRef = useRef<HTMLElement | null>(null);

  const config = useCacStore((s) => s.config);
  const searchResult = useCacStore((s) => s.searchResult);
  const searchName = useCacStore((s) => s.searchName);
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

  const [names, setNames] = useState<[string, string, string]>([
    searchResult?.query ?? '',
    '',
    '',
  ]);
  const [natureOfBusiness, setNatureOfBusiness] = useState(
    catalog[0]?.label ?? 'General Trading & Merchandising',
  );
  const [checked, setChecked] = useState<CheckedName[]>([]);
  const [checking, setChecking] = useState(false);
  const [guideOpen, setGuideOpen] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const selectedCatalogItem = useMemo(
    () => catalog.find((c) => c.label === natureOfBusiness) ?? catalog[0],
    [catalog, natureOfBusiness],
  );

  const feeAmount = config?.feeAmount ?? 35000;

  const filledNames = names.map((n) => n.trim()).filter(Boolean);
  const hasAvailable = checked.some((c) => c.result.verdict === 'available');

  function setNameAt(index: number, value: string) {
    setNames((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
  }

  async function runChecks(targetNames: string[]) {
    setFormError(null);
    for (const name of targetNames) {
      const nameErr = validateProposedBusinessName(name);
      if (nameErr) {
        setFormError(nameErr.message);
        return;
      }
    }

    setChecking(true);
    setChecked([]);
    const results: CheckedName[] = [];
    try {
      for (const name of targetNames) {
        const result = await searchName(name, natureOfBusiness);
        results.push({ name, result });
        setChecked([...results]);
      }
      verdictRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    } catch {
      setFormError('Could not finish the check. Please try again.');
    } finally {
      setChecking(false);
    }
  }

  async function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (filledNames.length === 0) {
      setFormError('Enter at least one name to check.');
      return;
    }
    await runChecks(filledNames);
  }

  async function handlePickSuggestion(suggestion: string) {
    setNameAt(0, suggestion);
    await runChecks([suggestion]);
  }

  async function handleProceedToCheckout() {
    const available = checked.filter((c) => c.result.verdict === 'available');
    const primary = available[0];
    if (!primary) {
      setFormError(
        'None of your names cleared the check yet. Adjust one and re-check, or pick a suggestion.',
      );
      return;
    }

    const seen = new Set(primary.name.trim().toLowerCase());
    const rest = checked
      .filter((c) => {
        const key = c.name.trim().toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => {
        const rank = (v: string) => (v === 'available' ? 0 : v === 'caution' ? 1 : 2);
        return rank(a.result.verdict) - rank(b.result.verdict);
      });

    setFormError(null);
    setCreating(true);
    try {
      const checkout = await createApplication({
        proposedName: primary.result.query,
        alternateName: rest[0]?.result.query || undefined,
        alternateName2: rest[1]?.result.query || undefined,
        natureOfBusiness,
        businessId: activeBusiness?.id ?? null,
      });
      navigate(`/cac/pay/${checkout.application.id}`);
    } catch (err: unknown) {
      setFormError(getErrorMessage(err, 'Could not hold this name right now. Please try again.'));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="type-brand">
      <CacDossierHeader
        currentStage={1}
        title="Check if Your Business Name Is Free"
        subtitle="Free check before you pay anything — we screen your name against CAC rules and existing registrations."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <form
          onSubmit={handleSearchSubmit}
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
                    Weak vs. better (examples, not checked for availability)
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
              CAC approves one. We screen every option you fill in, free, before you pay.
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
            {selectedCatalogItem && (
              <p className="text-[11.5px] leading-relaxed text-ink-subtle">
                {selectedCatalogItem.description}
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
            isLoading={checking}
            data-testid="cac-search-submit"
            className="min-h-[44px] w-full rounded-full text-sm font-medium"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>
              {checking
                ? 'Checking your names…'
                : filledNames.length > 1
                  ? `Check All ${filledNames.length} Names — Free`
                  : 'Check Name Availability — Free'}
            </span>
          </Button>
        </form>

        <section
          ref={verdictRef}
          aria-label="Name Screening Result"
          aria-live="polite"
          className="rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-7"
        >
          {checking && checked.length === 0 && (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-7 w-1/2 rounded-lg" />
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          )}

          {!checking && checked.length === 0 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-heading text-sm font-semibold text-ink">What we check for free</h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Type your business names on the left to check existing Nigerian registrations and
                  words CAC restricts before you spend a naira.
                </p>
              </div>

              <div className="divide-y divide-hairline rounded-xl border border-hairline text-xs">
                <div className="flex items-start gap-3 p-4">
                  <CheckCircle2
                    className="mt-0.5 h-9 w-9 shrink-0 rounded-full bg-emerald-100 p-2 text-emerald-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-ink">Clear to Reserve</p>
                    <p className="mt-0.5 text-ink-muted">
                      Distinctive name with no restricted words — ready for your single payment.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4">
                  <AlertTriangle
                    className="mt-0.5 h-9 w-9 shrink-0 rounded-full bg-warning-100 p-2 text-warning-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-ink">Proceed with Caution</p>
                    <p className="mt-0.5 text-ink-muted">
                      Close matches exist; adding a distinct place or family name lowers query risk.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4">
                  <XCircle
                    className="mt-0.5 h-9 w-9 shrink-0 rounded-full bg-danger-100 p-2 text-danger-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-ink">Unavailable</p>
                    <p className="mt-0.5 text-ink-muted">
                      Taken already or uses a blocked word — tap one of our clean suggestions below.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {checked.length > 0 && (
            <div className="space-y-5">
              {checked.map((entry, idx) => (
                <div
                  key={`${entry.name}-${idx}`}
                  className="space-y-3"
                  data-testid={idx === 0 ? 'cac-search-verdict' : undefined}
                >
                  {checked.length > 1 && (
                    <p className="text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
                      Option {idx + 1} · {entry.name}
                    </p>
                  )}
                  <div
                    className={`rounded-xl border p-4 ${
                      entry.result.verdict === 'available'
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : entry.result.verdict === 'caution'
                          ? 'border-warning-200 bg-warning-50'
                          : 'border-danger-200 bg-danger-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {entry.result.verdict === 'available' ? (
                        <CheckCircle2
                          className="h-10 w-10 shrink-0 rounded-full bg-white p-2 text-emerald-700"
                          aria-hidden="true"
                        />
                      ) : entry.result.verdict === 'caution' ? (
                        <AlertTriangle
                          className="h-10 w-10 shrink-0 rounded-full bg-white p-2 text-warning-700"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="h-10 w-10 shrink-0 rounded-full bg-white p-2 text-danger-700"
                          aria-hidden="true"
                        />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-heading text-[15px] font-semibold text-ink">
                            {entry.result.query}
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              entry.result.verdict === 'available'
                                ? 'bg-emerald-100 text-emerald-900'
                                : entry.result.verdict === 'caution'
                                  ? 'bg-warning-100 text-warning-900'
                                  : 'bg-danger-100 text-danger-900'
                            }`}
                          >
                            {entry.result.verdict === 'available'
                              ? 'Clear to Reserve'
                              : entry.result.verdict === 'caution'
                                ? 'Proceed with Caution'
                                : 'Unavailable · Adjust Name'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                          {entry.result.verdict === 'available'
                            ? 'Looks good — no exact match or restricted words found.'
                            : entry.result.verdict === 'caution'
                              ? 'Passed core rules, though similar names exist below. You can still proceed or adjust.'
                              : 'Matches existing records or blocked words. Pick a clean suggestion below.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {entry.result.complianceIssues.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-ink">Name rule notes</h3>
                      <div className="divide-y divide-hairline rounded-lg border border-hairline">
                        {entry.result.complianceIssues.map((issue) => (
                          <div key={issue.code} className="p-3 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-ink">{issue.term}</span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${
                                  issue.severity === 'blocker'
                                    ? 'bg-danger-50 text-danger-700'
                                    : 'bg-warning-50 text-warning-700'
                                }`}
                              >
                                {issue.severity === 'blocker' ? 'Blocked' : 'Heads up'}
                              </span>
                            </div>
                            <p className="mt-1 text-ink-muted">{issue.message}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {entry.result.matches.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-ink">
                        Existing similar businesses ({entry.result.matches.length})
                      </h3>
                      <div className="overflow-x-auto rounded-lg border border-hairline">
                        <table className="min-w-full divide-y divide-hairline text-left text-xs">
                          <thead className="bg-canvas text-ink-muted">
                            <tr>
                              <th scope="col" className="px-3.5 py-2.5 font-medium">
                                Registered Name
                              </th>
                              <th scope="col" className="px-3.5 py-2.5 font-medium">
                                CAC Number
                              </th>
                              <th scope="col" className="px-3.5 py-2.5 font-medium">
                                Closeness
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-hairline bg-white">
                            {entry.result.matches.map((match) => (
                              <tr key={`${match.rcNumber}-${match.name}`}>
                                <td className="px-3.5 py-2.5">
                                  <p className="font-medium text-ink">{match.name}</p>
                                  <p className="mt-0.5 text-ink-subtle">{match.reason}</p>
                                </td>
                                <td className="whitespace-nowrap px-3.5 py-2.5 font-mono tabular-nums text-ink-muted">
                                  {match.rcNumber}
                                </td>
                                <td className="whitespace-nowrap px-3.5 py-2.5 font-medium text-ink-muted">
                                  {match.similarityScore >= 0.95 ? 'Exact match' : 'Close match'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {entry.result.suggestions.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-ink">
                        Try one of these clean alternatives
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {entry.result.suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => void handlePickSuggestion(suggestion)}
                            className="min-h-[44px] rounded-full border border-hairline bg-canvas px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              <div className="flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11.5px] text-ink-subtle">All-in registration fee</p>
                  <p className="font-heading text-[18px] font-semibold tabular-nums text-ink">
                    {formatNgn(feeAmount)}
                  </p>
                  {hasAvailable && checked.length > 1 && (
                    <p className="mt-1 text-[11.5px] text-ink-subtle">
                      We will reserve your first cleared name and carry the others as backups.
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  subscriptionExempt
                  disabled={!hasAvailable || creating || checking}
                  isLoading={creating}
                  data-testid="cac-proceed-to-pay"
                  onClick={() => void handleProceedToCheckout()}
                  className="min-h-[44px] rounded-full px-6 text-sm font-medium"
                >
                  <span>Reserve Name &amp; Continue to Payment</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}