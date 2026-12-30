/**
 * Pure scoring functions for the Business Health page.
 * No side effects, no React — trivially unit-testable.
 */

import type {
  BusinessHealthPillar,
  ScoreBand,
  ScoredBand,
  ScoredPillar,
} from '@/types/businessHealth.ts';

const HAIRLINE = '#eeecf5';

/** Circumference constants for the gauge SVG (r = 90 → full circle ≈ 565.5). */
const GAUGE_FULL_CIRCUMFERENCE = 565.5;
/** The gauge draws a 270° arc, so a full score covers 424.1 of 565.5. */
const GAUGE_ARC_LENGTH = 424.1;

/**
 * Total score = rounded sum of weight × value / 100 across all pillars.
 * For the current sample data this is 68 — derived, never hard-coded.
 */
export function computeTotalScore(pillars: BusinessHealthPillar[]): number {
  return Math.round(
    pillars.reduce((sum, pillar) => sum + (pillar.weight * pillar.value) / 100, 0)
  );
}

/**
 * Stroke dasharray for the gauge value circle.
 * Returns a zero-length arc when the business is unscored.
 */
export function gaugeDash(score: number | null): string {
  const filled = score === null ? 0 : (GAUGE_ARC_LENGTH * score) / 100;
  return `${filled.toFixed(1)} ${GAUGE_FULL_CIRCUMFERENCE}`;
}

/** Bar colour rule: ≥66 green, 50–65 violet, <50 amber. */
export function pillarBarColor(value: number): string {
  if (value >= 66) return '#059669';
  if (value >= 50) return '#7c3aed';
  return '#d97706';
}

/** Map raw pillars to render-ready rows. `isNew` renders the Day-1 state. */
export function toScoredPillars(
  pillars: BusinessHealthPillar[],
  isNew: boolean
): ScoredPillar[] {
  return pillars.map((pillar) => ({
    id: pillar.id,
    name: pillar.name,
    weight: pillar.weight,
    percentLabel: isNew ? 'No data' : `${pillar.value}%`,
    pointsLabel: isNew
      ? ''
      : `${((pillar.weight * pillar.value) / 100).toFixed(1)} of ${pillar.weight} pts`,
    barColor: pillarBarColor(pillar.value),
    barWidthPercent: isNew ? 0 : pillar.value,
    metrics: pillar.metrics.map((metric) => ({
      label: metric.label,
      value: isNew ? '—' : metric.value,
    })),
    dataSource: pillar.dataSource,
    improvementTip: pillar.improvementTip,
  }));
}

/**
 * Map bands to render-ready rows. The band containing `total` gets its ink
 * border, active background, and " · You" after the range. An unscored
 * business (total === null) has no active band.
 */
export function toScoredBands(
  bands: ScoreBand[],
  total: number | null
): ScoredBand[] {
  return bands.map((band) => {
    const isActive = total !== null && total >= band.min && total <= band.max;
    return {
      rangeLabel: `${band.range}${isActive ? ' · You' : ''}`,
      label: band.label,
      confidenceNote: band.confidenceNote,
      ink: band.ink,
      borderColor: isActive ? band.ink : HAIRLINE,
      background: isActive ? band.activeBackground : '#ffffff',
    };
  });
}
