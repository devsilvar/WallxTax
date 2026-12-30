import { Loader2, Sparkles } from 'lucide-react';

import Button from '@/components/ui/Button.tsx';
import type { CacSearchResult } from '@/types/index.ts';

import { CacAvailabilityResultPanel } from './CacAvailabilityResultPanel.tsx';

type CacAvailabilityStudioProps = {
  firstChoiceName: string;
  description: string;
  onDescriptionChange: (value: string) => void;
  lineOfBusiness: string;
  onLineOfBusinessChange: (value: string) => void;
  specificNature: string;
  onSpecificNatureChange: (value: string) => void;
  categoryOptions: readonly string[];
  specificNatureOptions: readonly string[];
  naturesLoading: boolean;
  onSuggestCategory: () => Promise<void> | void;
  isSuggesting: boolean;
  suggestError: string | null;
  aiAppliedHint: string | null;
  searchResult: CacSearchResult | null;
  searchLoading: boolean;
  searchError: string | null;
  onUseSuggestion?: (suggestedName: string) => void;
};

/**
 * Interactive CAC Stage 1 classification & inline availability studio:
 * supports AI-assisted category matching from plain text and manual
 * two-level Line of Business -> Specific Nature selection without a blocking gate button.
 */
export function CacAvailabilityStudio({
  firstChoiceName,
  description,
  onDescriptionChange,
  lineOfBusiness,
  onLineOfBusinessChange,
  specificNature,
  onSpecificNatureChange,
  categoryOptions,
  specificNatureOptions,
  naturesLoading,
  onSuggestCategory,
  isSuggesting,
  suggestError,
  aiAppliedHint,
  searchResult,
  searchLoading,
  searchError,
  onUseSuggestion,
}: CacAvailabilityStudioProps) {
  return (
    <section
      id="cac-availability-studio"
      data-testid="cac-availability-card"
      aria-label="Business activity classification and availability status"
      className="cac-auth-gradient-panel relative overflow-hidden rounded-2xl border border-indigo-400/20 p-5 text-white shadow-lg"
    >
      <div className="cac-auth-dot-grid pointer-events-none absolute inset-0 opacity-25" />
      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">
              Describe your business &amp; pick a category
            </h2>
            <p className="mt-0.5 text-xs text-indigo-100/85">
              Use AI auto-selection or pick your CAC category manually. Availability runs when you continue.
            </p>
          </div>
          {firstChoiceName.trim() && (
            <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-indigo-100">
              {firstChoiceName.trim()}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="cac-business-description"
            className="block text-xs font-medium text-indigo-100"
          >
            What does your business do?
          </label>
          <textarea
            id="cac-business-description"
            data-testid="cac-business-description"
            rows={2}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="e.g. We bake and deliver celebration cakes and pastries across Lagos."
            className="w-full rounded-xl border border-white/25 bg-white/95 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/50"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-testid="cac-suggest-category-btn"
              disabled={isSuggesting || description.trim().length < 5}
              onClick={() => void onSuggestCategory()}
              className="border border-white/25 bg-white text-indigo-900 hover:bg-indigo-50"
            >
              {isSuggesting ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Suggesting category&hellip;
                </>
              ) : (
                <>
                  <Sparkles className="mr-1.5 h-3.5 w-3.5 text-indigo-600" />
                  Suggest category
                </>
              )}
            </Button>
            {aiAppliedHint && (
              <span
                data-testid="cac-ai-applied-hint"
                className="text-xs font-medium text-emerald-200"
              >
                {aiAppliedHint}
              </span>
            )}
          </div>
          {suggestError && (
            <p
              role="alert"
              data-testid="cac-suggest-error"
              className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs text-amber-100"
            >
              {suggestError}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="cac-search-line-of-business"
              className="block text-xs font-medium text-indigo-100"
            >
              Line of business {naturesLoading ? '(loading full list…)' : ''}
            </label>
            <select
              id="cac-search-line-of-business"
              data-testid="cac-search-line-of-business"
              value={lineOfBusiness}
              onChange={(e) => onLineOfBusinessChange(e.target.value)}
              className="w-full rounded-xl border border-white/25 bg-white/95 px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/50"
            >
              <option value="">Select line of business (optional)</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cac-search-specific-nature"
              className="block text-xs font-medium text-indigo-100"
            >
              Specific nature of business
            </label>
            <select
              id="cac-search-specific-nature"
              data-testid="cac-search-specific-nature"
              value={specificNature}
              disabled={!lineOfBusiness || specificNatureOptions.length === 0}
              onChange={(e) => onSpecificNatureChange(e.target.value)}
              className="w-full rounded-xl border border-white/25 bg-white/95 px-3 py-2 text-sm text-slate-900 disabled:cursor-not-allowed disabled:bg-white/60 disabled:text-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/50"
            >
              <option value="">
                {lineOfBusiness ? 'Select specific nature (optional)' : 'Choose line of business first'}
              </option>
              {specificNatureOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <CacAvailabilityResultPanel
          searchLoading={searchLoading}
          firstChoiceName={firstChoiceName}
          searchResult={searchResult}
          searchError={searchError}
          onUseSuggestion={onUseSuggestion}
        />
      </div>
    </section>
  );
}
