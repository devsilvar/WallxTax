import { describe, it, expect } from 'vitest';
import { getInitials } from '../initials';

describe('getInitials', () => {
  it('extracts up to two uppercase initials for multi-word names', () => {
    expect(getInitials('Ada Lovelace')).toBe('AL');
    expect(getInitials('Chidi Okonkwo Eze')).toBe('CO');
  });

  it('handles single-word and hyphenated names consistently', () => {
    expect(getInitials('Amaka')).toBe('A');
    expect(getInitials('Anne-Marie Smith')).toBe('AS');
  });

  it('respects caller fallback on empty, whitespace, null, or undefined names', () => {
    expect(getInitials('')).toBe('C');
    expect(getInitials('   ')).toBe('C');
    expect(getInitials(null)).toBe('C');
    expect(getInitials(undefined)).toBe('C');
    expect(getInitials('', 'CU')).toBe('CU');
    expect(getInitials(null, 'CU')).toBe('CU');
  });
});
