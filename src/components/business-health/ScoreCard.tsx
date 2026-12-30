/**
 * "Credit-confidence score" card: gauge + rating text + band strip.
 */

import type { ScoredBand } from '@/types/businessHealth.ts';

import { ScoreBands } from './ScoreBands.tsx';
import { ScoreGauge } from './ScoreGauge.tsx';

type ScoreCardProps = {
  /** Total score 0–100, or null for the Day-1 (unscored) state. */
  score: number | null;
  rating: string;
  summary: string;
  bands: ScoredBand[];
};

export function ScoreCard({ score, rating, summary, bands }: ScoreCardProps) {
  return (
    <section className='flex min-w-0 flex-[2_1_320px] flex-col gap-5 rounded-[14px] border border-[#eeecf5] bg-white p-6 shadow-sm transition-shadow hover:shadow-md'>
      <h2 className='text-[15px] font-bold'>Credit-confidence score</h2>
      <div className='flex flex-wrap items-center gap-6'>
        <ScoreGauge score={score} />
        <div className='min-w-0 flex-1 basis-[220px]'>
          <div className='text-[22px] font-extrabold text-[#6d28d9]'>{rating}</div>
          <p className='mt-2 text-[13px] leading-[1.6] text-[#4b5563]'>{summary}</p>
        </div>
      </div>
      <ScoreBands bands={bands} />
    </section>
  );
}
