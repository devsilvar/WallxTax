import { AlertTriangle, CheckCircle2, Loader2, XCircle } from 'lucide-react';

import type { CacSearchResult } from '@/types/index.ts';

type CacAvailabilityResultPanelProps = {
  searchLoading: boolean;
  firstChoiceName: string;
  searchResult: CacSearchResult | null;
  searchError: string | null;
  onUseSuggestion?: (suggestedName: string) => void;
};

function getVerdictBadgeMeta(verdict: CacSearchResult['verdict']): {
  label: string;
  className: string;
  icon: 'ok' | 'warn' | 'bad';
} {
  if (verdict === 'available') {
    return {
      label: 'Looks available',
      className: 'border-emerald-400/30 bg-emerald-500/20 text-emerald-200',
      icon: 'ok',
    };
  }
  if (verdict === 'caution') {
    return {
      label: 'Check similar names',
      className: 'border-amber-400/30 bg-amber-500/20 text-amber-200',
      icon: 'warn',
    };
  }
  return {
    label: 'Not available',
    className: 'border-rose-400/30 bg-rose-500/20 text-rose-200',
    icon: 'bad',
  };
}

/**
 * Renders inline CAC availability checking state, degraded mode notices,
 * compliance blockers, conflicting names, and clickable name suggestions.
 */
export function CacAvailabilityResultPanel({
  searchLoading,
  firstChoiceName,
  searchResult,
  searchError,
  onUseSuggestion,
}: CacAvailabilityResultPanelProps) {
  if (searchLoading) {
    return (
      <div
        data-testid="cac-availability-checking"
        aria-live="polite"
        className="mt-4 flex items-center gap-2 rounded-xl border border-indigo-400/30 bg-white/10 px-3.5 py-2.5 text-sm text-indigo-100"
      >
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        <span>
          Checking CAC register for &ldquo;{firstChoiceName.trim() || 'your name'}&rdquo;&hellip;
        </span>
      </div>
    );
  }

  if (searchError && !searchResult) {
    return (
      <div
        data-testid="cac-availability-degraded"
        role="status"
        className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-100"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <span>
          Live CAC check unavailable ({searchError}). Click Continue Registration again to proceed with local screening.
        </span>
      </div>
    );
  }

  if (!searchResult) {
    return null;
  }

  if (searchResult.degraded) {
    return (
      <div
        data-testid="cac-availability-degraded"
        className="mt-4 rounded-xl border border-amber-400/35 bg-amber-500/15 p-3.5 text-xs text-amber-100"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="space-y-1">
            <p className="font-semibold">
              Live CAC search unreachable — proceeding with local screening
            </p>
            <p className="text-amber-100/90">
              {searchResult.degradedMessage ||
                'Our local checks ran automatically so you can continue registration.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const badge = getVerdictBadgeMeta(searchResult.verdict);
  const issues = searchResult.complianceIssues ?? [];
  const matches = searchResult.matches ?? [];
  const suggestions = searchResult.suggestions ?? [];
  const primaryMatches = matches.slice(0, 2);
  const extraMatches = matches.slice(1, 5);

  return (
    <div
      data-testid="cac-availability-result"
      className="mt-4 space-y-3 rounded-xl border border-white/15 bg-slate-950/35 p-3.5 text-xs text-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold ${badge.className}`}
          >
            {badge.icon === 'ok' && <CheckCircle2 className="h-3.5 w-3.5" />}
            {badge.icon === 'warn' && <AlertTriangle className="h-3.5 w-3.5" />}
            {badge.icon === 'bad' && <XCircle className="h-3.5 w-3.5" />}
            {badge.label}
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] text-indigo-100">
            {searchResult.source === 'cac_api' ? 'Live CAC check' : 'Local screening'}
          </span>
        </div>
        {searchResult.query && (
          <span className="font-medium text-indigo-200">{searchResult.query}</span>
        )}
      </div>

      {issues.length > 0 && (
        <ul className="space-y-1.5">
          {issues.map((issue) => (
            <li
              key={`${issue.code}-${issue.message}`}
              className={`rounded-lg border px-2.5 py-1.5 ${
                issue.severity === 'blocker'
                  ? 'border-rose-400/40 bg-rose-500/20 text-rose-100'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-100'
              }`}
            >
              {issue.message}
            </li>
          ))}
        </ul>
      )}

      {primaryMatches.length > 0 && (
        <div className="space-y-1">
          <p className="font-medium text-indigo-200">Similar registered names found:</p>
          <ul className="space-y-1 text-slate-200">
            {primaryMatches.map((match) => (
              <li
                key={`${match.name}-${match.rcNumber ?? ''}`}
                className="flex items-center justify-between gap-2"
              >
                <span className="truncate">{match.name}</span>
                {typeof match.similarityScore === 'number' && match.similarityScore > 0 ? (
                  <span className="shrink-0 text-indigo-300">
                    {match.similarityScore}% similar
                  </span>
                ) : (
                  match.rcNumber &&
                  searchResult.source !== 'cac_api' && (
                    <span className="shrink-0 text-indigo-300">{match.rcNumber}</span>
                  )
                )}
              </li>
            ))}
          </ul>
          {extraMatches.length > 0 && (
            <div data-testid="cac-similar-names-chips" className="flex flex-wrap gap-1.5 pt-1">
              {extraMatches.map((match) => (
                <span
                  key={match.name}
                  className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] text-indigo-100"
                >
                  {match.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {suggestions.length > 0 && onUseSuggestion && (
        <div className="space-y-1.5 pt-1">
          <p className="font-medium text-indigo-200">Try a quick alternative:</p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.slice(0, 4).map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                data-testid="cac-use-suggestion-btn"
                onClick={() => onUseSuggestion(suggestion)}
                className="rounded-lg border border-indigo-300/30 bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/20"
              >
                Use &ldquo;{suggestion}&rdquo;
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
