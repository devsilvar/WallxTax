/**
 * Business Health / Credit Score page (frontend-only, mock data).
 * Backend endpoints do not exist yet — all figures come from
 * src/data/businessHealth.data.ts, shaped like the future API response.
 *
 * Preview the Day-1 (new business) state with ?day1=1 in the URL.
 */

import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { EligibilityCard } from '@/components/business-health/EligibilityCard.tsx';
import { FollowUpTable } from '@/components/business-health/FollowUpTable.tsx';
import { HeroBanner } from '@/components/business-health/HeroBanner.tsx';
import { PillarAccordion } from '@/components/business-health/PillarAccordion.tsx';
import { ScoreCard } from '@/components/business-health/ScoreCard.tsx';
import {
  BUSINESS_HEALTH_COPY,
  BUSINESS_HEALTH_PILLARS,
  DAY_ONE_COPY,
  ELIGIBILITY_SAMPLE,
  FOLLOW_UP_CUSTOMERS,
  SCORE_BANDS,
} from '@/data/businessHealth.data.ts';
import type {
  BusinessHealthPillarId,
  FollowUpCustomer,
} from '@/types/businessHealth.ts';
import {
  computeTotalScore,
  toScoredBands,
  toScoredPillars,
} from '@/utils/businessHealthScoring.ts';

export default function BusinessHealthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  // Day-1 preview flag: /business-health?day1=1
  const isNewBusiness = searchParams.get('day1') === '1';

  const [openPillarId, setOpenPillarId] =
    useState<BusinessHealthPillarId | null>('cash');
  const [refreshed, setRefreshed] = useState(false);
  const [notice, setNotice] = useState('');

  const totalScore = computeTotalScore(BUSINESS_HEALTH_PILLARS);
  const score = isNewBusiness ? null : totalScore;
  const pillars = toScoredPillars(BUSINESS_HEALTH_PILLARS, isNewBusiness);
  const bands = toScoredBands(SCORE_BANDS, score);

  const handleTogglePillar = (id: BusinessHealthPillarId) => {
    // Clicking the open pillar closes it — only one is ever open.
    setOpenPillarId((current) => (current === id ? null : id));
  };

  const handleRequestFinancing = () => {
    setNotice(BUSINESS_HEALTH_COPY.financingNotice);
  };

  const handleDownloadReport = () => {
    setNotice(BUSINESS_HEALTH_COPY.reportNotice);
    // TODO: wire to the real report endpoint when the backend exists.
  };

  const handleSendReminder = (_customer: FollowUpCustomer) => {
    // TODO: wire to the reminder/email endpoint when the backend exists.
    void _customer;
  };

  return (
    <div className='-mx-3 -mt-4 min-h-full bg-[#f5f4fa] px-3 pt-5 font-sans text-[#111827] [line-height:normal] sm:-mx-4 sm:px-4 lg:-mx-6 lg:px-6'>
      <div className='mx-auto flex w-full max-w-[1100px] flex-col gap-5'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <button
            type='button'
            onClick={() =>
              setSearchParams(isNewBusiness ? {} : { day1: '1' })
            }
            aria-pressed={isNewBusiness}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c3aed] ${
              isNewBusiness
                ? 'border-[#7c3aed] bg-[#7c3aed] text-white'
                : 'border-[#c4b5fd] bg-white text-[#5b21b6] hover:bg-[#f5f3ff]'
            }`}
          >
            {isNewBusiness ? 'Viewing Day 1 — switch to scored' : 'Preview Day 1 state'}
          </button>
          <div className='text-[12px] font-semibold text-[#5f6472]'>
            Sample data · NGN ₦
          </div>
        </div>

        <HeroBanner
          title={BUSINESS_HEALTH_COPY.heroTitle}
          paragraph={BUSINESS_HEALTH_COPY.heroParagraph}
          timestamp={
            refreshed
              ? BUSINESS_HEALTH_COPY.refreshedTimestamp
              : BUSINESS_HEALTH_COPY.defaultTimestamp
          }
          onRefresh={() => setRefreshed(true)}
        />

        <div className='flex flex-wrap gap-5'>
          <ScoreCard
            score={score}
            rating={isNewBusiness ? DAY_ONE_COPY.rating : ELIGIBILITY_SAMPLE.rating}
            summary={
              isNewBusiness ? DAY_ONE_COPY.summary : ELIGIBILITY_SAMPLE.summary
            }
            bands={bands}
          />
          <EligibilityCard
            amount={
              isNewBusiness ? DAY_ONE_COPY.amount : ELIGIBILITY_SAMPLE.amount
            }
            averageMonthlyInflow={
              isNewBusiness ? DAY_ONE_COPY.inflow : ELIGIBILITY_SAMPLE.averageMonthlyInflow
            }
            estimateNote={BUSINESS_HEALTH_COPY.eligibilityEstimate}
            requestFinancingLabel={BUSINESS_HEALTH_COPY.requestFinancing}
            downloadReportLabel={BUSINESS_HEALTH_COPY.downloadReport}
            notice={notice}
            isNew={isNewBusiness}
            scoreDrop={
              isNewBusiness
                ? null
                : {
                    heading: BUSINESS_HEALTH_COPY.scoreDropNote,
                    body: BUSINESS_HEALTH_COPY.scoreDropBody,
                    linkLabel: BUSINESS_HEALTH_COPY.scoreDropLink,
                  }
            }
            onRequestFinancing={handleRequestFinancing}
            onDownloadReport={handleDownloadReport}
          />
        </div>

        <PillarAccordion
          pillars={pillars}
          headTitle={BUSINESS_HEALTH_COPY.pillarHeadTitle}
          headHint={BUSINESS_HEALTH_COPY.pillarHeadHint}
          footerNote={BUSINESS_HEALTH_COPY.pillarFooter}
          openPillarId={openPillarId}
          onToggle={handleTogglePillar}
        />

        {!isNewBusiness && (
          <FollowUpTable
            customers={FOLLOW_UP_CUSTOMERS}
            title={BUSINESS_HEALTH_COPY.followUpTitle}
            subtitle={BUSINESS_HEALTH_COPY.followUpSubtitle}
            actionLabel={BUSINESS_HEALTH_COPY.sendReminder}
            onSendReminder={handleSendReminder}
          />
        )}
      </div>
    </div>
  );
}
