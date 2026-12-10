export interface SupportedCountry {
  code: string;
  name: string;
  currency: string;
  flagKey: string;
  dialCode: string;
  /** National significant number length (leading trunk 0 excluded). */
  nsnLength: number;
  locale: string;
  taxAuthority: string;
  taxFilingSupported: boolean;
}

export const SUPPORTED_COUNTRIES: SupportedCountry[] = [
  { code: 'NG', name: 'Nigeria', currency: 'NGN', flagKey: 'ng', dialCode: '+234', nsnLength: 10, locale: 'en-NG', taxAuthority: 'NRS', taxFilingSupported: true },
  { code: 'GH', name: 'Ghana', currency: 'GHS', flagKey: 'gh', dialCode: '+233', nsnLength: 9, locale: 'en-GH', taxAuthority: 'GRA', taxFilingSupported: false },
  { code: 'KE', name: 'Kenya', currency: 'KES', flagKey: 'ke', dialCode: '+254', nsnLength: 9, locale: 'en-KE', taxAuthority: 'KRA', taxFilingSupported: false },
  { code: 'ZA', name: 'South Africa', currency: 'ZAR', flagKey: 'za', dialCode: '+27', nsnLength: 9, locale: 'en-ZA', taxAuthority: 'SARS', taxFilingSupported: false },
  { code: 'EG', name: 'Egypt', currency: 'EGP', flagKey: 'eg', dialCode: '+20', nsnLength: 10, locale: 'en-EG', taxAuthority: 'ETA', taxFilingSupported: false },
  { code: 'TZ', name: 'Tanzania', currency: 'TZS', flagKey: 'tz', dialCode: '+255', nsnLength: 9, locale: 'en-TZ', taxAuthority: 'TRA', taxFilingSupported: false },
];

export const SUPPORTED_COUNTRY_CODES: string[] = SUPPORTED_COUNTRIES.map((c) => c.code);

export function isSupportedCountry(code: unknown): code is SupportedCountry['code'] {
  return typeof code === 'string' && SUPPORTED_COUNTRY_CODES.includes(code.toUpperCase());
}

export function countryByCode(code: string | null | undefined): SupportedCountry {
  const found = code ? SUPPORTED_COUNTRIES.find((c) => c.code === code.toUpperCase()) : undefined;
  return found ?? SUPPORTED_COUNTRIES[0];
}

export const FLAG_EMOJI: Record<string, string> = { ng: '🇳🇬', gh: '🇬🇭', ke: '🇰🇪', za: '🇿🇦', eg: '🇪🇬', tz: '🇹🇿' };
export function flagEmojiFor(code: string | null | undefined): string {
  return FLAG_EMOJI[countryByCode(code).flagKey] ?? '🌍';
}

export function currencyForCountry(code: string | null | undefined): string {
  return countryByCode(code).currency;
}

export interface CountryApiInfo {
  currency: string;
  currencyName: string;
  flagSvgUrl: string | null;
}

/**
 * Live enrichment from REST Countries (free, no API key):
 * https://restcountries.com/v3.1/alpha/{CODE}
 * Used only to display currency names/flags after a country is picked.
 * The local registry above stays authoritative for the stored base
 * currency, so a network failure never blocks or changes registration.
 */
export async function fetchCountryApiInfo(code: string): Promise<CountryApiInfo | null> {
  if (!isSupportedCountry(code)) return null;
  try {
    const res = await fetch(`https://restcountries.com/v3.1/alpha/${code.toUpperCase()}`);
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      currencies?: Record<string, { name?: string }>;
      flags?: { svg?: string };
    }>;
    const row = rows?.[0];
    const currency = row?.currencies ? Object.keys(row.currencies)[0] : undefined;
    if (!currency) return null;
    return {
      currency,
      currencyName: row.currencies?.[currency]?.name ?? currency,
      flagSvgUrl: row.flags?.svg ?? null,
    };
  } catch {
    return null;
  }
}
