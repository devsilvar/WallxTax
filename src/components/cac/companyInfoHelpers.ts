import type { CacApplication, CacBusinessInfo, CacNaturesFile, User } from '@/types/index.ts';

import { isValidNigerianPhone, isValidNigerianState, validateCommencementDate, validateStreetAddressWithNumber } from './cacValidation.ts';

export const COMPANY_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type CompanyInfoFormValues = {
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

/** Resolves initial Stage 2 Company Info form values from saved application or user defaults. */
export function buildInitialCompanyInfoValues(
  app: CacApplication,
  natures: CacNaturesFile | null,
  user: Pick<User, 'email' | 'phone'> | null,
  referenceNow = new Date(),
): CompanyInfoFormValues {
  const savedBiz = app.businessInfo;
  const savedSpecific = app.natureOfBusiness?.trim() || '';
  const savedCat = savedBiz?.natureCategory?.trim() || '';
  const resolvedCat =
    savedCat && natures && Object.prototype.hasOwnProperty.call(natures, savedCat)
      ? savedCat
      : findCategoryForSpecificNature(natures, savedSpecific);

  const validSpecific =
    resolvedCat &&
    natures?.[resolvedCat]?.specificNatureOfBusiness.some((item) => item.name === savedSpecific)
      ? savedSpecific
      : '';

  return {
    natureCategory: resolvedCat,
    specificNature: validSpecific || (savedCat === resolvedCat ? savedSpecific : ''),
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
  const category = values.natureCategory.trim();
  const specific = values.specificNature.trim();

  if (!category) {
    errors.natureCategory = 'Select a nature of business category';
  }

  const validItems = category && natures ? natures[category]?.specificNatureOfBusiness ?? [] : [];
  if (!specific) {
    errors.specificNature = 'Select a specific nature of business';
  } else if (natures && !validItems.some((item) => item.name === specific)) {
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
