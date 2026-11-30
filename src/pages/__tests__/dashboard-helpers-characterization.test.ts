import { describe, it, expect } from 'vitest';
import { formatDate } from '@/lib/format';
import {
 formatMerchantId,
 maskBvn,
 formatMonth,
 getCreditDueStatus,
 getTimeBucket,
 getGreetingLabel,
 getHealthScore,
} from '../Dashboard.helpers.tsx';

describe('dashboard helpers characterization (pre-extraction behavior)', () => {
 it('formatMerchantId maps stored PMTW form to display form', () => {
 expect(formatMerchantId('PMTW0000001')).toBe('PMT-0000001');
 expect(formatMerchantId(null)).toBe('PMT-0000000');
 expect(formatMerchantId(undefined)).toBe('PMT-0000000');
 });

 it('maskBvn shows last 4 when masked, full when revealed', () => {
 expect(maskBvn('12345678901', false)).toBe('•••••••8901');
 expect(maskBvn('12345678901', true)).toBe('12345678901');
 expect(maskBvn(null, false)).toBe('•••••••••••');
 });

 it('formatDate and formatMonth render en-NG dates', () => {
 expect(formatDate('2026-01-15')).toContain('Jan');
 expect(formatMonth('2026-01-15')).toContain('Jan');
 });

 it('getCreditDueStatus labels paid and written_off', () => {
 expect(getCreditDueStatus('2026-01-01', 'paid').label).toBe('Settled');
 expect(getCreditDueStatus('2026-01-01', 'written_off').label).toBe('Written Off');
 });

 it('getTimeBucket buckets hours', () => {
 expect(getTimeBucket(3)).toBe('night');
 expect(getTimeBucket(6)).toBe('sunrise');
 expect(getTimeBucket(10)).toBe('midday');
 expect(getTimeBucket(18)).toBe('sunset');
 expect(getTimeBucket(22)).toBe('night');
 });

 it('getGreetingLabel returns a non-empty greeting', () => {
 expect(typeof getGreetingLabel()).toBe('string');
 expect(getGreetingLabel().length).toBeGreaterThan(0);
 });

 it('getHealthScore returns Getting started for empty lifetime', () => {
 const result = getHealthScore(undefined, 0);
 expect(result.label).toBe('Getting started');
 expect(result.score).toBe(0);
 });

 it('getHealthScore rewards sales, reports, and zero unpaid', () => {
 const result = getHealthScore(
 { totalSales: 1000, totalExpenses: 100, totalTaxPayable: 50, reportsCount: 2 },
 0,
 );
 expect(result.score).toBe(100);
 expect(result.label).toBe('Excellent');
 });
});
