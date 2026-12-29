import { describe, it, expect } from 'vitest';

import { SALES_TARGET_MAX_AMOUNT, SALES_TARGET_STATUS } from '@/constants/salesTarget.ts';
import {
  computeSalesTargetMetrics,
  formatTargetMonthName,
  parseTargetAmountInput,
} from '../salesTarget.ts';

describe('salesTarget utils', () => {
  describe('formatTargetMonthName', () => {
    it('formats YYYY-MM keys in UTC', () => {
      expect(formatTargetMonthName('2026-12')).toBe('December');
      expect(formatTargetMonthName('2026-01')).toBe('January');
      expect(formatTargetMonthName('bad')).toBe('this month');
      expect(formatTargetMonthName('2026-13')).toBe('this month');
    });
  });

  describe('parseTargetAmountInput', () => {
    it('parses valid amounts and strips commas/spaces/currency symbols', () => {
      expect(parseTargetAmountInput('500000')).toEqual({ value: 500000, error: null });
      expect(parseTargetAmountInput(' ₦500,000.50 ')).toEqual({
        value: 500000.5,
        error: null,
      });
      expect(parseTargetAmountInput(String(SALES_TARGET_MAX_AMOUNT))).toEqual({
        value: SALES_TARGET_MAX_AMOUNT,
        error: null,
      });
    });

    it('rejects empty, invalid, zero, negative, and over-max amounts', () => {
      expect(parseTargetAmountInput('').error).toBeTruthy();
      expect(parseTargetAmountInput('abc').error).toBeTruthy();
      expect(parseTargetAmountInput('0').error).toBeTruthy();
      expect(parseTargetAmountInput('-50').error).toBeTruthy();
      expect(parseTargetAmountInput('1000000000').error).toBeTruthy();
    });
  });

  describe('computeSalesTargetMetrics', () => {
    it('returns null when target is null', () => {
      expect(
        computeSalesTargetMetrics({
          month: '2026-12',
          target: null,
          monthToDateSales: 100000,
          daysInMonth: 31,
          dayOfMonth: 15,
          suggestion: null,
        })
      ).toBeNull();
    });

    it('marks On track when actual >= 95% of expected pace (64% at day 15/30)', () => {
      const m = computeSalesTargetMetrics({
        month: '2026-11',
        target: { amount: 500000, setAt: '2026-11-01T00:00:00Z' },
        monthToDateSales: 320000,
        daysInMonth: 30,
        dayOfMonth: 15,
        suggestion: null,
      });
      expect(m?.percentRounded).toBe(64);
      expect(m?.status).toBe(SALES_TARGET_STATUS.ON_TRACK);
      expect(m?.statusLabel).toBe('On track');
      expect(m?.tone).toBe('emerald');
      expect(m?.daysLeft).toBe(15);
      expect(m?.projectedAmount).toBe(640000);
    });

    it('marks Behind when actual is >= 70% and < 95% of expected pace (50% at day 20/30)', () => {
      const m = computeSalesTargetMetrics({
        month: '2026-11',
        target: { amount: 500000, setAt: '2026-11-01T00:00:00Z' },
        monthToDateSales: 250000,
        daysInMonth: 30,
        dayOfMonth: 20,
        suggestion: null,
      });
      expect(m?.percentRounded).toBe(50);
      expect(m?.status).toBe(SALES_TARGET_STATUS.BEHIND);
      expect(m?.statusLabel).toBe('Behind');
      expect(m?.tone).toBe('amber');
      expect(m?.paceGap).toBeGreaterThan(0);
    });

    it('marks Way behind when actual < 70% of expected pace', () => {
      const m = computeSalesTargetMetrics({
        month: '2026-11',
        target: { amount: 500000, setAt: '2026-11-01T00:00:00Z' },
        monthToDateSales: 100000,
        daysInMonth: 30,
        dayOfMonth: 20,
        suggestion: null,
      });
      expect(m?.status).toBe(SALES_TARGET_STATUS.WAY_BEHIND);
      expect(m?.statusLabel).toBe('Way behind');
      expect(m?.tone).toBe('red');
    });

    it('marks Target reached and caps visual bar at 100% while preserving real %', () => {
      const m = computeSalesTargetMetrics({
        month: '2026-12',
        target: { amount: 500000, setAt: '2026-12-01T00:00:00Z' },
        monthToDateSales: 550000,
        daysInMonth: 31,
        dayOfMonth: 31,
        suggestion: null,
      });
      expect(m?.status).toBe(SALES_TARGET_STATUS.REACHED);
      expect(m?.statusLabel).toBe('Target reached');
      expect(m?.barWidthPct).toBe(100);
      expect(m?.percentRounded).toBe(110);
      expect(m?.daysLeft).toBe(0);
    });

    it('hides projection on day 1 of month', () => {
      const m = computeSalesTargetMetrics({
        month: '2026-12',
        target: { amount: 500000, setAt: '2026-12-01T00:00:00Z' },
        monthToDateSales: 20000,
        daysInMonth: 31,
        dayOfMonth: 1,
        suggestion: null,
      });
      expect(m?.projectedAmount).toBeNull();
    });
  });
});
