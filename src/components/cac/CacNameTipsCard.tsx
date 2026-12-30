import { Lightbulb } from 'lucide-react';

import type { CacNameGuideRule } from '@/components/cac/cacData.ts';

type CacNameTipsCardProps = {
  rules: readonly CacNameGuideRule[];
};

/**
 * Displays the owner-approved 4-point numbered tips for choosing a CAC Business Name.
 */
export function CacNameTipsCard({ rules }: CacNameTipsCardProps) {
  return (
    <section
      aria-label="Tips for Choosing a CAC-Approved Business Name"
      data-testid="cac-name-tips"
      className="rounded-2xl border border-primary-100 bg-primary-50/45 p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Lightbulb className="h-4 w-4 shrink-0 text-primary-700" aria-hidden="true" />
        <h2 className="font-heading text-sm font-semibold text-ink sm:text-base">
          Tips for Choosing a CAC-Approved Business Name
        </h2>
      </div>
      <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-ink">
        {rules.map((item) => (
          <li key={item.id}>{item.text}</li>
        ))}
      </ol>
    </section>
  );
}
