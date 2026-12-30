import type { CacApplication, CacBusinessInfo, CacNaturesFile, User } from '@/types/index.ts';

import { isValidNigerianPhone, isValidNigerianState, validateCommencementDate, validateStreetAddressWithNumber } from './cacValidation.ts';

export const COMPANY_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type CacOwnershipType = 'sole_proprietorship' | 'partnership';

export type CompanyInfoFormValues = {
  entityType: CacOwnershipType;
  natureCategory: string;
  specificNature: string;
  email: string;
  phone: string;
  state: string;
  city: string;
  streetNumber: string;
  address: string;
  commencementDate: string;
};

export type CompanyInfoFieldKey = keyof CompanyInfoFormValues;
export type CompanyInfoFieldErrors = Partial<Record<CompanyInfoFieldKey, string>>;

/** Returns YYYY-MM-DD for N days before referenceNow in UTC. */
export function shiftUtcYmd(daysOffset: number, referenceNow = new Date()): string {
  const dt = new Date(referenceNow.getTime());
  dt.setUTCDate(dt.getUTCDate() + daysOffset);
  return dt.toISOString().slice(0, 10);
}

/** Finds the category key whose specificNatureOfBusiness array contains specificName. */
export function findCategoryForSpecificNature(
  natures: CacNaturesFile | null,
  specificName: string | null | undefined,
): string {
  const target = specificName?.trim().toLowerCase();
  if (!natures || !target) return '';

  for (const [category, group] of Object.entries(natures)) {
    const match = group.specificNatureOfBusiness.some(
      (item) => item.name.trim().toLowerCase() === target,
    );
    if (match) return category;
  }
  return '';
}

/**
 * Combines streetNumber and street address cleanly without repeating leading numbers.
 */
export function formatBusinessStreetAddress(info: Pick<CacBusinessInfo, 'streetNumber' | 'address'> | null | undefined): string {
  const num = info?.streetNumber?.trim() || '';
  const addr = info?.address?.trim() || '';
  if (!num) return addr;
  if (!addr) return num;
  if (addr.toLowerCase().startsWith(num.toLowerCase())) {
    return addr;
  }
  return `${num} ${addr}`;
}

/** Finds the category key matching a stored or Stage-1 line-of-business string. */
export function resolveCategoryKey(
  natures: CacNaturesFile | null,
  rawCategory: string | null | undefined,
): string {
  const clean = rawCategory?.trim();
  if (!natures || !clean) return '';
  if (Object.prototype.hasOwnProperty.call(natures, clean)) {
    return clean;
  }
  const lower = clean.toLowerCase();
  const hit = Object.keys(natures).find((k) => k.trim().toLowerCase() === lower);
  return hit ?? '';
}

/**
 * Resolves an AI category suggestion to exact canonical category and specific
 * nature select values present in the loaded CAC taxonomy.
 */
export function resolveSuggestedNatureSelection(
  natures: CacNaturesFile | null,
  lineOfBusiness: string | null | undefined,
  natureOfBusiness: string | null | undefined,
): { natureCategory: string; specificNature: string } | null {
  if (!natures) return null;
  const resolvedCat =
    resolveCategoryKey(natures, lineOfBusiness) ||
    findCategoryForSpecificNature(natures, natureOfBusiness);
  if (!resolvedCat) return null;

  const targetSpecific = natureOfBusiness?.trim().toLowerCase() || '';
  const matchedItem = targetSpecific
    ? natures[resolvedCat]?.specificNatureOfBusiness.find(
        (item) => item.name.trim().toLowerCase() === targetSpecific,
      )
    : undefined;

  return {
    natureCategory: resolvedCat,
    specificNature: matchedItem ? matchedItem.name.trim() : '',
  };
}

/** Resolves initial Stage 2 Company Info form values from saved application or user defaults. */
export function buildInitialCompanyInfoValues(
  app: CacApplication,
  natures: CacNaturesFile | null,
  user: Pick<User, 'email' | 'phone'> | null,
  referenceNow = new Date(),
  preferredCategory?: string,
  preferredSpecificNature?: string,
): CompanyInfoFormValues {
  const savedBiz = app.businessInfo;
  const savedSpecific = app.natureOfBusiness?.trim() || '';
  const candidateSpecific = savedSpecific || preferredSpecificNature?.trim() || '';
  const savedCat = savedBiz?.natureCategory?.trim() || '';
  const resolvedCat =
    resolveCategoryKey(natures, savedCat) ||
    findCategoryForSpecificNature(natures, candidateSpecific) ||
    resolveCategoryKey(natures, preferredCategory);

  const matchedItem =
    resolvedCat && candidateSpecific
      ? natures?.[resolvedCat]?.specificNatureOfBusiness.find(
          (item) => item.name.trim().toLowerCase() === candidateSpecific.toLowerCase(),
        )
      : undefined;
  const validSpecific = matchedItem ? matchedItem.name.trim() : '';

  const initialEntityType: CacOwnershipType =
    app.entityType === 'partnership' ? 'partnership' : 'sole_proprietorship';

  return {
    entityType: initialEntityType,
    natureCategory: resolvedCat,
    specificNature:
      validSpecific ||
      (savedCat === resolvedCat ? savedSpecific : '') ||
      (preferredCategory && resolvedCat === preferredCategory && !natures
        ? candidateSpecific
        : ''),
    email: savedBiz?.email ?? user?.email ?? '',
    phone: savedBiz?.phone ?? user?.phone ?? '',
    state: savedBiz?.state || 'Lagos',
    city: savedBiz?.city ?? '',
    streetNumber: savedBiz?.streetNumber ?? '',
    address: savedBiz?.address ?? '',
    commencementDate: savedBiz?.commencementDate || shiftUtcYmd(0, referenceNow),
  };
}

/** Validates all Stage 2 Company Info fields and returns field-keyed error messages. */
export function validateCompanyInfoValues(
  values: CompanyInfoFormValues,
  natures: CacNaturesFile | null,
  referenceNow = new Date(),
): CompanyInfoFieldErrors {
  const errors: CompanyInfoFieldErrors = {};

  if (
    values.entityType !== 'sole_proprietorship' &&
    values.entityType !== 'partnership'
  ) {
    errors.entityType = 'Select Sole Proprietorship or Partnership';
  }

  const category = values.natureCategory.trim();
  const specific = values.specificNature.trim();

  if (!category) {
    errors.natureCategory = 'Select a nature of business category';
  }

  const validItems = category && natures ? natures[category]?.specificNatureOfBusiness ?? [] : [];
  if (!specific) {
    errors.specificNature = 'Select a specific nature of business';
  } else if (natures && !validItems.some((item) => item.name.trim() === specific.trim())) {
    errors.specificNature = 'Select a valid option under the chosen category';
  }

  const email = values.email.trim();
  if (!email || !COMPANY_EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid business email address';
  }

  if (!isValidNigerianPhone(values.phone)) {
    errors.phone = 'Enter a valid Nigerian phone number, e.g. 08012345678';
  }

  if (!isValidNigerianState(values.state)) {
    errors.state = 'Select a valid Nigerian state or FCT';
  }

  if (values.city.trim().length < 2) {
    errors.city = 'Enter city, town, or LGA';
  }

  const addressIssue = validateStreetAddressWithNumber(values.address, values.streetNumber);
  if (addressIssue) {
    if (addressIssue.code === 'CAC_ADDRESS_MISSING_NUMBER' && !values.streetNumber.trim()) {
      errors.streetNumber = 'Enter street number (or include house number in street address)';
    } else {
      errors.address = addressIssue.message;
    }
  }

  const commIssue = validateCommencementDate(values.commencementDate, referenceNow);
  if (commIssue) {
    errors.commencementDate = commIssue.message;
  }

  return errors;
}
