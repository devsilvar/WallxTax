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
  { stage: 1, label: 'Name Check', shortLabel: 'Name' },
  { stage: 2, label: 'Single Fee', shortLabel: 'Fee' },
  { stage: 3, label: 'Form & KYC', shortLabel: 'Forms' },
  { stage: 4, label: 'Certificate', shortLabel: 'Track' },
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
    if (stage === 1 && application.status === 'pending_payment') {
      return '/cac/search';
    }
    if (stage === 2 && application.status === 'pending_payment') {
      return `/cac/pay/${application.id}`;
    }
    if (stage === 3 && application.paymentStatus === 'paid' && application.status === 'awaiting_details') {
      return `/cac/apply/${application.id}`;
    }
    if (stage === 4 && application.paymentStatus === 'paid') {
      return `/cac/track/${application.id}`;
    }
    return null;
  }

  return (
    <header className="mb-6 border-b border-[#e6e8ec] pb-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition-colors hover:text-[#0f1115] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-lg font-semibold tracking-[-0.015em] text-[#0f1115] sm:text-[21px]">
              {title}
            </h1>
            {application && <CacStatusBadge status={application.status} />}
          </div>

          {subtitle && (
            <p className="max-w-2xl text-[13px] leading-relaxed text-gray-600">{subtitle}</p>
          )}

          {application && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-gray-500">
              <span className="font-medium text-gray-800">{application.proposedName}</span>
              {application.avCode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11.5px] tabular-nums text-gray-600">
                    {application.avCode}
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
          <ol className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {WORKFLOW_STAGES.map((item, idx) => {
              const isCompleted = item.stage < currentStage;
              const isActive = item.stage === currentStage;
              const href = resolveStageHref(item.stage);

              const content = (
                <span
                  className={`inline-flex min-h-[34px] items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border-transparent bg-primary-600 text-white shadow-sm'
                      : isCompleted
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-[#e6e8ec] bg-white text-gray-400'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'border border-gray-300 text-gray-500'
                    }`}
                  >
                    {isCompleted ? <Check className="h-3 w-3" aria-hidden="true" /> : item.stage}
                  </span>
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.shortLabel}</span>
                </span>
              );

              return (
                <li key={item.stage} className="flex items-center gap-1">
                  {href && !isActive ? (
                    <Link
                      to={href}
                      className="rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div aria-current={isActive ? 'step' : undefined}>{content}</div>
                  )}
                  {idx < WORKFLOW_STAGES.length - 1 && (
                    <span className="h-px w-4 bg-gray-200" aria-hidden="true" />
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
