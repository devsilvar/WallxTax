import type { CacApplication, CacBusinessInfo, CacProprietorInfo } from '@/types/index.ts';

export const MAX_PROPRIETORS = 5;
export const MIN_PARTNERSHIP_PROPRIETORS = 2;

export const EMPTY_PROPRIETOR: CacProprietorInfo = {
  fullName: '',
  surname: '',
  firstName: '',
  otherNames: '',
  formerNames: '',
  nationality: 'Nigerian',
  dateOfBirth: '',
  sex: 'male',
  email: '',
  phone: '',
  lga: '',
  streetNumber: '',
  address: '',
  city: '',
  state: 'Lagos',
  occupation: '',
  idType: 'nin_slip',
  idNumberLast4: '',
};

/** Computes full legal name from surname, firstName, and optional otherNames. */
export function composeProprietorFullName(
  prop: Pick<CacProprietorInfo, 'surname' | 'firstName' | 'otherNames' | 'fullName'>,
): string {
  const parts = [prop.surname, prop.firstName, prop.otherNames]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);
  if (parts.length > 0) {
    return parts.join(' ');
  }
  return prop.fullName.trim();
}

/** Splits a legacy single fullName string into surname, firstName, and otherNames. */
export function splitLegacyFullName(
  rawFullName: string | null | undefined,
): Pick<CacProprietorInfo, 'surname' | 'firstName' | 'otherNames'> {
  const tokens = (rawFullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return { surname: '', firstName: '', otherNames: '' };
  }
  if (tokens.length === 1) {
    return { surname: '', firstName: tokens[0], otherNames: '' };
  }
  if (tokens.length === 2) {
    return { firstName: tokens[0], surname: tokens[1], otherNames: '' };
  }
  return {
    firstName: tokens[0],
    otherNames: tokens.slice(1, -1).join(' '),
    surname: tokens[tokens.length - 1],
  };
}

/** Formats combined streetNumber and street address cleanly without duplicate prefixes. */
export function formatProprietorStreetAddress(
  prop: Pick<CacProprietorInfo, 'streetNumber' | 'address'> | null | undefined,
): string {
  const num = prop?.streetNumber?.trim() || '';
  const addr = prop?.address?.trim() || '';
  if (!num) return addr;
  if (!addr) return num;
  if (addr.toLowerCase().startsWith(num.toLowerCase())) {
    return addr;
  }
  return `${num} ${addr}`;
}

/** Hydrates wizard proprietors list from saved application records and user defaults. */
export function hydrateProprietorsFromApplication(
  app: CacApplication,
  user: { fullName?: string | null; email?: string | null; phone?: string | null } | null,
): CacProprietorInfo[] {
  const isPartnership = app.entityType === 'partnership';
  const savedList = app.proprietors ?? [];

  if (savedList.length === 0) {
    const userNames = splitLegacyFullName(user?.fullName);
    const primary: CacProprietorInfo = {
      ...EMPTY_PROPRIETOR,
      ...userNames,
      fullName: user?.fullName ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      idType: 'nin_slip',
    };
    return isPartnership ? [primary, { ...EMPTY_PROPRIETOR }] : [primary];
  }

  const hydrated = savedList.slice(0, MAX_PROPRIETORS).map((saved) => {
    const hasSplitName = Boolean(saved.surname?.trim() || saved.firstName?.trim());
    const fallbackNames = hasSplitName
      ? {
          surname: saved.surname ?? '',
          firstName: saved.firstName ?? '',
          otherNames: saved.otherNames ?? '',
        }
      : splitLegacyFullName(saved.fullName);

    const next: CacProprietorInfo = {
      ...EMPTY_PROPRIETOR,
      ...saved,
      ...fallbackNames,
      fullName: saved.fullName || composeProprietorFullName({ ...saved, ...fallbackNames }),
      lga: saved.lga ?? '',
      streetNumber: saved.streetNumber ?? '',
      formerNames: saved.formerNames ?? '',
      nationality: saved.nationality || 'Nigerian',
      sex: saved.sex === 'female' ? 'female' : 'male',
      state: saved.state || 'Lagos',
      idType: 'nin_slip',
      idNumberLast4: saved.idNumberLast4 ?? '',
    };
    return next;
  });

  if (!isPartnership) {
    return [hydrated[0]];
  }

  while (hydrated.length < MIN_PARTNERSHIP_PROPRIETORS) {
    hydrated.push({ ...EMPTY_PROPRIETOR });
  }
  return hydrated;
}

/** Normalizes a proprietor entry for API persistence while keeping fullName populated. */
export function normalizeProprietorForSave(prop: CacProprietorInfo): CacProprietorInfo {
  const surname = (prop.surname ?? '').trim();
  const firstName = (prop.firstName ?? '').trim();
  const otherNames = (prop.otherNames ?? '').trim();
  const fullName = composeProprietorFullName(prop);

  return {
    ...prop,
    fullName,
    surname: surname || undefined,
    firstName: firstName || undefined,
    otherNames: otherNames || undefined,
    formerNames: prop.formerNames?.trim() || undefined,
    nationality: prop.nationality.trim() || 'Nigerian',
    email: prop.email.trim(),
    phone: prop.phone.trim(),
    lga: (prop.lga ?? '').trim() || undefined,
    streetNumber: (prop.streetNumber ?? '').trim() || undefined,
    address: prop.address.trim(),
    city: prop.city.trim(),
    state: prop.state.trim() || 'Lagos',
    occupation: prop.occupation.trim(),
    idType: 'nin_slip',
    idNumberLast4: prop.idNumberLast4.replace(/\D/g, '').slice(0, 11),
  };
}

/** Copies Stage 2 business contact and street fields into a proprietor record. */
export function copyBusinessContactToProprietor(
  prev: CacProprietorInfo,
  biz: CacBusinessInfo,
): CacProprietorInfo {
  const bizStreetNum = biz.streetNumber?.trim() || '';
  const bizAddress = biz.address?.trim() || '';
  return {
    ...prev,
    email: biz.email?.trim() || prev.email,
    phone: biz.phone?.trim() || prev.phone,
    streetNumber: bizStreetNum || prev.streetNumber || '',
    address: bizAddress || prev.address,
    city: biz.city?.trim() || prev.city,
    state: biz.state || prev.state,
  };
}
