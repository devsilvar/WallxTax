/**
 * "Where you stand" band strip under the gauge.
 * The active band gets its ink border, tinted background and " · You".
 */

import type { ScoredBand } from '@/types/businessHealth.ts';

type ScoreBandsProps = {
  bands: ScoredBand[];
};

export function ScoreBands({ bands }: ScoreBandsProps) {
  return (
    <div>
      <div className='mb-2 text-[12px] font-bold'>Where you stand</div>
      <div className='flex flex-wrap gap-2'>
        {bands.map((band) => (
          <div
            key={band.rangeLabel}
            className='flex-1 basis-[130px] rounded-[10px] border p-[9px_10px] transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0'
            style={{ borderColor: band.borderColor, background: band.background }}
          >
            <div
              className='text-[11px] font-bold'
              style={{ color: band.ink }}
            >
              {band.rangeLabel}
            </div>
            <div className='mt-[3px] text-[12px] font-semibold'>{band.label}</div>
            <div className='text-[11px] text-[#5f6472]'>{band.confidenceNote}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
