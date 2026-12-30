import type { KeyboardEvent } from 'react';
import { CheckCircle2, Loader2, Sparkles, X } from 'lucide-react';

export type CacAiAssistState = {
  open: boolean;
  description: string;
  isSuggesting: boolean;
  error: string | null;
  appliedHint: string | null;
  onToggleOpen: () => void;
  onDescriptionChange: (value: string) => void;
  onSuggest: () => void;
};

type CacAiCategoryAssistProps = {
  assist: CacAiAssistState;
};

/**
 * Non-blocking AI helper panel for Stage 2 business classification.
 * Suggests a canonical CAC category pair from a short plain-English prompt
 * while keeping manual category dropdowns editable at all times.
 */
export function CacAiCategoryAssist({ assist }: CacAiCategoryAssistProps) {
  const {
    open,
    description,
    isSuggesting,
    error,
    appliedHint,
    onToggleOpen,
    onDescriptionChange,
    onSuggest,
  } = assist;
  const canSuggest = !isSuggesting && description.trim().length >= 5;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    if (canSuggest) {
      onSuggest();
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-ink-muted">
          Not sure which CAC category fits your business?
        </span>
        <button
          type="button"
          data-testid="cac-ai-assist-btn"
          aria-expanded={open}
          aria-controls="cac-ai-assist-panel"
          onClick={onToggleOpen}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50/70 px-3 py-1 text-xs font-medium text-primary-700 transition-colors hover:border-primary-300 hover:bg-primary-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Let AI assist</span>
        </button>
      </div>

      {open && (
        <div
          id="cac-ai-assist-panel"
          data-testid="cac-ai-assist-panel"
          className="space-y-3 rounded-xl border border-primary-200/80 bg-primary-50/35 p-3.5 sm:p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <label
              htmlFor="cac-business-description"
              className="block text-xs font-medium text-ink"
            >
              Describe your business and what you sell.
            </label>
            <button
              type="button"
              data-testid="cac-ai-assist-close"
              aria-label="Close AI assist"
              onClick={onToggleOpen}
              className="rounded-md p-1 text-ink-subtle hover:bg-white/80 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <textarea
            id="cac-business-description"
            data-testid="cac-business-description"
            rows={2}
            value={description}
            disabled={isSuggesting}
            placeholder="Describe your business and what you sell."
            onChange={(e) => onDescriptionChange(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:cursor-not-allowed disabled:bg-gray-100"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-ink-subtle">
              Or ignore this and pick from the dropdowns below anytime.
            </span>
            <button
              type="button"
              data-testid="cac-suggest-category-btn"
              disabled={!canSuggest}
              onClick={onSuggest}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-primary-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSuggesting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Suggesting…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Suggest category</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              data-testid="cac-suggest-error"
              className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-800"
            >
              {error}
            </p>
          )}
        </div>
      )}

      {appliedHint && (
        <p
          role="status"
          data-testid="cac-ai-applied-hint"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{appliedHint}</span>
        </p>
      )}
    </div>
  );
}
