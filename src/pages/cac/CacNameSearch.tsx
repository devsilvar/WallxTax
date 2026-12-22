import { useMemo, useState } from 'react';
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

export default function CacNameSearch() {
  const navigate = useNavigate();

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

  const selectedCatalogItem = useMemo(
    () => catalog.find((c) => c.label === natureOfBusiness) ?? catalog[0],
    [catalog, natureOfBusiness],
  );

  const feeAmount = config?.feeAmount ?? 35000;

  async function runSearch(targetName: string) {
    setFormError(null);
    const trimmed = targetName.trim();
    if (trimmed.length < 3) {
      setFormError('Enter at least 3 characters for your proposed Business Name.');
      return;
    }
    try {
      await searchName(trimmed, natureOfBusiness);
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
    setFormError(null);
    setCreating(true);
    try {
      const checkout = await createApplication({
        proposedName: searchResult.query,
        alternateName: alternateName.trim() || undefined,
        natureOfBusiness,
        businessId: activeBusiness?.id ?? null,
      });
      navigate(`/cac/pay/${checkout.application.id}`);
    } catch (err: unknown) {
      setFormError(getErrorMessage(err, 'Could not reserve this name right now. Please try again.'));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <CacDossierHeader
        currentStage={1}
        title="Check if Your Business Name Is Available"
        subtitle="Free check — we screen your name against CAMA rules and existing registrations before you pay anything."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <form
          onSubmit={handleSearchSubmit}
          className="space-y-4 rounded-xl border border-[#e6e8ec] bg-white p-5 sm:p-6 lg:col-span-5"
        >
          <div className="space-y-0.5">
            <h2 className="font-heading text-[14.5px] font-semibold text-[#0f1115]">
              Proposed Name Particulars
            </h2>
            <p className="text-[12px] text-gray-500">
              Sole proprietorships omit corporate endings like &ldquo;Ltd&rdquo; or &ldquo;PLC&rdquo;.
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
              className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900"
            >
              {clientHints.map((issue) => (
                <div key={issue.code} className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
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
                label="Alternate Name"
                name="alternateName"
                value={alternateName}
                onChange={(e) => setAlternateName(e.target.value)}
                placeholder="Second choice if primary requires query review"
              />
              <button
                type="button"
                onClick={() => setShowAlternate(false)}
                className="text-[11.5px] font-medium text-gray-500 hover:text-[#0f1115] hover:underline"
              >
                Remove backup name
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAlternate(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 self-start rounded-full border border-dashed border-gray-300 px-3.5 text-[12px] font-medium text-gray-600 transition-colors hover:border-primary-300 hover:bg-primary-50/60 hover:text-primary-800"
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
              Principal Nature of Business
            </label>
            <select
              id="cac-nature-of-business"
              name="natureOfBusiness"
              value={natureOfBusiness}
              onChange={(e) => setNatureOfBusiness(e.target.value)}
              className="min-h-[40px] w-full rounded-lg border border-gray-300 bg-white px-3 text-[13px] text-[#0f1115] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              {catalog.map((item) => (
                <option key={item.code} value={item.label}>
                  {item.label} ({item.code})
                </option>
              ))}
            </select>
            {selectedCatalogItem && (
              <p className="text-[11.5px] leading-relaxed text-gray-500">
                {selectedCatalogItem.description}
              </p>
            )}
          </div>

          <div className="space-y-1.5 border-t border-[#f1f3f5] pt-3">
            <p className="text-[11.5px] text-gray-500">Try sample checks:</p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_SEARCH_PRESETS.map((preset) => (
                <button
                  key={preset.proposedName}
                  type="button"
                  onClick={() => {
                    setProposedName(preset.proposedName);
                    void runSearch(preset.proposedName);
                  }}
                  className="inline-flex min-h-[30px] items-center gap-1.5 rounded-md border border-[#e6e8ec] bg-[#fafafa] px-2.5 py-1 text-[11.5px] text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-100 hover:text-[#0f1115]"
                >
                  <span>{preset.label}</span>
                  <span className="text-[10.5px] text-gray-400">· {preset.tag}</span>
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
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
            className="min-h-[42px] w-full rounded-full text-[13px] font-medium"
          >
            <Search className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            <span>Check Registry Availability</span>
          </Button>
        </form>

        <section
          aria-label="Registry Screening Verdict"
          className="rounded-xl border border-[#e6e8ec] bg-white p-5 sm:p-6 lg:col-span-7"
        >
          {searchLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-7 w-1/2 rounded-lg" />
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ) : searchError ? (
            <ErrorState
              message={searchError}
              onRetry={() => void runSearch(proposedName)}
            />
          ) : !searchResult ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-heading text-[14.5px] font-semibold text-[#0f1115]">
                  How Screening Verdicts Work
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-gray-600">
                  Enter any proposed Business Name or click one of the sample checks to inspect similarity matches and CAMA compliance rules.
                </p>
              </div>

              <div className="divide-y divide-[#f1f3f5] rounded-xl border border-[#e6e8ec] text-[13px]">
                <div className="flex items-start gap-3 p-4">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#0f1115]">Clear to Reserve</p>
                    <p className="mt-0.5 text-[12px] text-gray-500">
                      Distinctive name with zero regulated words — allocates your AV code at checkout.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#0f1115]">Proceed with Caution</p>
                    <p className="mt-0.5 text-[12px] text-gray-500">
                      Adjacent registrations exist; adding a distinct location or surname reduces query odds.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#0f1115]">Unavailable / Blocked</p>
                    <p className="mt-0.5 text-[12px] text-gray-500">
                      Exact match or prohibited term. Pick one of our generated clean alternatives instead.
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
                      ? 'border-amber-200 bg-amber-50/70'
                      : 'border-rose-200 bg-rose-50/70'
                }`}
              >
                <div className="flex items-start gap-3">
                  {searchResult.verdict === 'available' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : searchResult.verdict === 'caution' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading text-[15px] font-semibold text-[#0f1115]">
                        {searchResult.query}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          searchResult.verdict === 'available'
                            ? 'bg-emerald-100 text-emerald-900'
                            : searchResult.verdict === 'caution'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        {searchResult.verdict === 'available'
                          ? 'Clear to Reserve'
                          : searchResult.verdict === 'caution'
                            ? 'Proceed with Caution'
                            : 'Unavailable · Adjust Name'}
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-gray-700">
                      {searchResult.verdict === 'available'
                        ? 'No exact conflict or CAMA prohibited terms detected. Ready to reserve an AV Availability Code.'
                        : searchResult.verdict === 'caution'
                          ? 'Passed hard compliance rules, though similar names appear below. Proceed or refine.'
                          : 'This name matches existing records or restricted terms. Pick a clean alternative below.'}
                    </p>
                  </div>
                </div>
              </div>

              {searchResult.complianceIssues.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-gray-700">
                    CAMA Compliance Findings
                  </h3>
                  <div className="divide-y divide-[#f1f3f5] rounded-lg border border-[#e6e8ec]">
                    {searchResult.complianceIssues.map((issue) => (
                      <div key={issue.code} className="p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#0f1115]">{issue.term}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-medium ${
                              issue.severity === 'blocker'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {issue.severity.toUpperCase()}
                          </span>
                        </div>
                        <p className="mt-1 text-gray-600">{issue.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {searchResult.matches.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-gray-700">
                    Close Registry Matches ({searchResult.matches.length})
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-[#e6e8ec]">
                    <table className="min-w-full divide-y divide-[#f1f3f5] text-left text-xs">
                      <thead className="bg-[#fafafa] text-gray-500">
                        <tr>
                          <th className="px-3.5 py-2.5 font-medium">Registered Entity</th>
                          <th className="px-3.5 py-2.5 font-medium">Registry No.</th>
                          <th className="px-3.5 py-2.5 font-medium">Match</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f1f3f5] bg-white">
                        {searchResult.matches.map((match) => (
                          <tr key={`${match.rcNumber}-${match.name}`}>
                            <td className="px-3.5 py-2.5">
                              <p className="font-medium text-[#0f1115]">{match.name}</p>
                              <p className="mt-0.5 text-gray-500">{match.reason}</p>
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-2.5 font-mono tabular-nums text-gray-700">
                              {match.rcNumber}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-medium tabular-nums text-gray-700">
                              {Math.round(match.similarityScore * 100)}%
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
                  <h3 className="text-xs font-semibold text-gray-700">
                    Clean Alternative Names
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {searchResult.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => void handlePickSuggestion(suggestion)}
                        className="min-h-[36px] rounded-full border border-[#e6e8ec] bg-[#fafafa] px-4 py-1.5 text-xs font-medium text-[#0f1115] transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-[#f1f3f5] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11.5px] text-gray-500">All-in statutory filing fee</p>
                  <p className="font-heading text-[17px] font-semibold tabular-nums text-[#0f1115]">
                    {formatNgn(feeAmount)}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  subscriptionExempt
                  disabled={!searchResult.available || creating}
                  isLoading={creating}
                  data-testid="cac-proceed-to-pay"
                  onClick={() => void handleProceedToCheckout()}
                  className="min-h-[42px] rounded-full px-6 text-[13px] font-medium"
                >
                  <span>Reserve Name &amp; Continue to Payment</span>
                  <ArrowRight className="ml-2 h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
