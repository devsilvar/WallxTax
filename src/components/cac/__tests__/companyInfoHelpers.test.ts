import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildInitialCompanyInfoValues,
  findCategoryForSpecificNature,
  formatBusinessStreetAddress,
  resolveSuggestedNatureSelection,
  shiftUtcYmd,
  validateCompanyInfoValues,
} from '@/components/cac/companyInfoHelpers.ts';
import { fetchCacNatures, resetCacNaturesCacheForTesting } from '@/services/cacNaturesService.ts';
import type { CacApplication, CacNaturesFile } from '@/types/index.ts';

const PUBLIC_NATURES_BYTES = fs.readFileSync(
  path.resolve(process.cwd(), 'public/cac-natures.json'),
);
const PUBLIC_NATURES: CacNaturesFile = JSON.parse(
  PUBLIC_NATURES_BYTES.toString('utf8').replace(/^\uFEFF/, ''),
);

function makeApp(overrides: Partial<CacApplication> = {}): CacApplication {
  return {
    id: 'app-1',
    userId: 'user-1',
    businessId: null,
    entityType: 'business_name',
    proposedName: 'Kora Loom Ventures',
    natureOfBusiness: null,
    status: 'pending_payment',
    avCode: 'AV-1',
    feeAmount: 25000,
    paystackRef: 'PAY-1',
    paymentStatus: 'pending',
    businessInfo: null,
    proprietors: null,
    documents: null,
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

describe('QA Hunter: companyInfoHelpers & cacNaturesService invariants', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetCacNaturesCacheForTesting();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deduplicates concurrent cacNatures fetches and never caches failures', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls += 1;
        if (calls === 1) {
          return new Response('Gateway down', { status: 502 });
        }
        return new Response(PUBLIC_NATURES_BYTES, { status: 200 });
      }),
    );

    await expect(fetchCacNatures()).rejects.toThrow(/502/);

    // Second wave: 3 parallel callers share 1 network call
    const [a, b, c] = await Promise.all([
      fetchCacNatures(),
      fetchCacNatures(),
      fetchCacNatures(),
    ]);
    expect(calls).toBe(2);
    expect(Object.keys(a)).toHaveLength(45);
    expect(b).toBe(a);
    expect(c).toBe(a);

    // Subsequent call uses cached object
    await fetchCacNatures();
    expect(calls).toBe(2);
  });

  it('rejects malformed cac-natures payloads cleanly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify([]), { status: 200 })),
    );
    await expect(fetchCacNatures()).rejects.toThrow(/malformed/i);
  });

  it('formats combined streetNumber + address without duplicating existing prefixes', () => {
    expect(formatBusinessStreetAddress({ streetNumber: '14', address: 'Allen Avenue' })).toBe(
      '14 Allen Avenue',
    );
    expect(formatBusinessStreetAddress({ streetNumber: '14', address: '14 Allen Avenue' })).toBe(
      '14 Allen Avenue',
    );
    expect(formatBusinessStreetAddress({ streetNumber: '', address: 'Plot 5 Marina' })).toBe(
      'Plot 5 Marina',
    );
    expect(formatBusinessStreetAddress(null)).toBe('');
  });

  it('prefills category from stored natureCategory or infers from legacy specificNature', () => {
    const cat = 'Digital Services - Commerce & Retail Services';
    const spec = PUBLIC_NATURES[cat].specificNatureOfBusiness[0].name;

    expect(findCategoryForSpecificNature(PUBLIC_NATURES, spec)).toBe(cat);
    expect(findCategoryForSpecificNature(PUBLIC_NATURES, 'Nonexistent Item')).toBe('');

    const inferred = buildInitialCompanyInfoValues(
      makeApp({ natureOfBusiness: spec }),
      PUBLIC_NATURES,
      { email: 'u@x.ng', phone: '08031234567' },
      new Date('2026-12-28T10:00:00.000Z'),
    );
    expect(inferred.entityType).toBe('sole_proprietorship');
    expect(inferred.natureCategory).toBe(cat);
    expect(inferred.specificNature).toBe(spec);
    expect(inferred.email).toBe('u@x.ng');
    expect(inferred.commencementDate).toBe('2026-12-28');

    const partnershipPrefill = buildInitialCompanyInfoValues(
      makeApp({ entityType: 'partnership', natureOfBusiness: spec }),
      PUBLIC_NATURES,
      { email: 'u@x.ng', phone: '08031234567' },
    );
    expect(partnershipPrefill.entityType).toBe('partnership');
  });

  it('enforces required fields, category-specific pairing, streetNumber rules, and 25-day bounds', () => {
    const cat = 'Digital Services - Commerce & Retail Services';
    const spec = PUBLIC_NATURES[cat].specificNatureOfBusiness[0].name;
    const refNow = new Date('2026-12-28T10:00:00.000Z');

    const okErrors = validateCompanyInfoValues(
      {
        entityType: 'sole_proprietorship',
        natureCategory: cat,
        specificNature: spec,
        email: 'ops@koraloom.ng',
        phone: '08031234567',
        state: 'Lagos',
        city: 'Ikeja',
        streetNumber: '14',
        address: 'Allen Avenue, Ikeja',
        commencementDate: shiftUtcYmd(-25, refNow),
      },
      PUBLIC_NATURES,
      refNow,
    );
    expect(okErrors).toEqual({});

    const badErrors = validateCompanyInfoValues(
      {
        entityType: 'partnership',
        natureCategory: cat,
        specificNature: 'Definitely Belongs To Another Category',
        email: 'bad-email',
        phone: '',
        state: 'InvalidState',
        city: 'X',
        streetNumber: '',
        address: 'Allen Avenue Without Digit',
        commencementDate: shiftUtcYmd(-26, refNow),
      },
      PUBLIC_NATURES,
      refNow,
    );
    expect(badErrors.specificNature).toMatch(/chosen category/i);
    expect(badErrors.email).toBeTruthy();
    expect(badErrors.phone).toBeTruthy();
    expect(badErrors.state).toBeTruthy();
    expect(badErrors.city).toBeTruthy();
    expect(badErrors.streetNumber).toBeTruthy();
    expect(badErrors.commencementDate).toContain('25 days');
  });

  it('resolveSuggestedNatureSelection maps canonical or case-shifted AI suggestions safely', () => {
    const categories = Object.keys(PUBLIC_NATURES);
    const sampleCat = categories[1];
    const sampleSpecific = PUBLIC_NATURES[sampleCat].specificNatureOfBusiness[0].name.trim();

    expect(
      resolveSuggestedNatureSelection(
        PUBLIC_NATURES,
        `  ${sampleCat.toLowerCase()} `,
        ` ${sampleSpecific.toLowerCase()} `,
      ),
    ).toEqual({
      natureCategory: sampleCat,
      specificNature: sampleSpecific,
    });

    // Falls back via specific nature lookup if lineOfBusiness label drifted slightly
    expect(
      resolveSuggestedNatureSelection(
        PUBLIC_NATURES,
        'Non-Existent Drift Label',
        sampleSpecific,
      ),
    ).toEqual({
      natureCategory: sampleCat,
      specificNature: sampleSpecific,
    });

    // Returns valid category with empty specificNature when specific item does not exist
    expect(
      resolveSuggestedNatureSelection(
        PUBLIC_NATURES,
        sampleCat,
        'UNKNOWN SPECIFIC ACTIVITY',
      ),
    ).toEqual({
      natureCategory: sampleCat,
      specificNature: '',
    });

    expect(
      resolveSuggestedNatureSelection(PUBLIC_NATURES, 'No Match', 'No Match'),
    ).toBeNull();
    expect(
      resolveSuggestedNatureSelection(null, sampleCat, sampleSpecific),
    ).toBeNull();
  });
});
