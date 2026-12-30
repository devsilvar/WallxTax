/**
 * Shared types for the Business Health / Credit Score page.
 * Shaped like the future API response so the mock data module can be
 * swapped for a real fetch without touching the components.
 */

export type BusinessHealthPillarId =
  | 'cash'
  | 'profit'
  | 'sales'
  | 'debt'
  | 'customers'
  | 'tax';

export type BusinessHealthMetric = {
  label: string;
  /** Pre-formatted display value, e.g. "+₦86,400" or "2.1". "—" when unscored. */
  value: string;
};

export type BusinessHealthPillar = {
  id: BusinessHealthPillarId;
  name: string;
  /** Percentage of the total score this pillar contributes (weights sum to 100). */
  weight: number;
  /** Pillar score 0–100. */
  value: number;
  dataSource: string;
  improvementTip: string;
  metrics: BusinessHealthMetric[];
};

export type ScoreBand = {
  min: number;
  max: number;
  /** Display range, e.g. "1–34%". */
  range: string;
  label: string;
  /** Optional confidence note, e.g. "No confidence". */
  confidenceNote: string;
  ink: string;
  activeBackground: string;
};

export type FollowUpCustomer = {
  id: string;
  name: string;
  /** Overdue amount in whole naira. */
  overdueAmount: number;
  daysLate: number;
};

/** Derived, render-ready pillar row (see utils/businessHealthScoring.ts). */
export type ScoredPillar = {
  id: BusinessHealthPillarId;
  name: string;
  weight: number;
  /** "62%" or "No data" when unscored. */
  percentLabel: string;
  /** "15.5 of 25 pts" — one decimal, or "" when unscored. */
  pointsLabel: string;
  barColor: string;
  /** Bar fill width 0–100 (0 when unscored). */
  barWidthPercent: number;
  metrics: BusinessHealthMetric[];
  dataSource: string;
  improvementTip: string;
};

/** Derived, render-ready band (see utils/businessHealthScoring.ts). */
export type ScoredBand = {
  rangeLabel: string;
  label: string;
  confidenceNote: string;
  ink: string;
  borderColor: string;
  background: string;
};
