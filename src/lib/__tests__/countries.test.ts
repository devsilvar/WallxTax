import { describe, expect, it } from 'vitest';
import { vi } from 'vitest';
import {
  SUPPORTED_COUNTRIES,
  SUPPORTED_COUNTRY_CODES,
  countryByCode,
  currencyForCountry,
  fetchCountryApiInfo,
  isSupportedCountry,
} from '../countries';

// Shared expected rows — backend/src/lib/countries.ts must match this table.
const EXPECTED: Array<[string, string, string, number, boolean]> = [
  ['NG', 'NGN', '+234', 10, true],
  ['GH', 'GHS', '+233', 9, false],
  ['KE', 'KES', '+254', 9, false],
  ['ZA', 'ZAR', '+27', 9, false],
  ['EG', 'EGP', '+20', 10, false],
  ['TZ', 'TZS', '+255', 9, false],
];

describe('supported countries registry', () => {
  it('lists NG + the 5 new countries with expected currency/dial/nsh/tax flags', () => {
    expect(SUPPORTED_COUNTRIES.map((c) => [c.code, c.currency, c.dialCode, c.nsnLength, c.taxFilingSupported])).toEqual(EXPECTED);
    expect(SUPPORTED_COUNTRY_CODES).toEqual(EXPECTED.map(([code]) => code));
  });

  it('resolves currency case-insensitively and falls back to NG', () => {
    expect(currencyForCountry('gh')).toBe('GHS');
    expect(currencyForCountry('KE')).toBe('KES');
    expect(currencyForCountry(undefined)).toBe('NGN');
    expect(currencyForCountry('XX')).toBe('NGN');
    expect(countryByCode(null).code).toBe('NG');
  });

  it('validates codes', () => {
    expect(isSupportedCountry('ZA')).toBe(true);
    expect(isSupportedCountry('US')).toBe(false);
    expect(isSupportedCountry(undefined)).toBe(false);
  });

  it('fetchCountryApiInfo reads currency + flag from REST Countries', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => [
          { currencies: { GHS: { name: 'Ghanaian cedi' } }, flags: { svg: 'https://flagcdn.com/gh.svg' } },
        ],
      })),
    );
    await expect(fetchCountryApiInfo('GH')).resolves.toEqual({
      currency: 'GHS',
      currencyName: 'Ghanaian cedi',
      flagSvgUrl: 'https://flagcdn.com/gh.svg',
    });
    vi.unstubAllGlobals();
  });

  it('fetchCountryApiInfo returns null on network failure or unsupported code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      }),
    );
    await expect(fetchCountryApiInfo('GH')).resolves.toBeNull();
    await expect(fetchCountryApiInfo('US')).resolves.toBeNull();
    vi.unstubAllGlobals();
  });
});
