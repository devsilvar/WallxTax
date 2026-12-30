import { CheckCircle2, Lightbulb } from 'lucide-react';

import type { CacNameGuideRule } from '@/components/cac/cacData.ts';

type CacNameTipsCardProps = {
  rules: readonly CacNameGuideRule[];
};

/**
 * Concise 3-rule CAC business naming checklist displayed on Stage 1.
 */
export function CacNameTipsCard({ rules }: CacNameTipsCardProps) {
  return (
    <section
      aria-label="How to choose a name CAC will approve"
      data-testid="cac-name-tips"
      className="rounded-2xl border border-primary-100 bg-primary-50/45 p-5"
    >
      <div className="flex items-center gap-2">
        <Lightbulb className="h-4 w-4 shrink-0 text-primary-700" aria-hidden="true" />
        <h2 className="font-heading text-sm font-semibold text-ink">
          3 quick rules for CAC name approval
        </h2>
      </div>
      <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink">
        {rules.map((item) => (
          <li key={item.id} className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-1 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>
              <strong className="font-semibold text-ink">{item.rule}:</strong>{' '}
              <span className="text-ink-muted">{item.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
