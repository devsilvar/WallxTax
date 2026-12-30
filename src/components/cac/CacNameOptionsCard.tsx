import { AlertTriangle, CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';

import { evaluateClientNamePrecheck } from '@/components/cac/cacData.ts';
import {
  validateNoDuplicateNames,
  validateProposedBusinessName,
  type DuplicateNameErrors,
} from '@/components/cac/cacValidation.ts';

type CacNameOptionsCardProps = {
  names: readonly [string, string, string];
  filledNamesCount: number;
  anyNameHasQualifier: boolean;
  duplicateErrors?: DuplicateNameErrors;
  onNameChange: (index: number, value: string) => void;
};

type LiveIssue = {
  tone: 'ok' | 'warn' | 'block';
  message: string;
  isDuplicate?: boolean;
};

const OPTION_LABELS = ['First choice', 'Second choice', 'Third choice'] as const;
const OPTION_PLACEHOLDERS = [
  'e.g. Kolawole Fresh Foods Enterprises',
  'A clearly different second idea (optional)',
  'A third fallback — optional',
] as const;

function resolveBoxIssue(name: string, duplicateMessage?: string): LiveIssue | null {
  if (duplicateMessage) {
    return { tone: 'block', message: duplicateMessage, isDuplicate: true };
  }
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

function getBoxBorderClass(issue: LiveIssue | null, index: number): string {
  if (issue?.tone === 'block') return 'border-danger-200 bg-danger-50/40';
  if (issue?.tone === 'warn') return 'border-warning-200 bg-warning-50/30';
  if (index === 0) return 'border-primary-200 bg-primary-50/20';
  return 'border-hairline bg-canvas/40';
}

/**
 * Step 1A card collecting 1-3 ranked CAC Business Name choices with live
 * duplicate-name detection, restricted-word prechecks, and qualifier feedback.
 */
export function CacNameOptionsCard({
  names,
  filledNamesCount,
  anyNameHasQualifier,
  duplicateErrors,
  onNameChange,
}: CacNameOptionsCardProps) {
  const resolvedDuplicates = duplicateErrors ?? validateNoDuplicateNames(names);

  return (
    <section
      aria-label="Enter up to 3 business name choices"
      className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary-700">
            Step 1A · Your Business Name Options
          </p>
          <h2 className="mt-0.5 font-heading text-sm font-semibold text-ink sm:text-base">
            Up to 3 choices, in order of preference
          </h2>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-ink-muted">
        Only your first choice is checked and registered as primary; choices 2 and 3 act as
        fallbacks if CAC needs an alternative.
      </p>

      <div className="space-y-2.5">
        {names.map((name, idx) => {
          const dupMsg = resolvedDuplicates[idx];
          const issue = resolveBoxIssue(name, dupMsg);
          const errorId = `cac-name-option-${idx + 1}-error`;
          const hasInlineError = Boolean(issue && issue.tone !== 'ok');

          return (
            <div
              key={idx}
              className={`rounded-xl border p-3 transition-colors ${getBoxBorderClass(issue, idx)}`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-heading text-[12px] font-bold ${
                    idx === 0 ? 'bg-primary-700 text-white' : 'bg-ink/10 text-ink'
                  }`}
                >
                  {idx + 1}
                </span>
                <label htmlFor={`cac-name-option-${idx + 1}`} className="sr-only">
                  {OPTION_LABELS[idx]}
                </label>
                <input
                  id={`cac-name-option-${idx + 1}`}
                  name={`nameOption${idx + 1}`}
                  type="text"
                  value={name}
                  onChange={(e) => onNameChange(idx, e.target.value)}
                  placeholder={OPTION_PLACEHOLDERS[idx]}
                  required={idx === 0}
                  aria-invalid={issue?.tone === 'block' ? true : undefined}
                  aria-describedby={hasInlineError ? errorId : undefined}
                  className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 text-sm text-ink placeholder:text-ink-subtle focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
                {issue && (
                  <span className="shrink-0" title={issue.message}>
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
              {hasInlineError && issue && (
                <p
                  id={errorId}
                  role={issue.isDuplicate || idx === 0 ? 'alert' : undefined}
                  data-testid={
                    issue.isDuplicate ? `cac-name-duplicate-error-${idx + 1}` : undefined
                  }
                  className={`mt-1.5 pl-9 text-[11.5px] leading-relaxed ${
                    issue.tone === 'block' ? 'font-medium text-danger-700' : 'text-ink-muted'
                  }`}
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

        {filledNamesCount > 0 && !anyNameHasQualifier && (
          <p
            data-testid="cac-qualifier-hint"
            className="rounded-lg border border-warning-200 bg-warning-50/60 px-3 py-2 text-[11.5px] leading-relaxed text-warning-900"
          >
            End at least one name with a qualifier like{' '}
            <strong className="font-medium">Enterprises</strong>,{' '}
            <strong className="font-medium">Ventures</strong>,{' '}
            <strong className="font-medium">Trading</strong>, or{' '}
            <strong className="font-medium">Services</strong>.
          </p>
        )}
      </div>

      <div className="border-t border-hairline pt-3">
        <p className="text-[11.5px] text-ink-muted">
          We automatically screen your first choice when you continue.
        </p>
      </div>
    </section>
  );
}
