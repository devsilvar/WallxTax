import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Plus,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Input from '@/components/ui/Input.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { formatNgn } from '@/lib/format.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import {
  DEFAULT_NATURE_OF_BUSINESS_CATALOG,
  SAMPLE_SEARCH_PRESETS,
  evaluateClientNamePrecheck,
} from '@/components/cac/cacData.ts';
import { validateProposedBusinessName } from '@/components/cac/cacValidation.ts';
import type { CacNatureOfBusinessItem } from '@/types/index.ts';

export default function CacNameSearch() {
  const navigate = useNavigate();
  const verdictRef = useRef<HTMLElement | null>(null);

  const config = useCacStore((s) => s.config);
  const searchResult = useCacStore((s) => s.searchResult);
  const searchLoading = useCacStore((s) => s.searchLoading);
  const searchError = useCacStore((s) => s.searchError);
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

  const [proposedName, setProposedName] = useState(searchResult?.query ?? '');
  const [alternateName, setAlternateName] = useState('');
  const [showAlternate, setShowAlternate] = useState(false);
  const [natureOfBusiness, setNatureOfBusiness] = useState(
    catalog[0]?.label ?? 'General Trading & Merchandising',
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const clientHints = useMemo(
    () => evaluateClientNamePrecheck(proposedName),
    [proposedName],
  );

  const alternateHints = useMemo(
    () => (showAlternate && alternateName.trim() ? evaluateClientNamePrecheck(alternateName) : []),
    [alternateName, showAlternate],
  );

  const alternateValidationError = useMemo(() => {
    if (!showAlternate || !alternateName.trim()) return null;
    const formatIssue = validateProposedBusinessName(alternateName);
    if (formatIssue) return formatIssue.message;
    const blocker = alternateHints.find((issue) => issue.severity === 'blocker');
    return blocker ? blocker.message : null;
  }, [alternateHints, alternateName, showAlternate]);

  const selectedCatalogItem = useMemo(
    () => catalog.find((c) => c.label === natureOfBusiness) ?? catalog[0],
    [catalog, natureOfBusiness],
  );

  const feeAmount = config?.feeAmount ?? 35000;
  const isMockProvider = (config?.provider ?? 'mock') === 'mock';

  async function runSearch(targetName: string) {
    setFormError(null);
    const trimmed = targetName.trim();
    const nameErr = validateProposedBusinessName(trimmed);
    if (nameErr) {
      setFormError(nameErr.message);
      return;
    }
    try {
      await searchName(trimmed, natureOfBusiness);
      verdictRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    } catch {
      // searchError is captured inside useCacStore
    }
  }

  async function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runSearch(proposedName);
  }

  async function handlePickSuggestion(suggestion: string) {
    setProposedName(suggestion);
    await runSearch(suggestion);
  }

  async function handleProceedToCheckout() {
    if (!searchResult || !searchResult.available) return;
    if (alternateValidationError) {
      setFormError(`Fix your backup name first: ${alternateValidationError}`);
      return;
    }

    setFormError(null);
    setCreating(true);
    try {
      const checkout = await createApplication({
        proposedName: searchResult.query,
        alternateName: showAlternate ? alternateName.trim() || undefined : undefined,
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
    <div>
      <CacDossierHeader
        currentStage={1}
        title="Check if Your Business Name Is Free"
        subtitle="Free check before you pay anything — we screen your name against CAC rules and existing registrations."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <form
          onSubmit={handleSearchSubmit}
          className="space-y-4 rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <div className="space-y-1">
            <h2 className="font-heading text-sm font-semibold text-ink">
              What name do you want to register?
            </h2>
            <p className="text-xs text-ink-muted">
              Business Names skip endings like &ldquo;Ltd&rdquo; or &ldquo;PLC&rdquo;.
            </p>
          </div>

          <Input
            label="Proposed Business Name"
            name="proposedName"
            value={proposedName}
            onChange={(e) => setProposedName(e.target.value)}
            placeholder="e.g. Kolawole Fresh Foods Enterprises"
            required
          />

          {clientHints.length > 0 && (
            <div
              role="status"
              className="space-y-1.5 rounded-lg border border-warning-200 bg-warning-50 p-3 text-xs text-warning-900"
            >
              {clientHints.map((issue) => (
                <div key={issue.code} className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-700" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold">{issue.term}:</strong> {issue.message}
                  </span>
                </div>
              ))}
            </div>
          )}

          {showAlternate ? (
            <div className="space-y-1.5">
              <Input
                label="Backup name (optional)"
                name="alternateName"
                value={alternateName}
                onChange={(e) => setAlternateName(e.target.value)}
                error={alternateValidationError ?? undefined}
                placeholder="Second choice if your first choice needs a change"
              />
              {!alternateValidationError && alternateHints.length > 0 && (
                <p className="text-xs text-warning-800">{alternateHints[0].message}</p>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowAlternate(false);
                  setAlternateName('');
                }}
                className="inline-flex min-h-[44px] items-center px-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
              >
                Remove backup name
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAlternate(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-full border border-dashed border-gray-300 px-4 text-xs font-medium text-ink-muted transition-colors hover:border-primary-300 hover:bg-primary-50/60 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add a backup name (optional)</span>
            </button>
          )}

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

          {isMockProvider && (
            <div className="space-y-1.5 border-t border-hairline pt-3">
              <p className="text-[11.5px] text-ink-subtle">Try sample checks:</p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_SEARCH_PRESETS.map((preset) => (
                  <button
                    key={preset.proposedName}
                    type="button"
                    onClick={() => {
                      setProposedName(preset.proposedName);
                      void runSearch(preset.proposedName);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-xs text-ink-muted transition-colors hover:border-hairline-strong hover:bg-gray-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <span>{preset.label}</span>
                    <span className="text-[11px] text-ink-subtle">· {preset.tag}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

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
            isLoading={searchLoading}
            data-testid="cac-search-submit"
            className="min-h-[44px] w-full rounded-full text-sm font-medium"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Check Name Availability</span>
          </Button>
        </form>

        <section
          ref={verdictRef}
          aria-label="Name Screening Result"
          aria-live="polite"
          className="rounded-2xl border border-hairline bg-white p-5 sm:p-6 lg:col-span-7"
        >
          {searchError && searchResult && (
            <div className="mb-4">
              <ErrorState
                message={searchError}
                onRetry={() => void runSearch(proposedName)}
              />
            </div>
          )}

          {searchLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-7 w-1/2 rounded-lg" />
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ) : searchError && !searchResult ? (
            <ErrorState
              message={searchError}
              onRetry={() => void runSearch(proposedName)}
            />
          ) : !searchResult ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-heading text-sm font-semibold text-ink">
                  What we check for free
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Type your business name on the left to check existing Nigerian registrations and words CAC restricts before you spend a naira.
                </p>
              </div>

              <div className="divide-y divide-hairline rounded-xl border border-hairline text-xs">
                <div className="flex items-start gap-3 p-4">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-ink">Clear to Reserve</p>
                    <p className="mt-0.5 text-ink-muted">
                      Distinctive name with no restricted words — ready for your single payment.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-ink">Proceed with Caution</p>
                    <p className="mt-0.5 text-ink-muted">
                      Close matches exist; adding a distinct place or family name lowers query risk.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-ink">Unavailable</p>
                    <p className="mt-0.5 text-ink-muted">
                      Taken already or uses a blocked word — tap one of our clean suggestions below.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5" data-testid="cac-search-verdict">
              <div
                className={`rounded-xl border p-4 ${
                  searchResult.verdict === 'available'
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : searchResult.verdict === 'caution'
                      ? 'border-warning-200 bg-warning-50'
                      : 'border-danger-200 bg-danger-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  {searchResult.verdict === 'available' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : searchResult.verdict === 'caution' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-700" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" aria-hidden="true" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading text-[15px] font-semibold text-ink">
                        {searchResult.query}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          searchResult.verdict === 'available'
                            ? 'bg-emerald-100 text-emerald-900'
                            : searchResult.verdict === 'caution'
                              ? 'bg-warning-100 text-warning-900'
                              : 'bg-danger-100 text-danger-900'
                        }`}
                      >
                        {searchResult.verdict === 'available'
                          ? 'Clear to Reserve'
                          : searchResult.verdict === 'caution'
                            ? 'Proceed with Caution'
                            : 'Unavailable · Adjust Name'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {searchResult.verdict === 'available'
                        ? 'Looks good — no exact match or restricted words found. Continue to hold this name.'
                        : searchResult.verdict === 'caution'
                          ? 'Passed core rules, though similar names exist below. You can still proceed or adjust.'
                          : 'Matches existing records or blocked words. Pick a clean suggestion below.'}
                    </p>
                  </div>
                </div>
              </div>

              {searchResult.complianceIssues.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-ink">
                    Name rule notes
                  </h3>
                  <div className="divide-y divide-hairline rounded-lg border border-hairline">
                    {searchResult.complianceIssues.map((issue) => (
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

              {searchResult.matches.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-ink">
                    Existing similar businesses ({searchResult.matches.length})
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-hairline">
                    <table className="min-w-full divide-y divide-hairline text-left text-xs">
                      <thead className="bg-canvas text-ink-muted">
                        <tr>
                          <th scope="col" className="px-3.5 py-2.5 font-medium">Registered Name</th>
                          <th scope="col" className="px-3.5 py-2.5 font-medium">CAC Number</th>
                          <th scope="col" className="px-3.5 py-2.5 font-medium">Closeness</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline bg-white">
                        {searchResult.matches.map((match) => (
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

              {searchResult.suggestions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-ink">
                    Try one of these clean alternatives
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {searchResult.suggestions.map((suggestion) => (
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

              <div className="flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11.5px] text-ink-subtle">All-in registration fee</p>
                  <p className="font-heading text-[18px] font-semibold tabular-nums text-ink">
                    {formatNgn(feeAmount)}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  subscriptionExempt
                  disabled={!searchResult.available || creating || Boolean(alternateValidationError)}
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
