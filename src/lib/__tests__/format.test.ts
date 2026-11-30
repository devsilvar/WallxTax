import { describe, it, expect } from 'vitest';
import { formatDate, formatDateTime, formatMonth } from '../format';

describe('lib/format date & month helpers', () => {
  it('en-NG and en-GB produce identical date strings (Step 2.1 measurement)', () => {
    const sample = new Date('2026-01-05T10:00:00Z');
    const ng = sample.toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const gb = sample.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    expect(ng).toBe(gb);
  });

  it('formatDate formats valid dates and respects fallback', () => {
    expect(formatDate('2026-01-05T10:00:00')).toBe('5 Jan 2026');
    expect(formatDate(null)).toBe('');
    expect(formatDate(undefined)).toBe('');
    expect(formatDate('not-a-date')).toBe('');
    expect(formatDate(null, '—')).toBe('—');
    expect(formatDate(undefined, '—')).toBe('—');
  });

  it('formatDateTime includes date and HH:MM and respects fallback', () => {
    const formatted = formatDateTime('2026-01-05T14:30:00');
    expect(formatted).toContain('5 Jan 2026');
    expect(formatted).toMatch(/14:30/);
    expect(formatDateTime(null)).toBe('');
    expect(formatDateTime(null, '—')).toBe('—');
  });

  it('formatMonth supports short and long month formats', () => {
    expect(formatMonth('2026-01-15')).toBe('Jan 2026');
    expect(formatMonth('2026-01-15', 'long')).toBe('January 2026');
    expect(formatMonth(null)).toBe('');
    expect(formatMonth(null, 'short', '—')).toBe('—');
  });
});
