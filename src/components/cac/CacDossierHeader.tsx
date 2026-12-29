import { Link } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import type { CacApplication } from '@/types/index.ts';
import CacStatusBadge from './CacStatusBadge.tsx';

export type CacWorkflowStage = 1 | 2 | 3 | 4;

interface CacDossierHeaderProps {
  currentStage: CacWorkflowStage;
  title: string;
  subtitle?: string;
  application?: CacApplication | null;
  backTo?: string;
  backLabel?: string;
}

const WORKFLOW_STAGES: ReadonlyArray<{
  stage: CacWorkflowStage;
  label: string;
  shortLabel: string;
}> = [
  { stage: 1, label: 'Name', shortLabel: 'Name' },
  { stage: 2, label: 'Company Info', shortLabel: 'Info' },
  { stage: 3, label: 'Payment', shortLabel: 'Pay' },
  { stage: 4, label: 'Form & Certificate', shortLabel: 'Form' },
];

export default function CacDossierHeader({
  currentStage,
  title,
  subtitle,
  application,
  backTo = '/cac',
  backLabel = 'Apply for CAC',
}: CacDossierHeaderProps) {
  function resolveStageHref(stage: CacWorkflowStage): string | null {
    if (!application) {
      return stage === 1 ? '/cac/search' : null;
    }
    if (stage === 2 && application.status === 'pending_payment') {
      return `/cac/info/${application.id}`;
    }
    if (stage === 3 && application.status === 'pending_payment') {
      return `/cac/pay/${application.id}`;
    }
    if (stage === 4 && application.paymentStatus === 'paid') {
      return application.status === 'awaiting_details' || application.status === 'queried'
        ? `/cac/apply/${application.id}`
        : `/cac/track/${application.id}`;
    }
    return null;
  }

  return (
    <header className="mb-6 border-b border-hairline pb-5 print:hidden">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <Link
            to={backTo}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg pr-2 text-xs font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-lg font-semibold tracking-[-0.015em] text-ink sm:text-[21px]">
              {title}
            </h1>
            {application && <CacStatusBadge status={application.status} />}
          </div>

          {subtitle && (
            <p className="max-w-2xl text-[13.5px] leading-relaxed text-ink-muted">{subtitle}</p>
          )}

          {application && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-ink-subtle">
              <span className="font-medium text-ink">{application.proposedName}</span>
              {application.avCode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11.5px] tabular-nums text-ink-subtle">
                    Ref {application.avCode}
                  </span>
                </>
              )}
              {application.bnNumber && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11.5px] font-medium tabular-nums text-emerald-700">
                    {application.bnNumber}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <nav aria-label="CAC registration progress" className="shrink-0">
          <ol className="flex items-start">
            {WORKFLOW_STAGES.map((item, idx) => {
              const isCompleted = item.stage < currentStage;
              const isActive = item.stage === currentStage;
              const href = resolveStageHref(item.stage);

              const node = (
                <span className="flex w-16 flex-col items-center gap-1.5 sm:w-20">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors ${
                      isActive
                        ? 'bg-primary-600 text-white shadow-[0_1px_3px_rgba(15,17,21,0.18)]'
                        : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'border border-hairline-strong bg-white text-ink-subtle'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      item.stage
                    )}
                  </span>
                  <span
                    className={`text-center text-[11px] leading-tight ${
                      isActive
                        ? 'font-semibold text-ink'
                        : isCompleted
                          ? 'font-medium text-ink-muted'
                          : 'text-ink-subtle'
                    }`}
                  >
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="sm:hidden">{item.shortLabel}</span>
                  </span>
                </span>
              );

              return (
                <li key={item.stage} className="flex items-start">
                  {href && !isActive ? (
                    <Link
                      to={href}
                      className="rounded-xl transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      aria-label={`${item.label} stage`}
                    >
                      {node}
                    </Link>
                  ) : (
                    <div aria-current={isActive ? 'step' : undefined}>
                      {node}
                    </div>
                  )}
                  {idx < WORKFLOW_STAGES.length - 1 && (
                    <span
                      className={`mt-4 h-px w-5 sm:w-8 ${
                        item.stage < currentStage ? 'bg-emerald-500' : 'bg-hairline-strong'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </header>
  );
}
