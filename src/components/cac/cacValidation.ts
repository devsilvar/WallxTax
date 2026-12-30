import { NAME_QUALIFIERS, NIGERIAN_STATES, countUploadedDocuments } from './cacData.ts';
import type { CacApplication, CacBusinessInfo, CacProprietorInfo } from '@/types/index.ts';

export const CAC_VALIDATION_CODES = {
  BUSINESS_NAME_LENGTH: 'CAC_BUSINESS_NAME_LENGTH',
  BUSINESS_NAME_CHARS: 'CAC_BUSINESS_NAME_CHARS',
  BUSINESS_NAME_ALLCAPS: 'CAC_BUSINESS_NAME_ALLCAPS',
  NAME_QUALIFIER_MISSING: 'CAC_NAME_QUALIFIER_MISSING',
  EMAIL_INVALID: 'CAC_EMAIL_INVALID',
  PHONE_INVALID: 'CAC_PHONE_INVALID',
  ADDRESS_TOO_SHORT: 'CAC_ADDRESS_TOO_SHORT',
  ADDRESS_MISSING_NUMBER: 'CAC_ADDRESS_MISSING_NUMBER',
  STREET_NUMBER_REQUIRED: 'CAC_STREET_NUMBER_REQUIRED',
  CITY_REQUIRED: 'CAC_CITY_REQUIRED',
  LGA_REQUIRED: 'CAC_LGA_REQUIRED',
  STATE_INVALID: 'CAC_STATE_INVALID',
  COMMENCEMENT_INVALID: 'CAC_COMMENCEMENT_INVALID',
  COMMENCEMENT_FUTURE: 'CAC_COMMENCEMENT_FUTURE',
  COMMENCEMENT_TOO_OLD: 'CAC_COMMENCEMENT_TOO_OLD',
  PROPRIETOR_NAME_REQUIRED: 'CAC_PROPRIETOR_NAME_REQUIRED',
  SURNAME_REQUIRED: 'CAC_SURNAME_REQUIRED',
  FIRST_NAME_REQUIRED: 'CAC_FIRST_NAME_REQUIRED',
  PARTNERSHIP_MIN_PROPRIETORS: 'CAC_PARTNERSHIP_MIN_PROPRIETORS',
  NATIONALITY_REQUIRED: 'CAC_NATIONALITY_REQUIRED',
  DOB_INVALID: 'CAC_DOB_INVALID',
  DOB_FUTURE: 'CAC_DOB_FUTURE',
  DOB_UNDERAGE: 'CAC_DOB_UNDERAGE',
  OCCUPATION_REQUIRED: 'CAC_OCCUPATION_REQUIRED',
  ID_LAST4_INVALID: 'CAC_ID_LAST4_INVALID',
  DOC_ID_MISSING: 'CAC_DOC_ID_MISSING',
  DOC_PASSPORT_MISSING: 'CAC_DOC_PASSPORT_MISSING',
  DOC_SIGNATURE_MISSING: 'CAC_DOC_SIGNATURE_MISSING',
} as const;

export interface CacValidationIssue {
  code: string;
  field: string;
  message: string;
  tab: 1 | 2 | 3;
}

const NORMALIZED_STATE_SET = new Set([
  ...NIGERIAN_STATES.map((s) => s.toLowerCase()),
  'fct',
]);
const NIGERIAN_PHONE_REGEX = /^(\+?234|0)[789]\d{9}$/;
const BUSINESS_NAME_ALLOWED_REGEX = /^[A-Za-z0-9&.\-\s]+$/;
const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const QUALIFIER_SUFFIX_REGEX = new RegExp(`\\b(${NAME_QUALIFIERS.join('|')})$`, 'i');

export type DuplicateNameErrors = Record<number, string>;

/**
 * Checks entered business name choices pairwise (trimmed, whitespace-collapsed,
 * case-insensitive) and returns inline errors keyed by duplicate input index.
 */
export function validateNoDuplicateNames(
  names: ReadonlyArray<string | null | undefined>,
): DuplicateNameErrors {
  const errors: DuplicateNameErrors = {};
  const firstSeenByNormalized = new Map<string, number>();

  names.forEach((raw, idx) => {
    const normalized =
      typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ').toLowerCase() : '';
    if (!normalized) return;

    const firstIdx = firstSeenByNormalized.get(normalized);
    if (firstIdx !== undefined) {
      errors[idx] = `Duplicate of choice ${firstIdx + 1} — enter a different name.`;
    } else {
      firstSeenByNormalized.set(normalized, idx);
    }
  });

  return errors;
}

export function hasQualifier(name: string): boolean {
  return QUALIFIER_SUFFIX_REGEX.test(name.trim());
}

export function validateQualifierPresence(
  names: ReadonlyArray<string | null | undefined>,
): { code: string; message: string } | null {
  const filled = names
    .map((n) => (typeof n === 'string' ? n.trim() : ''))
    .filter(Boolean);
  if (filled.length === 0) return null;
  if (filled.some((name) => hasQualifier(name))) {
    return null;
  }
  return {
    code: CAC_VALIDATION_CODES.NAME_QUALIFIER_MISSING,
    message:
      'At least one of your entered names must end with a business qualifier (e.g. Enterprises, Ventures, Trading, Services, Solutions, Associates, or Holdings).',
  };
}

export function isValidNigerianPhone(raw: string): boolean {
  const compact = raw.replace(/[\s-]/g, '').trim();
  return NIGERIAN_PHONE_REGEX.test(compact);
}

export function isValidNigerianState(raw: string): boolean {
  return NORMALIZED_STATE_SET.has(raw.trim().toLowerCase());
}

export function validateProposedBusinessName(
  raw: string,
): { code: string; message: string } | null {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 160) {
    return {
      code: CAC_VALIDATION_CODES.BUSINESS_NAME_LENGTH,
      message: 'Proposed business name must be between 3 and 160 characters',
    };
  }
  if (!BUSINESS_NAME_ALLOWED_REGEX.test(trimmed)) {
    return {
      code: CAC_VALIDATION_CODES.BUSINESS_NAME_CHARS,
      message: 'Business name may only contain letters, numbers, spaces, &, -, and .',
    };
  }
  const lettersOnly = trimmed.replace(/[^A-Za-z]/g, '');
  if (lettersOnly.length >= 3 && lettersOnly === lettersOnly.toUpperCase()) {
    return {
      code: CAC_VALIDATION_CODES.BUSINESS_NAME_ALLCAPS,
      message: 'Use standard capitalisation instead of ALL-CAPS shouting',
    };
  }
  return null;
}

function parseIsoDateYmd(raw: string): { year: number; month: number; day: number } | null {
  const trimmed = raw.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function todayUtcYmd(referenceNow = new Date()) {
  return {
    year: referenceNow.getUTCFullYear(),
    month: referenceNow.getUTCMonth() + 1,
    day: referenceNow.getUTCDate(),
  };
}

function compareYmd(
  a: { year: number; month: number; day: number },
  b: { year: number; month: number; day: number },
): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export function validateDateOfBirth(
  raw: string,
  referenceNow = new Date(),
): { code: string; message: string } | null {
  const parsed = parseIsoDateYmd(raw);
  if (!parsed) {
    return {
      code: CAC_VALIDATION_CODES.DOB_INVALID,
      message: 'Enter a valid date of birth (YYYY-MM-DD)',
    };
  }
  const today = todayUtcYmd(referenceNow);
  if (compareYmd(parsed, today) > 0) {
    return {
      code: CAC_VALIDATION_CODES.DOB_FUTURE,
      message: 'Date of birth cannot be in the future',
    };
  }
  let age = today.year - parsed.year;
  if (today.month < parsed.month || (today.month === parsed.month && today.day < parsed.day)) {
    age -= 1;
  }
  if (age < 18) {
    return {
      code: CAC_VALIDATION_CODES.DOB_UNDERAGE,
      message: 'Proprietor must be at least 18 years old',
    };
  }
  return null;
}

export const MAX_COMMENCEMENT_AGE_DAYS = 25;

export function validateCommencementDate(
  raw: string,
  referenceNow = new Date(),
): { code: string; message: string } | null {
  const parsed = parseIsoDateYmd(raw);
  if (!parsed) {
    return {
      code: CAC_VALIDATION_CODES.COMMENCEMENT_INVALID,
      message: 'Enter a valid commencement date (YYYY-MM-DD)',
    };
  }
  const today = todayUtcYmd(referenceNow);
  if (compareYmd(parsed, today) > 0) {
    return {
      code: CAC_VALIDATION_CODES.COMMENCEMENT_FUTURE,
      message: 'Commencement date cannot be in the future',
    };
  }
  const parsedUtc = Date.UTC(parsed.year, parsed.month - 1, parsed.day);
  const minAllowedUtc = Date.UTC(today.year, today.month - 1, today.day - MAX_COMMENCEMENT_AGE_DAYS);
  if (parsedUtc < minAllowedUtc) {
    return {
      code: CAC_VALIDATION_CODES.COMMENCEMENT_TOO_OLD,
      message: 'Commencement date cannot be older than 25 days — CAC requires recent commencement dates',
    };
  }
  return null;
}

export function validateStreetAddress(
  raw: string,
): { code: string; message: string } | null {
  const trimmed = raw.trim();
  if (trimmed.length < 10 || trimmed.length > 300) {
    return {
      code: CAC_VALIDATION_CODES.ADDRESS_TOO_SHORT,
      message: 'Address must be at least 10 characters and include a plot or house number',
    };
  }
  if (!/\d/.test(trimmed)) {
    return {
      code: CAC_VALIDATION_CODES.ADDRESS_MISSING_NUMBER,
      message: 'Include a plot, suite, or house number in the address',
    };
  }
  return null;
}

export function validateStreetAddressWithNumber(
  address: string,
  streetNumber?: string,
): { code: string; message: string } | null {
  const cleanNumber = (streetNumber ?? '').trim();
  const cleanAddress = address.trim();
  if (!cleanNumber) {
    return validateStreetAddress(cleanAddress);
  }
  if (cleanAddress.length < 3 || cleanAddress.length > 300) {
    return {
      code: CAC_VALIDATION_CODES.ADDRESS_TOO_SHORT,
      message: 'Street address must be between 3 and 300 characters',
    };
  }
  const combined = cleanAddress.toLowerCase().startsWith(cleanNumber.toLowerCase())
    ? cleanAddress
    : `${cleanNumber} ${cleanAddress}`;
  return validateStreetAddress(combined);
}

export function validateStep1Issues(
  businessInfo: Partial<CacBusinessInfo> | null | undefined,
  referenceNow = new Date(),
): CacValidationIssue[] {
  const biz = businessInfo ?? {};
  const issues: CacValidationIssue[] = [];
  if (!biz.email?.trim() || !BASIC_EMAIL_REGEX.test(biz.email.trim())) {
    issues.push({
      code: CAC_VALIDATION_CODES.EMAIL_INVALID,
      field: 'businessInfo.email',
      message: 'Enter a valid business email address',
      tab: 1,
    });
  }
  if (!isValidNigerianPhone(biz.phone ?? '')) {
    issues.push({
      code: CAC_VALIDATION_CODES.PHONE_INVALID,
      field: 'businessInfo.phone',
      message: 'Enter a valid Nigerian phone number, e.g. 08012345678',
      tab: 1,
    });
  }
  const addrErr = validateStreetAddressWithNumber(
    biz.address ?? '',
    biz.streetNumber,
  );
  if (addrErr) {
    issues.push({ ...addrErr, field: 'businessInfo.address', tab: 1 });
  }
  if (!biz.city?.trim() || biz.city.trim().length < 2) {
    issues.push({
      code: CAC_VALIDATION_CODES.CITY_REQUIRED,
      field: 'businessInfo.city',
      message: 'Enter city, town, or LGA',
      tab: 1,
    });
  }
  if (!isValidNigerianState(biz.state ?? '')) {
    issues.push({
      code: CAC_VALIDATION_CODES.STATE_INVALID,
      field: 'businessInfo.state',
      message: 'Select a valid Nigerian state or FCT',
      tab: 1,
    });
  }
  const commErr = validateCommencementDate(biz.commencementDate ?? '', referenceNow);
  if (commErr) {
    issues.push({ ...commErr, field: 'businessInfo.commencementDate', tab: 1 });
  }
  return issues;
}

function validateSingleProprietorIssues(
  proprietor: CacProprietorInfo,
  idx: number,
  referenceNow = new Date(),
): CacValidationIssue[] {
  const issues: CacValidationIssue[] = [];
  const prefix = `proprietors.${idx}`;

  if (!proprietor.surname?.trim() || proprietor.surname.trim().length < 2) {
    issues.push({
      code: CAC_VALIDATION_CODES.SURNAME_REQUIRED,
      field: `${prefix}.surname`,
      message: 'Enter proprietor surname',
      tab: 2,
    });
  }
  if (!proprietor.firstName?.trim() || proprietor.firstName.trim().length < 2) {
    issues.push({
      code: CAC_VALIDATION_CODES.FIRST_NAME_REQUIRED,
      field: `${prefix}.firstName`,
      message: 'Enter proprietor first name',
      tab: 2,
    });
  }
  const dobErr = validateDateOfBirth(proprietor.dateOfBirth ?? '', referenceNow);
  if (dobErr) {
    issues.push({ ...dobErr, field: `${prefix}.dateOfBirth`, tab: 2 });
  }
  if (!proprietor.nationality?.trim() || proprietor.nationality.trim().length < 2) {
    issues.push({
      code: CAC_VALIDATION_CODES.NATIONALITY_REQUIRED,
      field: `${prefix}.nationality`,
      message: 'Enter proprietor nationality',
      tab: 2,
    });
  }
  if (!proprietor.email?.trim() || !BASIC_EMAIL_REGEX.test(proprietor.email.trim())) {
    issues.push({
      code: CAC_VALIDATION_CODES.EMAIL_INVALID,
      field: `${prefix}.email`,
      message: 'Enter a valid proprietor email address',
      tab: 2,
    });
  }
  if (!isValidNigerianPhone(proprietor.phone ?? '')) {
    issues.push({
      code: CAC_VALIDATION_CODES.PHONE_INVALID,
      field: `${prefix}.phone`,
      message: 'Enter a valid Nigerian phone number, e.g. 08012345678',
      tab: 2,
    });
  }
  if (!proprietor.state?.trim() || !isValidNigerianState(proprietor.state ?? '')) {
    issues.push({
      code: CAC_VALIDATION_CODES.STATE_INVALID,
      field: `${prefix}.state`,
      message: 'Select a valid Nigerian state or FCT',
      tab: 2,
    });
  }
  if (!proprietor.lga?.trim() || proprietor.lga.trim().length < 2) {
    issues.push({
      code: CAC_VALIDATION_CODES.LGA_REQUIRED,
      field: `${prefix}.lga`,
      message: 'Enter Local Government Area (LGA)',
      tab: 2,
    });
  }
  if (!proprietor.city?.trim() || proprietor.city.trim().length < 2) {
    issues.push({
      code: CAC_VALIDATION_CODES.CITY_REQUIRED,
      field: `${prefix}.city`,
      message: 'Enter residential city or town',
      tab: 2,
    });
  }
  if (!proprietor.streetNumber?.trim()) {
    issues.push({
      code: CAC_VALIDATION_CODES.STREET_NUMBER_REQUIRED,
      field: `${prefix}.streetNumber`,
      message: 'Enter street or house number',
      tab: 2,
    });
  }
  const addrErr = validateStreetAddressWithNumber(
    proprietor.address ?? '',
    proprietor.streetNumber,
  );
  if (addrErr) {
    issues.push({ ...addrErr, field: `${prefix}.address`, tab: 2 });
  }
  if (!proprietor.occupation?.trim() || proprietor.occupation.trim().length < 2) {
    issues.push({
      code: CAC_VALIDATION_CODES.OCCUPATION_REQUIRED,
      field: `${prefix}.occupation`,
      message: 'Enter proprietor occupation',
      tab: 2,
    });
  }
  if (!/^\d{11}$/.test((proprietor.idNumberLast4 ?? '').trim())) {
    issues.push({
      code: CAC_VALIDATION_CODES.ID_LAST4_INVALID,
      field: `${prefix}.idNumberLast4`,
      message: 'Enter your 11-digit NIN',
      tab: 2,
    });
  }
  return issues;
}

/** Validates one or more proprietor records for Wizard Step 1 (dossier tab 2). */
export function validateStep2Issues(
  proprietors: CacProprietorInfo | CacProprietorInfo[],
  referenceNow = new Date(),
  isPartnership = false,
): CacValidationIssue[] {
  const list = Array.isArray(proprietors) ? proprietors : [proprietors];
  const issues = list.flatMap((prop, idx) =>
    validateSingleProprietorIssues(prop, idx, referenceNow),
  );
  if (isPartnership && list.length < 2) {
    issues.push({
      code: CAC_VALIDATION_CODES.PARTNERSHIP_MIN_PROPRIETORS,
      field: 'proprietors.1.surname',
      message: 'A partnership requires at least two proprietors.',
      tab: 2,
    });
  }
  return issues;
}

export function validateStep3Issues(app: CacApplication | null): CacValidationIssue[] {
  const issues: CacValidationIssue[] = [];
  if (!app?.documents?.idDocument) {
    issues.push({
      code: CAC_VALIDATION_CODES.DOC_ID_MISSING,
      field: 'documents.idDocument',
      message: 'Upload your NIN slip document',
      tab: 3,
    });
  }
  if (!app?.documents?.passportPhoto) {
    issues.push({
      code: CAC_VALIDATION_CODES.DOC_PASSPORT_MISSING,
      field: 'documents.passportPhoto',
      message: 'Upload your passport photograph',
      tab: 3,
    });
  }
  if (!app?.documents?.signature) {
    issues.push({
      code: CAC_VALIDATION_CODES.DOC_SIGNATURE_MISSING,
      field: 'documents.signature',
      message: 'Upload your specimen signature',
      tab: 3,
    });
  }
  if (issues.length === 0 && countUploadedDocuments(app) < 3) {
    issues.push({
      code: CAC_VALIDATION_CODES.DOC_ID_MISSING,
      field: 'documents.idDocument',
      message: 'Upload all 3 required documents before submitting',
      tab: 3,
    });
  }
  return issues;
}

/** Collects all dossier validation issues across Stage 2 Business Info, Proprietors, and Documents. */
export function collectWizardDossierIssues(
  businessInfo: Partial<CacBusinessInfo> | null | undefined,
  proprietors: CacProprietorInfo | CacProprietorInfo[],
  app: CacApplication | null,
  referenceNow = new Date(),
): CacValidationIssue[] {
  const isPartnership = app?.entityType === 'partnership';
  return [
    ...validateStep1Issues(businessInfo, referenceNow),
    ...validateStep2Issues(proprietors, referenceNow, isPartnership),
    ...validateStep3Issues(app),
  ];
}

export function getTabForField(field: string): 1 | 2 | 3 {
  if (field.startsWith('proprietors')) return 2;
  if (field.startsWith('documents')) return 3;
  return 1;
}

export function getFieldDomId(field: string): string {
  return `cac-field-${field.replace(/[^A-Za-z0-9_-]/g, '-')}`;
}

export function extractServerValidationIssues(err: unknown): CacValidationIssue[] {
  const responseData = (
    err as {
      response?: {
        data?: {
          error?: {
            code?: string;
            message?: string;
            details?: unknown;
          };
        };
      };
    }
  )?.response?.data?.error;

  const details = responseData?.details;
  if (!Array.isArray(details)) return [];

  return details
    .filter(
      (item): item is { code?: string; field?: string; message?: string; tab?: 1 | 2 | 3 } =>
        Boolean(item && typeof item === 'object' && typeof (item as { message?: unknown }).message === 'string'),
    )
    .map((item) => {
      const field = typeof item.field === 'string' && item.field ? item.field : 'general';
      return {
        code: typeof item.code === 'string' && item.code ? item.code : responseData?.code || 'CAC_VALIDATION_FAILED',
        field,
        message: item.message || 'Check this field',
        tab: item.tab === 1 || item.tab === 2 || item.tab === 3 ? item.tab : getTabForField(field),
      };
    });
}
