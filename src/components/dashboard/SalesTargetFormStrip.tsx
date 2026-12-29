import { useState, type FormEvent } from 'react';
import { Sparkles } from 'lucide-react';

import Button from '@/components/ui/Button.tsx';
import { formatNgn } from '@/lib/format.ts';
import { parseTargetAmountInput } from '@/utils/salesTarget.ts';

import { TargetHitIcon } from './TargetHitIcon.tsx';

type SalesTargetFormStripProps = {
  monthName: string;
  initialAmount: number | null;
  suggestion: number | null;
  isEditing: boolean;
  isSaving: boolean;
  serverError: string | null;
  onClearServerError: () => void;
  onSubmitAmount: (amount: number) => Promise<boolean>;
  onCancelEdit?: () => void;
};

/**
 * Compact form strip for setting a new monthly sales target or editing an
 * existing one on a luminous pearl-lavender surface matching the progress view.
 * Pre-fills only in edit mode; history suggestion appears as a clickable chip.
 */
export function SalesTargetFormStrip({
  monthName,
  initialAmount,
  suggestion,
  isEditing,
  isSaving,
  serverError,
  onClearServerError,
  onSubmitAmount,
  onCancelEdit,
}: SalesTargetFormStripProps) {
  const [inputValue, setInputValue] = useState<string>(
    isEditing && initialAmount !== null ? String(initialAmount) : ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const displayedError = validationError ?? serverError;
  const titleText = isEditing
    ? `Update ${monthName} sales target`
    : `Set a ${monthName} sales target`;

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const parsed = parseTargetAmountInput(inputValue);
    if (parsed.error || parsed.value === null) {
      setValidationError(parsed.error);
      return;
    }
    setValidationError(null);
    await onSubmitAmount(parsed.value);
  }

  function handleChange(nextValue: string): void {
    setInputValue(nextValue);
    if (validationError) setValidationError(null);
    if (serverError) onClearServerError();
  }

  function handleApplySuggestion(): void {
    if (suggestion === null) return;
    setInputValue(String(suggestion));
    setValidationError(null);
    if (serverError) onClearServerError();
  }

  return (
    <div className='type-brand font-heading rounded-2xl border border-primary-200/80 bg-gradient-to-br from-white via-[#fbf9ff] to-[#f2ecff] px-4 py-4 sm:px-5 shadow-xs'>
      <form
        onSubmit={handleSubmit}
        noValidate
        className='flex flex-col sm:flex-row sm:items-center gap-3'
      >
        <div className='flex items-center gap-2.5 min-w-0 shrink-0'>
          <span className='flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary-600 to-primary-800 text-white shadow-xs shrink-0'>
            <TargetHitIcon className='h-5 w-5' />
          </span>
          <label
            htmlFor='sales-target-amount-input'
            className='text-sm font-semibold text-gray-900 tracking-tight'
          >
            {titleText}
          </label>
        </div>

        <div className='flex items-center gap-2 flex-1 min-w-0'>
          <div className='relative flex-1 min-w-0'>
            <span
              aria-hidden='true'
              className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-primary-700/75'
            >
              ₦
            </span>
            <input
              id='sales-target-amount-input'
              type='number'
              inputMode='decimal'
              step='any'
              min='1'
              placeholder='e.g. 500000'
              value={inputValue}
              disabled={isSaving}
              onChange={(e) => handleChange(e.target.value)}
              aria-invalid={displayedError ? true : undefined}
              aria-describedby={
                displayedError ? 'sales-target-error' : undefined
              }
              className='w-full min-h-[38px] rounded-xl border border-primary-200/90 bg-white pl-7 pr-3 py-1.5 text-sm font-semibold text-gray-900 tabular-nums placeholder:text-gray-400 shadow-2xs focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20'
            />
          </div>

          <Button
            type='submit'
            size='sm'
            variant='primary'
            isLoading={isSaving}
            className='shrink-0 min-h-[38px]'
          >
            Save
          </Button>

          {isEditing && onCancelEdit && (
            <Button
              type='button'
              size='sm'
              variant='ghost'
              subscriptionExempt={true}
              disabled={isSaving}
              onClick={onCancelEdit}
              className='shrink-0 min-h-[38px] text-gray-600 hover:bg-primary-100/60 hover:text-gray-900'
            >
              Cancel
            </Button>
          )}
        </div>
      </form>

      {displayedError && (
        <p
          id='sales-target-error'
          role='alert'
          className='mt-2.5 text-xs font-medium text-rose-600'
        >
          {displayedError}
        </p>
      )}

      {!isEditing && suggestion !== null && (
        <div className='mt-3 flex items-center'>
          <button
            type='button'
            onClick={handleApplySuggestion}
            className='inline-flex items-center gap-1.5 rounded-full border border-primary-200/90 bg-white px-3 py-1 text-[11px] font-medium text-primary-700 shadow-2xs hover:bg-primary-50 hover:border-primary-300 transition-colors cursor-pointer'
          >
            <Sparkles
              className='h-3 w-3 shrink-0 text-primary-600'
              aria-hidden='true'
            />
            <span>
              Based on your last 3 months: ~{formatNgn(suggestion, true)}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
