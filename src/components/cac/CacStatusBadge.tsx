import type { CacStatus } from '@/types/index.ts';
import { CAC_STATUS_META } from './cacData.ts';

interface CacStatusBadgeProps {
  status: CacStatus;
  compact?: boolean;
  subtle?: boolean;
  className?: string;
}

export default function CacStatusBadge({
  status,
  compact = false,
  subtle = false,
  className = '',
}: CacStatusBadgeProps) {
  const meta = CAC_STATUS_META[status];

  if (subtle) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 ${className}`}
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`} aria-hidden="true" />
        <span>{compact ? meta.shortLabel : meta.label}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-5 ${meta.badgeClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
