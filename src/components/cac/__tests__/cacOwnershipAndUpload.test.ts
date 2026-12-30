import { describe, expect, it } from 'vitest';

import {
  HEIC_REJECT_MESSAGE,
  UNSUPPORTED_FORMAT_MESSAGE,
  validateCacUploadCandidate,
} from '@/components/cac/cacUploadHelpers.ts';
import {
  CAC_VALIDATION_CODES,
  collectWizardDossierIssues,
  validateStep2Issues,
} from '@/components/cac/cacValidation.ts';
import {
  CAC_LINE_OF_BUSINESS_OPTIONS,
  getNextRouteForApplication,
  isProprietorInfoComplete,
} from '@/components/cac/cacData.ts';
import {
  composeProprietorFullName,
  hydrateProprietorsFromApplication,
  normalizeProprietorForSave,
} from '@/components/cac/proprietorHelpers.ts';
import type { CacApplication, CacProprietorInfo } from '@/types/index.ts';

function makeProp(overrides: Partial<CacProprietorInfo> = {}): CacProprietorInfo {
  return {
    fullName: 'Okafor Adaeze Chidi',
    surname: 'Okafor',
    firstName: 'Adaeze',
    otherNames: 'Chidi',
    nationality: 'Nigerian',
    dateOfBirth: '1992-05-14',
    sex: 'female',
    email: 'adaeze@test.ng',
    phone: '08031234567',
    state: 'Lagos',
    lga: 'Eti-Osa',
    city: 'Lekki',
    streetNumber: '14',
    address: 'Admiralty Way, Lekki',
    occupation: 'Founder',
    idType: 'nin_slip',
    idNumberLast4: '12345674819',
    ...overrides,
  };
}

function makeApp(overrides: Partial<CacApplication> = {}): CacApplication {
  return {
    id: 'app-1',
    userId: 'user-1',
    businessId: null,
    entityType: 'sole_proprietorship',
    proposedName: 'Kora Ventures',
    natureOfBusiness: 'Parcel Delivery Services',
    status: 'awaiting_details',
    avCode: 'AV-1',
    feeAmount: 25000,
    paystackRef: 'PAY-1',
    paymentStatus: 'paid',
    businessInfo: {
      email: 'ops@kora.ng',
      phone: '08031234567',
      state: 'Lagos',
      city: 'Ikeja',
      streetNumber: '14',
      address: 'Allen Avenue, Ikeja',
      commencementDate: new Date().toISOString().slice(0, 10),
    },
    proprietors: null,
    documents: {
      idDocument: { key: 'a', filename: 'a.jpg', mimeType: 'image/jpeg', sizeBytes: 100, uploadedAt: '2026-12-20T00:00:00Z' },
      passportPhoto: { key: 'b', filename: 'b.png', mimeType: 'image/png', sizeBytes: 100, uploadedAt: '2026-12-20T00:00:00Z' },
      signature: { key: 'c', filename: 'c.pdf', mimeType: 'application/pdf', sizeBytes: 100, uploadedAt: '2026-12-20T00:00:00Z' },
    },
    queryReason: null,
    externalId: null,
    approvedAt: null,
    submittedAt: null,
    timeline: [],
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
    ...overrides,
  };
}

describe('QA Hunter: Ownership, Partnership Validation & Upload Candidate Guards', () => {
  it('hydrates 1 card for sole/legacy and >=2 cards for partnership while forcing nin_slip', () => {
    const legacy = hydrateProprietorsFromApplication(
      makeApp({
        entityType: 'business_name',
        proprietors: [makeProp({ idType: 'drivers_license' })],
      }),
      null,
    );
    expect(legacy).toHaveLength(1);
    expect(legacy[0].idType).toBe('nin_slip');

    const partnership = hydrateProprietorsFromApplication(
      makeApp({ entityType: 'partnership', proprietors: null }),
      { fullName: 'Adaeze Nwosu', email: 'a@x.ng', phone: '08031234567' },
    );
    expect(partnership).toHaveLength(2);
    expect(partnership[0].surname).toBe('Nwosu');
    expect(partnership[0].firstName).toBe('Adaeze');
    expect(partnership[1].surname).toBe('');
  });

  it('computes fullName cleanly from surname + firstName + otherNames on save', () => {
    const prop = normalizeProprietorForSave(
      makeProp({ fullName: 'Stale Name', surname: ' Bello ', firstName: ' Tunde ', otherNames: '' }),
    );
    expect(prop.fullName).toBe('Bello Tunde');
    expect(prop.idType).toBe('nin_slip');
    expect(composeProprietorFullName({ surname: 'Ade', firstName: 'Kola', otherNames: 'Ola', fullName: '' })).toBe(
      'Ade Kola Ola',
    );
  });

  it('validates surname, firstName, lga, streetNumber, and all partnership partners independently', () => {
    const missingSplitFields = validateStep2Issues(
      makeProp({ surname: '', firstName: '', lga: '', streetNumber: '', address: 'Allen Way Only' }),
    );
    const codes = new Set(missingSplitFields.map((i) => i.code));
    expect(codes.has(CAC_VALIDATION_CODES.SURNAME_REQUIRED)).toBe(true);
    expect(codes.has(CAC_VALIDATION_CODES.FIRST_NAME_REQUIRED)).toBe(true);
    expect(codes.has(CAC_VALIDATION_CODES.LGA_REQUIRED)).toBe(true);
    expect(codes.has(CAC_VALIDATION_CODES.STREET_NUMBER_REQUIRED)).toBe(true);
    expect(codes.has(CAC_VALIDATION_CODES.ADDRESS_MISSING_NUMBER)).toBe(true);

    const partnershipTooFew = collectWizardDossierIssues(
      makeApp().businessInfo,
      [makeProp()],
      makeApp({ entityType: 'partnership' }),
    );
    expect(partnershipTooFew.map((i) => i.code)).toContain(
      CAC_VALIDATION_CODES.PARTNERSHIP_MIN_PROPRIETORS,
    );

    const partner2Invalid = validateStep2Issues([makeProp(), makeProp({ phone: '1234' })], new Date(), true);
    expect(partner2Invalid).toHaveLength(1);
    expect(partner2Invalid[0].field).toBe('proprietors.1.phone');

    expect(
      isProprietorInfoComplete(makeApp({ entityType: 'partnership', proprietors: [makeProp()] })),
    ).toBe(false);
    expect(
      isProprietorInfoComplete(
        makeApp({ entityType: 'partnership', proprietors: [makeProp(), makeProp()] }),
      ),
    ).toBe(true);

    // Payment-Last route ordering for pending_payment applications + 45 official lines of business
    expect(CAC_LINE_OF_BUSINESS_OPTIONS).toHaveLength(45);
    expect(
      getNextRouteForApplication(makeApp({ status: 'pending_payment', paymentStatus: 'pending', natureOfBusiness: null })).to,
    ).toBe('/cac/info/app-1');
    expect(
      getNextRouteForApplication(makeApp({ status: 'pending_payment', paymentStatus: 'pending', proprietors: null })).to,
    ).toBe('/cac/apply/app-1');
    expect(
      getNextRouteForApplication(
        makeApp({ status: 'pending_payment', paymentStatus: 'pending', proprietors: [makeProp()] }),
      ).to,
    ).toBe('/cac/pay/app-1');
  });

  it('handles HEIC guidance, empty MIME fallbacks, empty files, and accepted image/PDF candidates', () => {
    expect(validateCacUploadCandidate({ name: 'IMG_102.HEIC', type: 'image/heic', size: 1200 })).toEqual({
      ok: false,
      message: HEIC_REJECT_MESSAGE,
    });
    expect(validateCacUploadCandidate({ name: 'IMG_102.heif', type: '', size: 1200 })).toEqual({
      ok: false,
      message: HEIC_REJECT_MESSAGE,
    });
    expect(validateCacUploadCandidate({ name: 'notes.txt', type: 'text/plain', size: 100 })).toEqual({
      ok: false,
      message: UNSUPPORTED_FORMAT_MESSAGE,
    });
    expect(validateCacUploadCandidate({ name: 'blank.jpg', type: 'image/jpeg', size: 0 }).ok).toBe(
      false,
    );

    expect(validateCacUploadCandidate({ name: 'id.jpg', type: 'image/jpeg', size: 2048 })).toEqual({
      ok: true,
      isImage: true,
    });
    expect(validateCacUploadCandidate({ name: 'passport.png', type: 'image/png', size: 2048 })).toEqual({
      ok: true,
      isImage: true,
    });
    expect(validateCacUploadCandidate({ name: 'sig.webp', type: 'image/webp', size: 2048 })).toEqual({
      ok: true,
      isImage: true,
    });
    expect(
      validateCacUploadCandidate({ name: 'NIN.PDF', type: 'application/pdf', size: 4096 }),
    ).toEqual({
      ok: true,
      isImage: false,
    });
    // Windows/Android WebView empty MIME with valid .pdf extension
    expect(validateCacUploadCandidate({ name: 'NIN.pdf', type: '', size: 4096 })).toEqual({
      ok: true,
      isImage: false,
    });
  });
});
