import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const { apiMock } = vi.hoisted(() => ({
  apiMock: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('@/lib/axios.ts', () => ({
  default: apiMock,
  API_BASE_URL: '/api/v1',
  getErrorMessage: (err: unknown, fallback = 'Request failed') => {
    const maybe = err as { response?: { data?: { error?: { message?: string } } } };
    return (
      maybe?.response?.data?.error?.message ||
      (err instanceof Error ? err.message : fallback)
    );
  },
}));

import CacChat from '@/components/cac/CacChat.tsx';
import CacCertificatePreview from '@/components/cac/CacCertificatePreview.tsx';
import { CAC_NAME_GUIDE_RULES, isSingleProprietorComplete } from '@/components/cac/cacData.ts';
import {
  CAC_VALIDATION_CODES,
  validateNoDuplicateNames,
  validateStep2Issues,
} from '@/components/cac/cacValidation.ts';
import { normalizeProprietorForSave } from '@/components/cac/proprietorHelpers.ts';
import CacCompanyInfo from '@/pages/cac/CacCompanyInfo.tsx';
import CacLanding from '@/pages/cac/CacLanding.tsx';
import CacNameSearch from '@/pages/cac/CacNameSearch.tsx';
import CacPay from '@/pages/cac/CacPay.tsx';
import CacTracking from '@/pages/cac/CacTracking.tsx';
import CacWizard from '@/pages/cac/CacWizard.tsx';
import { resetCacNaturesCacheForTesting } from '@/services/cacNaturesService.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { getDefaultCacFeeNgn, useCacStore } from '@/stores/cac.store.ts';
import type { CacApplication } from '@/types/index.ts';

const PUBLIC_NATURES_PARSED = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'public/cac-natures.json'), 'utf8').replace(/^\uFEFF/, ''),
);

function recentIsoDate(daysBack = 3): string {
  return new Date(Date.now() - daysBack * 86_400_000).toISOString().slice(0, 10);
}

function makeReadyPendingApp(overrides: Partial<CacApplication> = {}): CacApplication {
  const docStub = {
    key: 'cac/doc.png',
    filename: 'doc.png',
    mimeType: 'image/png',
    sizeBytes: 120,
    uploadedAt: '2026-12-20T10:00:00.000Z',
  };
  return {
    id: 'qa-app-1',
    userId: 'user-1',
    businessId: null,
    entityType: 'sole_proprietorship',
    proposedName: 'Kora Crest Ventures',
    alternateName: 'Kora Crest Trading',
    natureOfBusiness: 'General Trading & Merchandising',
    status: 'pending_payment',
    avCode: 'AV-QA-001',
    feeAmount: 25000,
    paystackRef: 'CACPAY-QA-001',
    paymentStatus: 'pending',
    businessInfo: {
      email: 'ops@koracrest.ng',
      phone: '08031234567',
      streetNumber: '14',
      address: 'Allen Avenue, Ikeja',
      city: 'Ikeja',
      state: 'Lagos',
      commencementDate: recentIsoDate(3),
    },
    proprietors: [
      {
        fullName: 'Nwosu Adaeze',
        surname: 'Nwosu',
        firstName: 'Adaeze',
        nationality: 'Nigerian',
        dateOfBirth: '1992-05-14',
        sex: 'female',
        email: 'adaeze@koracrest.ng',
        phone: '08031234567',
        lga: 'Eti-Osa',
        streetNumber: '4',
        address: 'Admiralty Way',
        city: 'Lekki',
        state: 'Lagos',
        occupation: 'Merchant',
        idType: 'nin_slip',
        idNumberLast4: '12345678901',
      },
    ],
    documents: {
      idDocument: docStub,
      passportPhoto: docStub,
      signature: docStub,
    },
    queryReason: null,
    externalId: null,
    bnNumber: null,
    approvedAt: null,
    submittedAt: null,
    timeline: [],
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    ...overrides,
  };
}

describe('QA Hunter — CAC Fixes Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useCacStore.getState().clear();
    Element.prototype.scrollIntoView = vi.fn();
    apiMock.get.mockResolvedValue({ data: { success: true, data: [] } });
    apiMock.post.mockResolvedValue({ data: { success: true, data: null } });
    apiMock.patch.mockResolvedValue({ data: { success: true, data: null } });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    resetCacNaturesCacheForTesting();
  });

  describe('Phase 1 — CAC Fee ₦25,000 fallbacks and existing-row compatibility', () => {
    it('uses 25000 fallback across store, CacLanding, CacNameSearch, and CacChat when config is absent', async () => {
      const user = userEvent.setup();
      expect(getDefaultCacFeeNgn()).toBe(25000);

      render(
        <MemoryRouter initialEntries={['/cac']}>
          <Routes>
            <Route path="/cac" element={<CacLanding />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(await screen.findByTestId('cac-fee-display')).toHaveTextContent('25,000');
      expect(document.body.textContent).toContain('₦25,000.00 settles & files');
      expect(document.body.textContent).not.toContain('35,000');

      cleanup();

      render(
        <MemoryRouter initialEntries={['/cac/search']}>
          <Routes>
            <Route path="/cac/search" element={<CacNameSearch />} />
          </Routes>
          <CacChat />
        </MemoryRouter>,
      );

      expect(screen.getByTestId('cac-payment-copy')).toHaveTextContent('₦25,000');
      expect(screen.getByTestId('cac-payment-copy')).not.toHaveTextContent('35,000');

      await user.click(screen.getByTestId('cac-chat-trigger'));
      const drawer = await screen.findByTestId('cac-chat-drawer');
      expect(drawer).toHaveTextContent('25,000');
      expect(drawer).not.toHaveTextContent('35,000');
    });

    it('preserves stored feeAmount on legacy pre-existing applications at checkout', async () => {
      const legacyApp = makeReadyPendingApp({
        id: 'legacy-35k',
        feeAmount: 35000,
        proprietors: [
          {
            ...makeReadyPendingApp().proprietors![0],
            idType: 'drivers_license',
            idNumberLast4: '4819',
          },
        ],
      });
      apiMock.get.mockImplementation((url: string) => {
        if (url === '/cac/applications/legacy-35k') {
          return Promise.resolve({ data: { success: true, data: legacyApp } });
        }
        return Promise.resolve({ data: { success: true, data: [] } });
      });

      render(
        <MemoryRouter initialEntries={['/cac/pay/legacy-35k']}>
          <Routes>
            <Route path="/cac/pay/:id" element={<CacPay />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(await screen.findByTestId('cac-checkout-amount')).toHaveTextContent('35,000');
    });
  });

  describe('Phase 2 — Full 11-digit NIN validation, persistence, and unmasked display', () => {
    it('enforces 11 numeric digits in validateStep2Issues, isSingleProprietorComplete, and normalizeProprietorForSave', () => {
      const baseProp = makeReadyPendingApp().proprietors![0];

      expect(validateStep2Issues(baseProp)).toEqual([]);
      expect(isSingleProprietorComplete(baseProp)).toBe(true);

      const saved = normalizeProprietorForSave({
        ...baseProp,
        idNumberLast4: '1234-567-890199',
      });
      expect(saved.idNumberLast4).toBe('12345678901');

      const tenDigits = validateStep2Issues({ ...baseProp, idNumberLast4: '1234567890' });
      expect(tenDigits.map((i) => i.code)).toContain(CAC_VALIDATION_CODES.ID_LAST4_INVALID);
      expect(tenDigits[0].message).toBe('Enter your 11-digit NIN');
      expect(isSingleProprietorComplete({ ...baseProp, idNumberLast4: '1234567890' })).toBe(false);

      const fourDigitNin = validateStep2Issues({ ...baseProp, idNumberLast4: '4819' });
      expect(fourDigitNin.map((i) => i.code)).toContain(CAC_VALIDATION_CODES.ID_LAST4_INVALID);
      expect(isSingleProprietorComplete({ ...baseProp, idNumberLast4: '4819' })).toBe(false);

      // Legacy non-NIN ID remains complete at 4 digits
      expect(
        isSingleProprietorComplete({
          ...baseProp,
          idType: 'drivers_license',
          idNumberLast4: '4819',
        }),
      ).toBe(true);
    });

    it('collects 11-digit NIN on CacWizard, rejects 10 digits, and renders full NIN unmasked across review, tracking, and preview', async () => {
      const user = userEvent.setup();
      const draftApp = makeReadyPendingApp({
        id: 'qa-nin-1',
        status: 'awaiting_details',
        paymentStatus: 'paid',
        proprietors: [
          {
            ...makeReadyPendingApp().proprietors![0],
            idNumberLast4: '',
          },
        ],
      });
      const completeApp = makeReadyPendingApp({
        id: 'qa-nin-1',
        status: 'approved',
        paymentStatus: 'paid',
        bnNumber: 'BN-771122',
      });

      let current = draftApp;
      apiMock.get.mockImplementation((url: string) => {
        if (url === '/cac/applications/qa-nin-1') {
          return Promise.resolve({ data: { success: true, data: current } });
        }
        return Promise.resolve({ data: { success: true, data: [] } });
      });
      apiMock.patch.mockImplementation((_url: string, body: { proprietors?: CacApplication['proprietors'] }) => {
        if (body?.proprietors) {
          current = { ...current, proprietors: body.proprietors };
        }
        return Promise.resolve({ data: { success: true, data: current } });
      });

      render(
        <MemoryRouter initialEntries={['/cac/apply/qa-nin-1']}>
          <Routes>
            <Route path="/cac/apply/:id" element={<CacWizard />} />
          </Routes>
        </MemoryRouter>,
      );

      const ninInput = (await screen.findByLabelText(/NIN \(11 digits\)/i)) as HTMLInputElement;
      expect(ninInput.maxLength).toBe(11);

      await user.type(ninInput, '1234567890');
      expect(ninInput.value).toBe('1234567890');
      await user.click(screen.getByTestId('cac-step1-next'));
      expect(await screen.findByTestId('cac-fix-summary-panel')).toHaveTextContent(
        'Enter your 11-digit NIN',
      );

      await user.type(ninInput, '199');
      expect(ninInput.value).toBe('12345678901');
      await user.click(screen.getByTestId('cac-step1-next'));
      expect(await screen.findByTestId('cac-wizard-step-2')).toBeInTheDocument();

      await user.click(screen.getByTestId('cac-step2-next'));
      const reviewCard = await screen.findByTestId('cac-review-proprietor-0');
      expect(reviewCard).toHaveTextContent('12345678901');
      expect(reviewCard).not.toHaveTextContent('****12345678901');

      cleanup();
      current = completeApp;
      render(
        <MemoryRouter initialEntries={['/cac/track/qa-nin-1']}>
          <Routes>
            <Route path="/cac/track/:id" element={<CacTracking />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(await screen.findByText(/NIN 12345678901/)).toBeInTheDocument();
      expect(document.body.textContent).not.toContain('****12345678901');

      cleanup();
      render(
        <CacCertificatePreview
          application={completeApp}
          onDownload={async () => {}}
          downloadingKind={null}
        />,
      );
      await user.click(screen.getByRole('tab', { name: /Status Report/i }));
      expect(screen.getByTestId('cac-status-report-sheet')).toHaveTextContent('12345678901');
      expect(screen.getByTestId('cac-status-report-sheet')).not.toHaveTextContent('****');
    });
  });

  describe('Phase 3 — Simplified Stage 1 Search, 4 Tips, Duplicate Guard, and Availability Blocking', () => {
    it('validateNoDuplicateNames detects case/whitespace duplicates across pairs and ignores blanks', () => {
      expect(validateNoDuplicateNames(['Alpha Ventures', 'Beta Enterprises', ''])).toEqual({});
      expect(validateNoDuplicateNames(['', '  ', 'Gamma Services'])).toEqual({});
      expect(validateNoDuplicateNames(['Alpha Ventures', 'alpha   ventures', ''])).toEqual({
        1: expect.stringMatching(/Duplicate/i),
      });
      expect(validateNoDuplicateNames(['Alpha Ventures', 'Beta Ltd', '  BETA LTD '])).toEqual({
        2: expect.stringMatching(/Duplicate/i),
      });
      expect(validateNoDuplicateNames(['Alpha Ventures', 'Beta Enterprises', 'ALPHA VENTURES'])).toEqual({
        2: expect.stringMatching(/Duplicate/i),
      });
      expect(validateNoDuplicateNames(['Same Name', 'same name', '  SAME   NAME '])).toEqual({
        1: expect.stringMatching(/Duplicate/i),
        2: expect.stringMatching(/Duplicate/i),
      });
    });

    it('renders 4 approved naming rules verbatim, removes category/AI studio, and enforces duplicate block', async () => {
      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/cac/search']}>
          <Routes>
            <Route path="/cac/search" element={<CacNameSearch />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.queryByTestId('cac-availability-card')).not.toBeInTheDocument();
      expect(screen.queryByTestId('cac-search-line-of-business')).not.toBeInTheDocument();
      expect(screen.queryByTestId('cac-search-specific-nature')).not.toBeInTheDocument();
      expect(screen.queryByTestId('cac-ai-assist-btn')).not.toBeInTheDocument();

      expect(
        screen.getByText('Enter up to 3 preferred business name options and click Continue Registration.'),
      ).toBeInTheDocument();
      expect(screen.getByText('Tips for Choosing a CAC-Approved Business Name')).toBeInTheDocument();

      const items = Array.from(screen.getByTestId('cac-name-tips').querySelectorAll('li')).map(
        (li) => li.textContent?.trim(),
      );
      expect(items).toHaveLength(4);
      expect(items).toEqual(CAC_NAME_GUIDE_RULES.map((r) => r.text));

      const input1 = screen.getByPlaceholderText(/Kolawole Fresh Foods Enterprises/i);
      const input2 = screen.getByPlaceholderText(/second idea/i);
      const input3 = screen.getByPlaceholderText(/third fallback/i);

      await user.type(input1, 'Zeta Logistics Ventures');
      await user.type(input2, 'Beta Farms Ventures');
      await user.type(input3, 'zeta   logistics  ventures');

      expect(screen.getByTestId('cac-name-duplicate-error-3')).toHaveTextContent(
        'Duplicate of choice 1 — enter a different name.',
      );
      await user.click(screen.getByTestId('cac-search-submit'));
      expect(screen.getByTestId('cac-search-error')).toHaveTextContent(/must be unique/i);
      expect(apiMock.post).not.toHaveBeenCalled();
    });

    it('blocks caution, unavailable, and compliance blockers without override; shows unique green banner and prevents double submit', async () => {
      const user = userEvent.setup();
      let verdictMode: 'caution' | 'blocker' | 'available' = 'caution';
      let resolvePendingSearch: ((val: unknown) => void) | null = null;

      apiMock.post.mockImplementation((url: string) => {
        if (url === '/cac/search') {
          if (verdictMode === 'caution') {
            return Promise.resolve({
              data: {
                success: true,
                data: {
                  query: 'Kora Bloom Enterprises',
                  normalizedQuery: 'KORA BLOOM ENTERPRISES',
                  available: false,
                  verdict: 'caution',
                  matches: [{ name: 'KORA BLOOM SERVICES', severity: 'close', similarityScore: 91, reason: 'Similar' }],
                  complianceIssues: [],
                  suggestions: ['KORA BLOOM FOODS VENTURES'],
                  checkedAt: '2026-12-30T10:00:00.000Z',
                  source: 'cac_api',
                  degraded: false,
                },
              },
            });
          }
          if (verdictMode === 'blocker') {
            return Promise.resolve({
              data: {
                success: true,
                data: {
                  query: 'Federal Mint Ventures',
                  normalizedQuery: 'FEDERAL MINT VENTURES',
                  available: true,
                  verdict: 'available',
                  matches: [],
                  complianceIssues: [
                    { code: 'RESTRICTED_WORD', severity: 'blocker', message: 'Restricted word "Federal" requires CAC consent.' },
                  ],
                  suggestions: [],
                  checkedAt: '2026-12-30T10:00:00.000Z',
                  source: 'cac_api',
                  degraded: false,
                },
              },
            });
          }
          return new Promise((resolve) => {
            resolvePendingSearch = resolve;
          });
        }
        if (url === '/cac/applications') {
          return Promise.resolve({
            data: {
              success: true,
              data: {
                application: makeReadyPendingApp({ id: 'qa-stage2-nav', proposedName: 'Unique Horizon Enterprises' }),
                payment: {
                  reference: 'CACPAY-QA-NAV',
                  amount: 25000,
                  currency: 'NGN',
                  mode: 'mock',
                  authorizationUrl: '/cac/pay/qa-stage2-nav',
                  accessCode: 'MOCK',
                },
              },
            },
          });
        }
        return Promise.resolve({ data: { success: true, data: null } });
      });

      render(
        <MemoryRouter initialEntries={['/cac/search']}>
          <Routes>
            <Route path="/cac/search" element={<CacNameSearch />} />
            <Route path="/cac/info/:id" element={<div data-testid="arrived-company-info">Company Info</div>} />
          </Routes>
        </MemoryRouter>,
      );

      const input1 = screen.getByPlaceholderText(/Kolawole Fresh Foods Enterprises/i);
      const input2 = screen.getByPlaceholderText(/second idea/i);
      await user.type(input1, 'Kora Bloom Enterprises');
      await user.type(input2, 'Kora Harvest Ventures');

      // 1. Caution verdict blocks with conflict error even on repeated submit
      await user.click(screen.getByTestId('cac-search-submit'));
      expect(await screen.findByTestId('cac-search-error')).toHaveTextContent('KORA BLOOM SERVICES');
      await user.click(screen.getByTestId('cac-search-submit'));
      await waitFor(() => {
        expect(apiMock.post.mock.calls.filter((c) => c[0] === '/cac/search')).toHaveLength(2);
      });
      expect(apiMock.post).not.toHaveBeenCalledWith('/cac/applications', expect.anything());

      // 2. Compliance blocker stops progression
      verdictMode = 'blocker';
      await user.clear(input1);
      await user.type(input1, 'Federal Mint Ventures');
      await user.click(screen.getByTestId('cac-search-submit'));
      expect(await screen.findByTestId('cac-search-error')).toHaveTextContent('Restricted word "Federal"');
      expect(apiMock.post).not.toHaveBeenCalledWith('/cac/applications', expect.anything());

      // 3. Double-click during pending request fires only once; available verdict shows green banner & navigates
      verdictMode = 'available';
      await user.clear(input1);
      await user.type(input1, 'Unique Horizon Enterprises');
      const submitBtn = screen.getByTestId('cac-search-submit');
      await user.click(submitBtn);
      await user.click(submitBtn);
      expect(apiMock.post.mock.calls.filter((c) => c[0] === '/cac/search')).toHaveLength(4);

      resolvePendingSearch!({
        data: {
          success: true,
          data: {
            query: 'Unique Horizon Enterprises',
            normalizedQuery: 'UNIQUE HORIZON ENTERPRISES',
            available: true,
            verdict: 'available',
            matches: [],
            complianceIssues: [],
            suggestions: [],
            checkedAt: '2026-12-30T10:00:00.000Z',
            source: 'cac_api',
            degraded: false,
          },
        },
      });

      expect(await screen.findByTestId('cac-availability-success')).toHaveTextContent(
        'Name is unique — you can continue',
      );
      expect(await screen.findByTestId('arrived-company-info')).toBeInTheDocument();
    });

    it('continues non-blockingly on /cac/search network failure without showing green unique confirmation', async () => {
      const user = userEvent.setup();
      apiMock.post.mockImplementation((url: string) => {
        if (url === '/cac/search') {
          return Promise.reject(new Error('ETIMEDOUT'));
        }
        if (url === '/cac/applications') {
          return Promise.resolve({
            data: {
              success: true,
              data: {
                application: makeReadyPendingApp({ id: 'qa-net-err', proposedName: 'Nile Craft Enterprises' }),
                payment: {
                  reference: 'CACPAY-NET',
                  amount: 25000,
                  currency: 'NGN',
                  mode: 'mock',
                  authorizationUrl: '/cac/pay/qa-net-err',
                  accessCode: 'MOCK',
                },
              },
            },
          });
        }
        return Promise.resolve({ data: { success: true, data: null } });
      });

      render(
        <MemoryRouter initialEntries={['/cac/search']}>
          <Routes>
            <Route path="/cac/search" element={<CacNameSearch />} />
            <Route path="/cac/info/:id" element={<div data-testid="arrived-company-info">Company Info</div>} />
          </Routes>
        </MemoryRouter>,
      );

      await user.type(screen.getByPlaceholderText(/Kolawole Fresh Foods Enterprises/i), 'Nile Craft Enterprises');
      await user.type(screen.getByPlaceholderText(/second idea/i), 'Nile Craft Studios Ventures');
      await user.click(screen.getByTestId('cac-search-submit'));

      expect(await screen.findByTestId('arrived-company-info')).toBeInTheDocument();
      expect(screen.queryByTestId('cac-availability-success')).not.toBeInTheDocument();
    });

    it('cleans up unique confirmation timer cleanly when unmounted before delay expires', async () => {
      const user = userEvent.setup();
      const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
      apiMock.post.mockImplementation((url: string) => {
        if (url === '/cac/search') {
          return Promise.resolve({
            data: {
              success: true,
              data: {
                query: 'Zebra Mint Ventures',
                normalizedQuery: 'ZEBRA MINT VENTURES',
                available: true,
                verdict: 'available',
                matches: [],
                complianceIssues: [],
                suggestions: [],
                checkedAt: '2026-12-30T10:00:00.000Z',
                source: 'cac_api',
                degraded: false,
              },
            },
          });
        }
        return Promise.resolve({
          data: {
            success: true,
            data: {
              application: makeReadyPendingApp({ id: 'qa-unmount-1', proposedName: 'Zebra Mint Ventures' }),
              payment: {
                reference: 'CACPAY-UNMOUNT',
                amount: 25000,
                currency: 'NGN',
                mode: 'mock',
                authorizationUrl: '/cac/pay/qa-unmount-1',
                accessCode: 'MOCK',
              },
            },
          },
        });
      });

      const { unmount } = render(
        <MemoryRouter initialEntries={['/cac/search']}>
          <Routes>
            <Route path="/cac/search" element={<CacNameSearch />} />
            <Route path="/cac/info/:id" element={<div data-testid="arrived-company-info">Company Info</div>} />
          </Routes>
        </MemoryRouter>,
      );

      await user.type(screen.getByPlaceholderText(/Kolawole Fresh Foods Enterprises/i), 'Zebra Mint Ventures');
      await user.type(screen.getByPlaceholderText(/second idea/i), 'Zebra Mint Trading Company');
      await user.click(screen.getByTestId('cac-search-submit'));

      expect(await screen.findByTestId('cac-availability-success')).toHaveTextContent(
        'Name is unique — you can continue',
      );
      unmount();
      expect(clearTimeoutSpy).toHaveBeenCalled();
    });
  });

  describe('Phase 4 — CacWizard Pre-Payment Progress Banner', () => {
    it('hides fee amount and paid wording while paymentStatus is pending, showing fee only once paid', async () => {
      const pendingIncomplete = makeReadyPendingApp({
        id: 'qa-wiz-unpaid',
        status: 'pending_payment',
        paymentStatus: 'pending',
        proprietors: [],
        documents: {},
      });
      const pendingReady = makeReadyPendingApp({
        id: 'qa-wiz-ready',
        status: 'pending_payment',
        paymentStatus: 'pending',
      });
      const paidApp = makeReadyPendingApp({
        id: 'qa-wiz-paid',
        status: 'awaiting_details',
        paymentStatus: 'paid',
      });

      apiMock.get.mockImplementation((url: string) => {
        if (url === '/cac/applications/qa-wiz-unpaid') {
          return Promise.resolve({ data: { success: true, data: pendingIncomplete } });
        }
        if (url === '/cac/applications/qa-wiz-ready') {
          return Promise.resolve({ data: { success: true, data: pendingReady } });
        }
        if (url === '/cac/applications/qa-wiz-paid') {
          return Promise.resolve({ data: { success: true, data: paidApp } });
        }
        return Promise.resolve({ data: { success: true, data: [] } });
      });

      // 1. Pre-payment with incomplete sections
      render(
        <MemoryRouter initialEntries={['/cac/apply/qa-wiz-unpaid']}>
          <Routes>
            <Route path="/cac/apply/:id" element={<CacWizard />} />
          </Routes>
        </MemoryRouter>,
      );
      const unpaidBanner = await screen.findByTestId('cac-wizard-progress-banner');
      expect(unpaidBanner.textContent?.trim()).toBe('2 sections remaining');
      expect(unpaidBanner).not.toHaveTextContent(/paid|25,000|35,000|₦/i);

      // 2. Pre-payment with all sections completed
      cleanup();
      useCacStore.getState().clear();
      render(
        <MemoryRouter initialEntries={['/cac/apply/qa-wiz-ready']}>
          <Routes>
            <Route path="/cac/apply/:id" element={<CacWizard />} />
          </Routes>
        </MemoryRouter>,
      );
      const readyBanner = await screen.findByTestId('cac-wizard-progress-banner');
      expect(readyBanner.textContent?.trim()).toBe('all sections ready for final review');
      expect(readyBanner).not.toHaveTextContent(/paid|25,000|₦/i);

      // 3. Post-payment displays fee + paid prefix + progress
      cleanup();
      useCacStore.getState().clear();
      render(
        <MemoryRouter initialEntries={['/cac/apply/qa-wiz-paid']}>
          <Routes>
            <Route path="/cac/apply/:id" element={<CacWizard />} />
          </Routes>
        </MemoryRouter>,
      );
      const paidBanner = await screen.findByTestId('cac-wizard-progress-banner');
      expect(paidBanner).toHaveTextContent('₦25,000.00 paid — all sections ready for final review');
    });
  });

  describe('Phase 5 — Stage 2 Company Info "Let AI assist" Flow', () => {
    beforeEach(() => {
      useAuthStore.setState({ user: { id: 'user-1', email: 'owner@kora.ng', phone: '08031234567' } as never });
      resetCacNaturesCacheForTesting();
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => PUBLIC_NATURES_PARSED,
        }),
      );
    });

    it('opens AI assist, suggests canonical category + specific nature, keeps manual override editable, and handles failures gracefully', async () => {
      const user = userEvent.setup();
      let failAi = false;

      const infoApp = makeReadyPendingApp({
        id: 'qa-ai-info-1',
        proposedName: 'CloudKora Ventures',
        natureOfBusiness: null,
        businessInfo: {
          email: 'owner@kora.ng',
          phone: '08031234567',
          streetNumber: '14',
          address: 'Allen Avenue, Ikeja',
          city: 'Ikeja',
          state: 'Lagos',
          commencementDate: recentIsoDate(3),
        },
      });
      const updatedApp = makeReadyPendingApp({
        ...infoApp,
        natureOfBusiness: 'GENERAL MERCHANDISE',
      });

      apiMock.get.mockImplementation((url: string) => {
        if (url === '/cac/applications/qa-ai-info-1') {
          return Promise.resolve({ data: { success: true, data: infoApp } });
        }
        return Promise.resolve({ data: { success: true, data: [] } });
      });
      apiMock.post.mockImplementation((url: string) => {
        if (url === '/cac/suggest-category') {
          if (failAi) {
            return Promise.reject({
              response: {
                data: { error: { message: 'AI helper is temporarily busy.' } },
              },
            });
          }
          return Promise.resolve({
            data: {
              success: true,
              data: {
                lineOfBusiness: 'Digital Services - Computing & Infrastructure Services',
                natureOfBusiness: 'SOFTWARE AS A SERVICE (SAAS)',
                provider: 'groq',
                model: 'qwen',
              },
            },
          });
        }
        return Promise.resolve({ data: { success: true, data: null } });
      });
      apiMock.patch.mockImplementation((url: string) => {
        if (url === '/cac/applications/qa-ai-info-1/company-info') {
          return Promise.resolve({ data: { success: true, data: updatedApp } });
        }
        return Promise.resolve({ data: { success: true, data: updatedApp } });
      });

      render(
        <MemoryRouter initialEntries={['/cac/info/qa-ai-info-1']}>
          <Routes>
            <Route path="/cac/info/:id" element={<CacCompanyInfo />} />
            <Route path="/cac/apply/:id" element={<div data-testid="arrived-wizard">Wizard</div>} />
          </Routes>
        </MemoryRouter>,
      );

      const categorySelect = (await screen.findByTestId('cac-nature-category')) as HTMLSelectElement;
      const specificSelect = screen.getByTestId('cac-specific-nature') as HTMLSelectElement;

      // Panel closed initially; dropdowns freely usable
      expect(screen.queryByTestId('cac-ai-assist-panel')).not.toBeInTheDocument();

      await user.click(screen.getByTestId('cac-ai-assist-btn'));
      expect(screen.getByTestId('cac-ai-assist-panel')).toBeInTheDocument();
      const descInput = screen.getByLabelText('Describe your business and what you sell.');
      const suggestBtn = screen.getByTestId('cac-suggest-category-btn');
      expect(suggestBtn).toBeDisabled();

      // Pressing Enter inside textarea runs AI suggest WITHOUT submitting parent form
      await user.type(descInput, 'We sell cloud bookkeeping SaaS software{enter}');
      await waitFor(() => {
        expect(apiMock.post).toHaveBeenCalledWith(
          '/cac/suggest-category',
          {
            description: 'We sell cloud bookkeeping SaaS software',
            proposedName: 'CloudKora Ventures',
          },
          expect.any(Object),
        );
      });
      expect(apiMock.patch).not.toHaveBeenCalled();

      await waitFor(() => {
        expect(categorySelect.value).toBe('Digital Services - Computing & Infrastructure Services');
        expect(specificSelect.value).toBe('SOFTWARE AS A SERVICE (SAAS)');
      });
      expect(screen.getByTestId('cac-ai-applied-hint')).toHaveTextContent(
        'Suggested by AI — you can edit anytime',
      );

      // Failed subsequent AI request renders inline error, leaves dropdowns enabled & values intact
      failAi = true;
      await user.click(suggestBtn);
      expect(await screen.findByTestId('cac-suggest-error')).toHaveTextContent(
        'AI helper is temporarily busy.',
      );
      expect(categorySelect.value).toBe('Digital Services - Computing & Infrastructure Services');
      expect(categorySelect).toBeEnabled();

      // Close panel cleanly and override manually; hint clears when manually edited
      await user.click(screen.getByTestId('cac-ai-assist-close'));
      expect(screen.queryByTestId('cac-ai-assist-panel')).not.toBeInTheDocument();

      const altCategory = Object.keys(PUBLIC_NATURES_PARSED).find(
        (key) => key !== 'Digital Services - Computing & Infrastructure Services',
      )!;
      await user.selectOptions(categorySelect, altCategory);
      expect(screen.queryByTestId('cac-ai-applied-hint')).not.toBeInTheDocument();
      const firstSpecific = specificSelect.querySelectorAll('option')[1].value;
      await user.selectOptions(specificSelect, firstSpecific);

      await user.click(screen.getByTestId('cac-info-submit'));
      await waitFor(() => {
        expect(apiMock.patch).toHaveBeenCalledWith(
          '/cac/applications/qa-ai-info-1/company-info',
          expect.objectContaining({
            natureCategory: altCategory,
            specificNature: firstSpecific,
          }),
        );
      });
      expect(await screen.findByTestId('arrived-wizard')).toBeInTheDocument();
    });

    it('rejects unmatched AI taxonomy suggestions without corrupting category select values', async () => {
      const user = userEvent.setup();
      const infoApp = makeReadyPendingApp({
        id: 'qa-ai-nomatch-1',
        proposedName: 'Unknown Orbit Ventures',
        natureOfBusiness: null,
        businessInfo: null,
      });

      apiMock.get.mockImplementation((url: string) => {
        if (url === '/cac/applications/qa-ai-nomatch-1') {
          return Promise.resolve({ data: { success: true, data: infoApp } });
        }
        return Promise.resolve({ data: { success: true, data: [] } });
      });
      apiMock.post.mockResolvedValue({
        data: {
          success: true,
          data: {
            lineOfBusiness: 'Nonexistent Alien Sector',
            natureOfBusiness: 'ORBITAL MINING',
            provider: 'groq',
            model: 'qwen',
          },
        },
      });

      render(
        <MemoryRouter initialEntries={['/cac/info/qa-ai-nomatch-1']}>
          <Routes>
            <Route path="/cac/info/:id" element={<CacCompanyInfo />} />
          </Routes>
        </MemoryRouter>,
      );

      const categorySelect = (await screen.findByTestId('cac-nature-category')) as HTMLSelectElement;
      await user.click(screen.getByTestId('cac-ai-assist-btn'));
      await user.type(
        screen.getByLabelText('Describe your business and what you sell.'),
        'We run bespoke space engineering services',
      );
      await user.click(screen.getByTestId('cac-suggest-category-btn'));

      expect(await screen.findByTestId('cac-suggest-error')).toHaveTextContent(
        /Could not match an exact CAC category/i,
      );
      expect(categorySelect.value).toBe('');
      expect(screen.queryByTestId('cac-ai-applied-hint')).not.toBeInTheDocument();
    });
  });

  describe('Phase 6 — Honest Submission Expectations (No Fake AV Code or Name Reserved Promises)', () => {
    it('shows explicit await-review submission notice in final wizard step and tracking without AV codes or reservation promises', async () => {
      const user = userEvent.setup();
      const readyDraft = makeReadyPendingApp({
        id: 'qa-honest-1',
        avCode: null,
        status: 'pending_payment',
        paymentStatus: 'pending',
        timeline: [
          {
            status: 'pending_payment',
            title: 'Application started',
            detail:
              'Your preferred names were saved for screening — nothing has been reserved with CAC yet. Complete your company details, owner information, and document uploads next.',
            timestamp: '2026-12-30T20:29:00.000Z',
            actor: 'system',
          },
        ],
      });
      const submittedApp = makeReadyPendingApp({
        ...readyDraft,
        status: 'submitted',
        paymentStatus: 'paid',
        timeline: [
          ...(readyDraft.timeline ?? []),
          {
            status: 'submitted',
            title: 'Submitted',
            detail:
              'Our CAC specialist has your filing and will review it personally. Nothing has been reserved or approved with CAC yet — please await review, name reservation, and registration updates here or by email.',
            timestamp: '2026-12-30T20:35:00.000Z',
            actor: 'applicant',
          },
        ],
      });

      apiMock.get.mockImplementation((url: string) => {
        if (url === '/cac/applications/qa-honest-1') {
          return Promise.resolve({ data: { success: true, data: readyDraft } });
        }
        return Promise.resolve({ data: { success: true, data: [] } });
      });

      // 1. CacLanding says "free availability screen" instead of "reserve free"
      render(
        <MemoryRouter initialEntries={['/cac']}>
          <Routes>
            <Route path="/cac" element={<CacLanding />} />
          </Routes>
        </MemoryRouter>,
      );
      expect(await screen.findByText('free availability screen')).toBeInTheDocument();
      expect(document.body.textContent).not.toMatch(/reserve free/i);

      // 2. Final step (Step 3 Review & send) of CacWizard sets realistic expectations
      cleanup();
      useCacStore.getState().clear();
      render(
        <MemoryRouter initialEntries={['/cac/apply/qa-honest-1']}>
          <Routes>
            <Route path="/cac/apply/:id" element={<CacWizard />} />
          </Routes>
        </MemoryRouter>,
      );
      await user.click(await screen.findByRole('tab', { name: /Review & Send/i }));
      const notice = await screen.findByTestId('cac-wizard-submission-notice');
      expect(notice).toHaveTextContent(/nothing has been reserved or registered with CAC yet/i);
      expect(notice).toHaveTextContent(/specialist review queue/i);
      expect(document.body.textContent).not.toMatch(/AV-BN-/i);

      // 3. CacPay clarifies queued review & manual CAC reservation after payment
      cleanup();
      useCacStore.getState().clear();
      render(
        <MemoryRouter initialEntries={['/cac/pay/qa-honest-1']}>
          <Routes>
            <Route path="/cac/pay/:id" element={<CacPay />} />
          </Routes>
        </MemoryRouter>,
      );
      await screen.findByTestId('cac-pay-confirm-btn');
      expect(document.body.textContent).toContain('Queued for specialist review');
      expect(document.body.textContent).toContain('not reserved with CAC yet');
      expect(document.body.textContent).not.toMatch(/AV-BN-/i);

      // 4. CacTracking shows awaiting review copy & zero AV-BN- or "name reserved" strings
      cleanup();
      useCacStore.getState().clear();
      apiMock.get.mockImplementation((url: string) => {
        if (url === '/cac/applications/qa-honest-1') {
          return Promise.resolve({ data: { success: true, data: submittedApp } });
        }
        return Promise.resolve({ data: { success: true, data: [] } });
      });
      render(
        <MemoryRouter initialEntries={['/cac/track/qa-honest-1']}>
          <Routes>
            <Route path="/cac/track/:id" element={<CacTracking />} />
          </Routes>
        </MemoryRouter>,
      );
      const hero = await screen.findByTestId('cac-status-hero');
      expect(hero).toHaveTextContent('Submitted — awaiting specialist review');
      expect(hero).toHaveTextContent(/not reserved or registered/i);
      expect(document.body.textContent).not.toMatch(/AV-BN-|Application created & name reserved|unlock the filing dossier/i);
    });
  });
});
