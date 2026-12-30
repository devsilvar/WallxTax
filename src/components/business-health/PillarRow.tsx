/**
 * One pillar row in the accordion: name + weight, score bar, points.
 * Expands to a detail panel when open. The bar animates in on mount and
 * a chevron rotates to show the open state.
 */

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

import type { ScoredPillar } from '@/types/businessHealth.ts';

type PillarRowProps = {
  pillar: ScoredPillar;
  isOpen: boolean;
  onToggle: (id: ScoredPillar['id']) => void;
};

export function PillarRow({ pillar, isOpen, onToggle }: PillarRowProps) {
  const panelId = `pillar-panel-${pillar.id}`;

  // Bars grow from 0 to their value on mount for a livelier first paint.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className='border-b border-[#eeecf5]'>
      <button
        type='button'
        onClick={() => onToggle(pillar.id)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        className={`flex w-full flex-wrap items-center gap-3 border-0 bg-white p-4 px-5 text-left text-[#111827] transition-colors hover:bg-[#faf9fe] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#7c3aed] ${
          isOpen ? 'bg-[#faf9fe]' : ''
        }`}
      >
        <span className='min-w-0 flex-1 basis-[180px]'>
          <span className='block text-[13px] font-bold'>{pillar.name}</span>
          <span className='mt-[3px] block text-[11px] text-[#5f6472]'>
            {pillar.weight}% of your score
          </span>
        </span>
        <span className='h-2 flex-[3_1_180px] overflow-hidden rounded-full bg-[#eeecf5]'>
          <span
            className='block h-2 rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none'
            style={{
              width: mounted ? `${pillar.barWidthPercent}%` : '0%',
              backgroundColor: pillar.barColor,
            }}
          />
        </span>
        <span className='w-[90px] shrink-0 grow-0 basis-[90px] text-right'>
          <span className='block text-[15px] font-extrabold'>
            {pillar.percentLabel}
          </span>
          <span className='block text-[11px] text-[#5f6472]'>
            {pillar.pointsLabel}
          </span>
        </span>
        <ChevronDown
          aria-hidden='true'
          className={`h-4 w-4 shrink-0 text-[#5f6472] transition-transform duration-300 motion-reduce:transition-none ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && (
        <div
          id={panelId}
          className='flex flex-wrap gap-4 bg-[#faf9fe] p-4 px-5'
        >
          <div className='flex flex-[2_1_260px] flex-wrap gap-2.5'>
            {pillar.metrics.map((metric) => (
              <div
                key={metric.label}
                className='flex-1 basis-[130px] rounded-[10px] border border-[#eeecf5] bg-white p-3 transition-shadow hover:shadow-sm'
              >
                <div className='text-[11px] text-[#5f6472]'>{metric.label}</div>
                <div className='mt-1 text-[17px] font-extrabold'>
                  {metric.value}
                </div>
              </div>
            ))}
          </div>
          <div className='flex-1 basis-[220px] text-[12px] leading-[1.6]'>
            <div className='font-bold'>Data used</div>
            <div className='text-[#4b5563]'>{pillar.dataSource}</div>
            <div className='mt-2.5 font-bold'>How to improve</div>
            <div className='text-[#4b5563]'>{pillar.improvementTip}</div>
          </div>
        </div>
      )}
    </div>
  );
}
