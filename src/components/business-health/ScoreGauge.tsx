/**
 * Circular gauge for the credit-confidence score.
 * A 270° arc (rotated 135°) drawn with two SVG circles; the value circle's
 * dash length follows the score. Values from the design reference exactly.
 */

import { gaugeDash } from '@/utils/businessHealthScoring.ts';

type ScoreGaugeProps = {
  /** Total score 0–100, or null for the Day-1 (unscored) state. */
  score: number | null;
};

export function ScoreGauge({ score }: ScoreGaugeProps) {
  const display = score === null ? '—' : String(score);
  const ariaLabel =
    score === null
      ? 'Business health score gauge, not scored yet'
      : `Business health score gauge, ${score} out of 100 percent`;

  return (
    <div className='relative mx-auto h-[210px] w-[220px]'>
      <svg
        width='220'
        height='220'
        viewBox='0 0 220 220'
        role='img'
        aria-label={ariaLabel}
      >
        <circle
          cx='110'
          cy='110'
          r='90'
          fill='none'
          stroke='#eeecf5'
          strokeWidth='18'
          strokeLinecap='round'
          strokeDasharray='424.1 565.5'
          transform='rotate(135 110 110)'
        />
        <circle
          cx='110'
          cy='110'
          r='90'
          fill='none'
          stroke='#7c3aed'
          strokeWidth='18'
          strokeLinecap='round'
          strokeDasharray={gaugeDash(score)}
          transform='rotate(135 110 110)'
        />
      </svg>
      <div className='absolute left-0 right-0 top-[68px] text-center'>
        <div className='text-[52px] font-extrabold leading-none'>{display}</div>
        <div className='mt-1 text-[12px] text-[#5f6472]'>out of 100%</div>
      </div>
    </div>
  );
}
