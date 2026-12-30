/**
 * "Why is my score this?" accordion. One pillar open at a time; the parent
 * owns the open state so the Day-1 preview can reset it.
 */

import type { BusinessHealthPillarId, ScoredPillar } from '@/types/businessHealth.ts';

import { PillarRow } from './PillarRow.tsx';

type PillarAccordionProps = {
  pillars: ScoredPillar[];
  headTitle: string;
  headHint: string;
  footerNote: string;
  openPillarId: BusinessHealthPillarId | null;
  onToggle: (id: BusinessHealthPillarId) => void;
};

export function PillarAccordion({
  pillars,
  headTitle,
  headHint,
  footerNote,
  openPillarId,
  onToggle,
}: PillarAccordionProps) {
  return (
    <section className='overflow-hidden rounded-[14px] border border-[#eeecf5] bg-white'>
      <div className='flex flex-wrap items-center justify-between gap-2 bg-[linear-gradient(90deg,#5b1a8c,#312e81,#3b0764)] px-5 py-4 text-white'>
        <h2 className='text-[14px] font-bold'>{headTitle}</h2>
        <span className='text-[12px] text-[#ddd6fe]'>{headHint}</span>
      </div>
      {pillars.map((pillar) => (
        <PillarRow
          key={pillar.id}
          pillar={pillar}
          isOpen={openPillarId === pillar.id}
          onToggle={onToggle}
        />
      ))}
      <p className='m-0 px-5 py-3.5 text-[12px] leading-[1.6] text-[#5f6472]'>
        {footerNote}
      </p>
    </section>
  );
}
