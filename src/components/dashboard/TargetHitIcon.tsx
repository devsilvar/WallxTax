type TargetHitIconProps = {
  className?: string;
};

/**
 * Bullseye target with an arrow hitting the center. Styled to match
 * Lucide's 24x24 2px-stroke icon grid.
 */
export function TargetHitIcon({ className = 'h-4 w-4' }: TargetHitIconProps) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={2}
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      className={className}
    >
      <path d='M18.71 11.3A8.5 8.5 0 1 1 12.7 5.29' />
      <path d='M15.18 12.67A4.75 4.75 0 1 1 11.33 8.82' />
      <circle cx='10.5' cy='13.5' r='1.75' fill='currentColor' stroke='none' />
      <path d='M21 3 10.5 13.5' />
      <path d='M17.5 3v3.5H21' />
    </svg>
  );
}
