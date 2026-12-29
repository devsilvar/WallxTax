import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Search,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';

import type { CacSearchResult } from '@/types/index.ts';

type CacLineOption = {
  label: string;
  value: string;
};

type CacAvailabilityStudioProps = {
  primaryName: string;
  lineOfBusiness: string;
  lineOfBusinessError: string | null;
  lineOfBusinessOptions: ReadonlyArray<CacLineOption>;
  searchResult: CacSearchResult | null;
  searchLoading: boolean;
  searchError: string | null;
  onLineOfBusinessChange: (value: string) => void;
  onCheckAvailability: () => void;
  onUseSuggestion: (suggestion: string) => void;
};

/**
 * Auth-inspired violet-indigo availability studio for Stage 1 live CAC BN compliance checks.
 */
export function CacAvailabilityStudio({
  primaryName,
  lineOfBusiness,
  lineOfBusinessError,
  lineOfBusinessOptions,
  searchResult,
  searchLoading,
  searchError,
  onLineOfBusinessChange,
  onCheckAvailability,
  onUseSuggestion,
}: CacAvailabilityStudioProps) {
  const trimmedPrimary = primaryName.trim();
  const hasPrimary = trimmedPrimary.length >= 2;
  const actionLabel = searchLoading
    ? 'Checking CAC records…'
    : searchResult || searchError
      ? 'Re-check availability'
      : 'Check availability';

  return (
    <section
      id="cac-availability-studio"
      tabIndex={-1}
      aria-label="Check name availability"
      data-testid="cac-availability-card"
      className="cac-auth-gradient-panel relative overflow-hidden rounded-2xl p-5 text-white shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-primary-400 sm:p-6"
    >
      <div
        aria-hidden="true"
        className="cac-auth-dot-grid pointer-events-none absolute inset-0 opacity-90"
      />

      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-violet-100">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            <span>Step 1B · Live CAC Availability Check</span>
          </div>
          <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-100">
            Optional
          </span>
        </div>

        <div>
          <h2 className="font-heading flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <Search className="h-4 w-4 text-violet-200" aria-hidden="true" />
            <span>Check name availability</span>
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-violet-100/80">
            Select your business category below and run an instant CAC registry pre-check on your
            first-choice name. You can still register anytime.
          </p>
        </div>

        <div className="space-y-3.5 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
          <div className="flex items-baseline justify-between gap-2 border-b border-white/10 pb-2.5 text-xs">
            <span className="text-violet-100/80">First choice name</span>
            <strong className="min-w-0 truncate font-heading text-sm font-semibold text-white">
              {hasPrimary ? trimmedPrimary : 'Enter Option 1 on the left'}
            </strong>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cac-search-line-of-business"
              className="block text-xs font-semibold text-violet-50"
            >
              Line of business
            </label>
            <select
              id="cac-search-line-of-business"
              data-testid="cac-search-line-of-business"
              value={lineOfBusiness}
              aria-invalid={lineOfBusinessError ? true : undefined}
              aria-describedby={lineOfBusinessError ? 'cac-lob-error' : undefined}
              onChange={(e) => onLineOfBusinessChange(e.target.value)}
              className={`min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm font-medium text-ink shadow-xs focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-white/60 ${
                lineOfBusinessError ? 'border-amber-400' : 'border-white/30'
              }`}
            >
              <option value="">Select a line of business (required for check)</option>
              {lineOfBusinessOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            {lineOfBusinessError && (
              <p
                id="cac-lob-error"
                role="alert"
                className="text-xs font-medium text-amber-200"
              >
                {lineOfBusinessError}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!hasPrimary || searchLoading}
            data-testid="cac-check-availability-btn"
            onClick={onCheckAvailability}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-xs font-bold text-primary-900 shadow-sm transition-colors hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-900"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{actionLabel}</span>
          </button>
        </div>

        {!searchLoading && (searchResult?.degraded || Boolean(searchError)) && (
          <div
            data-testid="cac-availability-degraded"
            role="status"
            className="space-y-2 rounded-xl bg-white p-4 text-xs text-ink-muted shadow-sm"
          >
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
              <div className="min-w-0 space-y-1">
                <p className="font-semibold text-ink">Live check unavailable right now</p>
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
                    <ShieldAlert
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-600"
                      aria-hidden="true"
                    />
                    <span>{issue.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {!searchLoading && searchResult && !searchResult.degraded && !searchError && (
          <div
            data-testid="cac-availability-result"
            className="space-y-3 rounded-xl bg-white p-4 text-ink shadow-sm"
          >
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
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-warning-600"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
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
              <span className="shrink-0 rounded-full border border-hairline bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-ink-muted">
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
                    {searchResult.source === 'cac_api' ? 'CAC suggests' : 'Suggested alternatives'}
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
                        onClick={() => onUseSuggestion(suggestion)}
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
      </div>
    </section>
  );
}
