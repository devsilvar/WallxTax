import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { CacApplication, CacConfig } from '@/types/index.ts';

const { apiMock } = vi.hoisted(() => ({
  apiMock: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock('@/lib/axios.ts', () => ({
  default: apiMock,
  API_BASE_URL: '/api/v1',
  getErrorMessage: (err: unknown, fallback = 'Request failed') =>
    err instanceof Error ? err.message : fallback,
}));

import { buildNavSections } from '@/components/layout/navConfig.ts';
import { resolvePageTitle } from '@/lib/pageTitles.ts';
import { PATH_CHUNKS } from '@/lib/routeChunks.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import { DEFAULT_NATURE_OF_BUSINESS_CATALOG } from '@/components/cac/cacData.ts';
import {
  CAC_VALIDATION_CODES,
  MAX_COMMENCEMENT_AGE_DAYS,
  validateCommencementDate,
} from '@/components/cac/cacValidation.ts';
import CacShell from '@/components/cac/CacShell.tsx';
import { resetCacNaturesCacheForTesting } from '@/services/cacNaturesService.ts';

const PUBLIC_NATURES_BYTES = fs.readFileSync(
  path.resolve(process.cwd(), 'public/cac-natures.json'),
);
const PUBLIC_NATURES_PARSED = JSON.parse(
  PUBLIC_NATURES_BYTES.toString('utf8').replace(/^\uFEFF/, ''),
);

function recentIsoDate(daysBack = 5): string {
  return new Date(Date.now() - daysBack * 86_400_000).toISOString().slice(0, 10);
}
import CacLanding from '@/pages/cac/CacLanding.tsx';
import CacNameSearch from '@/pages/cac/CacNameSearch.tsx';
import CacCompanyInfo from '@/pages/cac/CacCompanyInfo.tsx';
import CacPay from '@/pages/cac/CacPay.tsx';
import CacWizard from '@/pages/cac/CacWizard.tsx';
import CacTracking from '@/pages/cac/CacTracking.tsx';

const MOCK_CONFIG: CacConfig = {
  provider: 'mock',
  feeAmount: 35000,
  currency: 'NGN',
  entityType: 'business_name',
  natureOfBusinessCatalog: [
    {
      code: 'BN-01',
      category: 'Commerce & Retail',
      label: 'General Trading & Merchandising',
      description: 'Wholesale and retail trading.',
    },
    {
      code: 'BN-04',
      category: 'Technology',
      label: 'Information Technology & Software Services',
      description: 'Software development and IT consulting.',
    },
  ],
};

function makeApplication(overrides: Partial<CacApplication> = {}): CacApplication {
  return {
    id: 'cac-app-1',
    userId: 'user-1',
    businessId: null,
    entityType: 'business_name',
    proposedName: 'Zion Harvest Enterprises',
    alternateName: 'Zion Fresh Foods',
    natureOfBusiness: 'General Trading & Merchandising',
    status: 'pending_payment',
    avCode: 'AV-BN-2026-49C2',
    feeAmount: 35000,
    paystackRef: 'CACPAY-REF-001',
    paymentStatus: 'pending',
    businessInfo: null,
    proprietors: null,
    documents: null,
    queryReason: null,
    externalId: null,
    bnNumber: null,
    approvedAt: null,
    submittedAt: null,
    timeline: [
      {
        status: 'pending_payment',
        title: 'Application staged & AV code allocated',
        detail: 'Availability code AV-BN-2026-49C2 reserved pending fee settlement.',
        timestamp: '2026-12-20T10:00:00.000Z',
        actor: 'applicant',
      },
    ],
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    ...overrides,
  };
}

function renderWithRoutes(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/cac" element={<CacShell />}>
          <Route index element={<CacLanding />} />
          <Route path="search" element={<CacNameSearch />} />
          <Route path="info/:id" element={<CacCompanyInfo />} />
          <Route path="pay/:id" element={<CacPay />} />
          <Route path="apply/:id" element={<CacWizard />} />
          <Route path="track" element={<CacTracking />} />
          <Route path="track/:id" element={<CacTracking />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('CAC Business Name Registration Flow', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    apiMock.post.mockReset();
    apiMock.patch.mockReset();
    apiMock.post.mockResolvedValue({ data: { success: true, data: null } });
    apiMock.patch.mockResolvedValue({ data: { success: true, data: null } });
    resetCacNaturesCacheForTesting();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/cac-natures.json')) {
          return new Response(PUBLIC_NATURES_BYTES, {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('{}', { status: 404 });
      }),
    );
    Element.prototype.scrollIntoView = vi.fn();
    useCacStore.getState().clear();
    useBusinessStore.setState({
      businesses: [],
      activeBusiness: null,
      isLoading: false,
      lastFetchedAt: null,
    });
    useAuthStore.setState({
      user: {
        id: 'user-1',
        email: 'founder@zionharvest.ng',
        fullName: 'Adaeze Nwosu',
        phone: '08031234567',
        role: 'USER',
        isVerified: true,
        isActive: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      isAuthenticated: true,
    });

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications') {
        return Promise.resolve({ data: { success: true, data: [] } });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });
  });

  it('registers Apply for CAC in navigation without requiring an existing business', () => {
    const sections = buildNavSections(
      ((_key: string, opts?: { defaultValue?: string }) =>
        opts?.defaultValue ?? _key) as Parameters<typeof buildNavSections>[0],
    );
    const cacItem = sections
      .flatMap((section) => section.items)
      .find((item) => item.to === '/cac');

    expect(cacItem).toBeDefined();
    expect(cacItem?.label).toBe('Apply for CAC');
    expect(cacItem?.permission).toBeUndefined();
    expect(resolvePageTitle('/cac')).toBe('Apply for CAC');
    expect(resolvePageTitle('/cac/search')).toBe('Register Business Name');
    expect(PATH_CHUNKS['/cac']?.length).toBeGreaterThan(0);
  });

  it('renders CacLanding with Naira fee schedule, specimen card, and resume filings link', async () => {
    const draftApp = makeApplication({
      id: 'cac-draft-1',
      status: 'awaiting_details',
      paymentStatus: 'paid',
    });

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications') {
        return Promise.resolve({ data: { success: true, data: [draftApp] } });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    renderWithRoutes('/cac');

    expect(document.querySelector('.cac-landing-calm')).not.toBeNull();
    expect(await screen.findByTestId('cac-fee-display')).toHaveTextContent('35,000');
    expect(screen.getByText(/Every filing is reviewed by a real person, not a bot\./i)).toBeInTheDocument();
    expect(screen.getByTestId('cac-start-cta')).toHaveTextContent('Register Business Name');

    const resumeList = await screen.findByTestId('cac-applications-list');
    expect(resumeList).toHaveTextContent('Zion Harvest Enterprises');
    expect(resumeList).toHaveTextContent('Almost done');
    expect(resumeList).toHaveTextContent('Continue form');
  });

  it('registers the business name via the CAC route without nature selection and proceeds to Company Info stage', async () => {
    const user = userEvent.setup();

    const stagedApp = makeApplication({
      id: 'cac-new-9',
      proposedName: 'Zion Harvest Ventures',
      natureOfBusiness: null,
    });

    apiMock.post.mockImplementation((url: string) => {
      if (url === '/cac/applications') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              application: stagedApp,
              payment: {
                reference: 'CACPAY-REF-99',
                amount: 35000,
                currency: 'NGN',
                mode: 'mock',
                authorizationUrl: '/cac/pay/cac-new-9',
                accessCode: 'MOCK_ACCESS',
              },
            },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-new-9') {
        return Promise.resolve({ data: { success: true, data: stagedApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderWithRoutes('/cac/search');

    expect(screen.queryByLabelText('What your business does')).not.toBeInTheDocument();

    const nameInput = screen.getByPlaceholderText(/Kolawole Fresh Foods Enterprises/i);
    await user.type(nameInput, 'Zion Harvest Ventures');

    await user.click(screen.getByTestId('cac-search-submit'));

    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications',
        expect.objectContaining({ proposedName: 'Zion Harvest Ventures' }),
      );
    });
    const postPayload = apiMock.post.mock.calls.find((c) => c[0] === '/cac/applications')?.[1] as Record<string, unknown>;
    expect(postPayload.natureOfBusiness).toBeUndefined();

    expect(
      await screen.findByTestId('cac-info-proposed-name', {}, { timeout: 5000 }),
    ).toHaveTextContent('Zion Harvest Ventures');
  });

  it('confirms payment on CacPay and records it as paid', async () => {
    const user = userEvent.setup();
    const pendingApp = makeApplication({ id: 'cac-pay-1', status: 'pending_payment' });
    const paidApp = makeApplication({
      id: 'cac-pay-1',
      status: 'awaiting_details',
      paymentStatus: 'paid',
    });

    let currentApp = pendingApp;

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-pay-1') {
        return Promise.resolve({ data: { success: true, data: currentApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    apiMock.post.mockImplementation((url: string) => {
      if (url === '/cac/applications/cac-pay-1/verify-payment') {
        currentApp = paidApp;
        return Promise.resolve({
          data: { success: true, data: { alreadyPaid: false, application: paidApp } },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    renderWithRoutes('/cac/pay/cac-pay-1');

    const confirmBtn = await screen.findByTestId('cac-pay-confirm-btn');
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications/cac-pay-1/verify-payment',
        expect.anything(),
      );
    });
  });  it('resumes CacWizard at Proprietor KYC when Business Info was previously saved and enforces upload limit', async () => {
    const user = userEvent.setup();
    const partialApp = makeApplication({
      id: 'cac-wiz-1',
      status: 'awaiting_details',
      paymentStatus: 'paid',
      businessInfo: {
        email: 'shop@zionharvest.ng',
        phone: '08031234567',
        address: '12 Marina Street',
        city: 'Lagos Island',
        state: 'Lagos',
        commencementDate: recentIsoDate(5),
      },
      proprietors: null,
      documents: null,
    });

    const savedPropApp = makeApplication({
      ...partialApp,
      proprietors: [
        {
          fullName: 'Adaeze Nwosu',
          nationality: 'Nigerian',
          dateOfBirth: '1992-05-14',
          sex: 'female',
          email: 'adaeze@zionharvest.ng',
          phone: '08031234567',
          address: '4 Admiralty Way',
          city: 'Lekki',
          state: 'Lagos',
          occupation: 'Merchant',
          idType: 'nin_slip',
          idNumberLast4: '4819',
        },
      ],
    });

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-wiz-1') {
        return Promise.resolve({ data: { success: true, data: partialApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    apiMock.patch.mockResolvedValue({ data: { success: true, data: savedPropApp } });

    renderWithRoutes('/cac/apply/cac-wiz-1');

    expect(await screen.findByTestId('cac-wizard-step-1')).toBeInTheDocument();
    expect(screen.getByTestId('cac-wizard-progress-banner')).toHaveTextContent('2 sections remaining');

    await user.type(screen.getByLabelText('Date of Birth'), '1992-05-14');
    await user.type(screen.getByLabelText('Home street address'), '4 Admiralty Way');
    await user.type(screen.getByLabelText('Residential City'), 'Lekki');
    await user.type(screen.getByLabelText('Occupation'), 'Merchant');
    await user.type(screen.getByLabelText('Last 4 digits of ID number'), '4819');

    await user.click(screen.getByTestId('cac-step1-next'));

    expect(await screen.findByTestId('cac-wizard-step-2')).toBeInTheDocument();

    const oversizedFile = new File([new Uint8Array(6 * 1024 * 1024)], 'big-id.jpg', {
      type: 'image/jpeg',
    });
    const fileInput = screen.getByTestId('cac-upload-idDocument') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    expect(await screen.findByText(/exceeds 5 MB/i)).toBeInTheDocument();
    expect(apiMock.post).not.toHaveBeenCalled();
  });

  it('handles Queried inline resubmission and Approved certificate display on CacTracking, plus live CacChat', async () => {
    const user = userEvent.setup();
    const queriedApp = makeApplication({
      id: 'cac-track-1',
      status: 'queried',
      paymentStatus: 'paid',
      queryReason: 'Clarify street plot number on business address.',
      businessInfo: {
        email: 'shop@zionharvest.ng',
        phone: '08031234567',
        address: '12 Marina',
        city: 'Lagos',
        state: 'Lagos',
        commencementDate: recentIsoDate(5),
      },
      proprietors: [
        {
          fullName: 'Adaeze Nwosu',
          nationality: 'Nigerian',
          dateOfBirth: '1992-05-14',
          sex: 'female',
          email: 'adaeze@zionharvest.ng',
          phone: '08031234567',
          address: '4 Admiralty Way',
          city: 'Lekki',
          state: 'Lagos',
          occupation: 'Merchant',
          idType: 'nin_slip',
          idNumberLast4: '4819',
        },
      ],
    });

    const approvedApp = makeApplication({
      ...queriedApp,
      status: 'approved',
      queryReason: null,
      bnNumber: 'BN-7842109',
      approvedAt: '2026-12-21T12:00:00.000Z',
    });

    let servedApp: typeof queriedApp = queriedApp;
    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-track-1') {
        return Promise.resolve({ data: { success: true, data: servedApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    apiMock.post.mockImplementation((url: string) => {
      if (url === '/cac/applications/cac-track-1/resubmit') {
        servedApp = approvedApp;
        return Promise.resolve({
          data: {
            success: true,
            data: approvedApp,
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    renderWithRoutes('/cac/track/cac-track-1');

    expect(await screen.findByTestId('cac-query-panel')).toHaveTextContent(
      'Clarify street plot number on business address.',
    );
    expect(screen.getByTestId('cac-decision-banner')).toHaveTextContent(
      'Our specialist responded — see Messages and your email',
    );
    expect(screen.getByRole('link', { name: /Open Messages/i })).toHaveAttribute(
      'href',
      '/messages',
    );

    await user.click(screen.getByTestId('cac-chat-trigger'));
    const chatDrawer = await screen.findByTestId('cac-chat-drawer');
    expect(chatDrawer).toHaveTextContent('Zion Harvest Enterprises');
    expect(chatDrawer).toHaveTextContent('1 thing to fix');

    await user.type(
      screen.getByLabelText(/Quick note for our specialist/i),
      'Updated address to Plot 12 Marina Street.',
    );
    await user.click(screen.getByTestId('cac-resubmit-btn'));

    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications/cac-track-1/resubmit',
        expect.objectContaining({
          resolutionNote: 'Updated address to Plot 12 Marina Street.',
        }),
      );
    });

    const certSheet = await screen.findByTestId('cac-certificate-sheet');
    expect(certSheet).toHaveTextContent('BN-7842109');
    expect(certSheet).toHaveTextContent('Zion Harvest Enterprises');
  });

  it('shows inline field validation errors, tab count badges, and Fix these N items panel in CacWizard', async () => {
    const user = userEvent.setup();
    const paidDraft = makeApplication({
      id: 'cac-val-1',
      status: 'awaiting_details',
      paymentStatus: 'paid',
      businessInfo: null,
      proprietors: null,
      documents: null,
    });

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-val-1') {
        return Promise.resolve({ data: { success: true, data: paidDraft } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderWithRoutes('/cac/apply/cac-val-1');
    expect(await screen.findByTestId('cac-wizard-step-1')).toBeInTheDocument();

    const phoneInput = screen.getByLabelText('Owner phone');
    await user.clear(phoneInput);
    await user.type(phoneInput, '12345');
    const addrInput = screen.getByLabelText('Home street address');
    await user.clear(addrInput);
    await user.type(addrInput, 'Allen Way Only');

    await user.click(screen.getByTestId('cac-step1-next'));

    const summaryPanel = await screen.findByTestId('cac-fix-summary-panel');
    expect(summaryPanel).toHaveTextContent(/Fix these \d+ items?/i);
    expect(screen.getByTestId('cac-tab-error-badge-1')).toBeInTheDocument();
    expect(
      screen.getAllByText(/Enter a valid Nigerian phone number, e\.g\. 08012345678/i).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/Include a plot, suite, or house number in the address/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('hides demo sample buttons and sandbox simulator controls when provider is manual', async () => {
    const manualConfig = { ...MOCK_CONFIG, provider: 'manual' as const };
    const submittedApp = makeApplication({
      id: 'cac-man-1',
      status: 'submitted',
      paymentStatus: 'paid',
    });

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: manualConfig } });
      }
      if (url === '/cac/applications/cac-man-1') {
        return Promise.resolve({ data: { success: true, data: submittedApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderWithRoutes('/cac/search');
    await waitFor(() => {
      expect(apiMock.get).toHaveBeenCalledWith('/cac/config');
    });
    expect(screen.queryByText(/Try sample checks/i)).not.toBeInTheDocument();

    cleanup();

    renderWithRoutes('/cac/track/cac-man-1');
    await waitFor(() => {
      expect(screen.getByText(/Application Status/i)).toBeInTheDocument();
    });
    expect(screen.getByTestId('cac-status-hero')).toHaveTextContent('With our specialist');
    expect(screen.getByTestId('cac-status-hero')).toHaveTextContent(
      'Nothing needed from you right now',
    );
    expect(screen.getByTestId('cac-specialist-stage-strip')).toHaveTextContent('Reviewing');
    expect(screen.getByTestId('cac-specialist-stage-strip')).toHaveTextContent('Processing');
    expect(screen.getByTestId('cac-specialist-stage-strip')).toHaveTextContent('Certificate');
    expect(screen.queryByTestId('cac-sim-approve-btn')).not.toBeInTheDocument();
  });

  it('unlocks CacWizard for queried filings so users can re-upload documents and resubmit cleanly', async () => {
    const user = userEvent.setup();
    const docStub = {
      key: 'cac/doc.png',
      filename: 'doc.png',
      mimeType: 'image/png',
      sizeBytes: 120,
      uploadedAt: '2026-12-21T10:00:00.000Z',
    };
    const queriedApp = makeApplication({
      id: 'cac-qry-wiz-1',
      status: 'queried',
      paymentStatus: 'paid',
      queryReason: 'Signature photo is blurry — please upload a clearer signature.',
      businessInfo: {
        email: 'shop@zionharvest.ng',
        phone: '08031234567',
        address: '12 Marina Street',
        city: 'Lagos',
        state: 'Lagos',
        commencementDate: recentIsoDate(5),
      },
      proprietors: [
        {
          fullName: 'Adaeze Nwosu',
          nationality: 'Nigerian',
          dateOfBirth: '1992-05-14',
          sex: 'female',
          email: 'adaeze@zionharvest.ng',
          phone: '08031234567',
          address: '4 Admiralty Way',
          city: 'Lekki',
          state: 'Lagos',
          occupation: 'Merchant',
          idType: 'nin_slip',
          idNumberLast4: '4819',
        },
      ],
      documents: {
        idDocument: docStub,
        passportPhoto: docStub,
        signature: docStub,
      },
    });

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-qry-wiz-1') {
        return Promise.resolve({ data: { success: true, data: queriedApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    apiMock.patch.mockResolvedValue({ data: { success: true, data: queriedApp } });
    apiMock.post.mockImplementation((url: string) => {
      if (url === '/cac/applications/cac-qry-wiz-1/resubmit') {
        return Promise.resolve({
          data: {
            success: true,
            data: { ...queriedApp, status: 'submitted', queryReason: null },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    renderWithRoutes('/cac/apply/cac-qry-wiz-1');

    expect(await screen.findByTestId('cac-wizard-query-banner')).toHaveTextContent(
      '1 thing to fix',
    );
    expect(await screen.findByTestId('cac-wizard-step-2')).toBeInTheDocument();

    await user.click(screen.getByTestId('cac-step2-next'));
    expect(await screen.findByTestId('cac-wizard-step-3')).toBeInTheDocument();
    const companyCard = screen.getByTestId('cac-review-company-card');
    expect(companyCard).toHaveTextContent('Zion Harvest Enterprises');
    expect(companyCard.querySelector('button')).toBeNull();
    await user.click(screen.getByTestId('cac-attest-checkbox'));
    await user.click(screen.getByTestId('cac-submit-button'));

    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications/cac-qry-wiz-1/resubmit',
        expect.objectContaining({
          proposedName: 'Zion Harvest Enterprises',
        }),
      );
    });
  });

  it('enforces 25-day commencement date bound in validator and CacCompanyInfo picker min/max', async () => {
    const refNow = new Date('2026-12-28T10:00:00.000Z');
    expect(MAX_COMMENCEMENT_AGE_DAYS).toBe(25);
    expect(validateCommencementDate('2026-12-02', refNow)?.code).toBe(
      CAC_VALIDATION_CODES.COMMENCEMENT_TOO_OLD,
    );
    expect(validateCommencementDate('2026-12-02', refNow)?.message).toContain(
      'cannot be older than 25 days',
    );
    expect(validateCommencementDate('2026-12-03', refNow)).toBeNull();
    expect(validateCommencementDate('2026-12-04', refNow)).toBeNull();
    expect(validateCommencementDate('2026-12-29', refNow)?.code).toBe(
      CAC_VALIDATION_CODES.COMMENCEMENT_FUTURE,
    );

    const stagedApp = makeApplication({
      id: 'cac-comm-1',
      status: 'pending_payment',
      paymentStatus: 'pending',
      natureOfBusiness: null,
      businessInfo: null,
      proprietors: null,
      documents: null,
    });
    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-comm-1') {
        return Promise.resolve({ data: { success: true, data: stagedApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderWithRoutes('/cac/info/cac-comm-1');
    const dateInput = (await screen.findByLabelText(/Business Commencement Date/i)) as HTMLInputElement;
    const todayIso = new Date().toISOString().slice(0, 10);
    const minDt = new Date();
    minDt.setUTCDate(minDt.getUTCDate() - 25);
    const minIso = minDt.toISOString().slice(0, 10);
    expect(dateInput.min).toBe(minIso);
    expect(dateInput.max).toBe(todayIso);
  });

  it('blocks submit when all entered names lack a trailing qualifier and allows when any option ends with one', async () => {
    const user = userEvent.setup();
    const stagedApp = makeApplication({
      id: 'cac-qual-1',
      proposedName: 'Alpha Foods',
      alternateName: 'Alpha Foods Enterprises',
    });

    apiMock.post.mockImplementation((url: string) => {
      if (url === '/cac/applications') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              application: stagedApp,
              payment: {
                reference: 'CACPAY-QUAL-1',
                amount: 35000,
                currency: 'NGN',
                mode: 'mock',
                authorizationUrl: '/cac/pay/cac-qual-1',
                accessCode: 'MOCK_ACCESS',
              },
            },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    renderWithRoutes('/cac/search');

    const input1 = screen.getByPlaceholderText(/Kolawole Fresh Foods Enterprises/i);
    const input2 = screen.getByPlaceholderText(/second idea/i);
    const input3 = screen.getByPlaceholderText(/third fallback/i);

    await user.type(input1, 'Alpha Foods');
    await user.type(input2, 'Ventures Foods Alpha');
    await user.type(input3, 'Alpha Crafts');

    expect(screen.getByTestId('cac-qualifier-hint')).toBeInTheDocument();

    await user.click(screen.getByTestId('cac-search-submit'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /must end with a business qualifier/i,
    );
    expect(apiMock.post).not.toHaveBeenCalled();

    await user.clear(input2);
    await user.type(input2, 'Alpha Foods Enterprises');
    expect(screen.queryByTestId('cac-qualifier-hint')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('cac-search-submit'));
    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications',
        expect.objectContaining({
          proposedName: 'Alpha Foods',
          alternateName: 'Alpha Foods Enterprises',
        }),
      );
    });
  });

  it('shows optional availability check results, applies suggestions, clears stale verdicts on edit, and never blocks on degraded check', async () => {
    const user = userEvent.setup();
    let searchMode: 'live_ok' | 'degraded' | 'network_fail' = 'live_ok';

    const stagedApp = makeApplication({
      id: 'cac-avail-1',
      proposedName: 'Derek Magnet Enterprises',
    });

    apiMock.post.mockImplementation((url: string) => {
      if (url === '/cac/search') {
        if (searchMode === 'network_fail') {
          return Promise.reject(new Error('Network down'));
        }
        if (searchMode === 'degraded') {
          return Promise.resolve({
            data: {
              success: true,
              data: {
                query: 'Derek Magnet Ventures',
                normalizedQuery: 'DEREK MAGNET VENTURES',
                available: true,
                verdict: 'available',
                matches: [],
                complianceIssues: [],
                suggestions: [],
                checkedAt: '2026-12-28T12:00:00.000Z',
                source: 'local_screen',
                degraded: true,
                degradedMessage:
                  "We couldn't reach the CAC registry right now. Don't worry — our specialist verifies your name manually before filing.",
              },
            },
          });
        }
        return Promise.resolve({
          data: {
            success: true,
            data: {
              query: 'Derek Magnet Ventures',
              normalizedQuery: 'DEREK MAGNET VENTURES',
              available: true,
              verdict: 'available',
              matches: [
                {
                  name: 'DETEK ENTERPRISE',
                  severity: 'close',
                  similarityScore: 96.1,
                  reason: 'Closest CAC match (96.1% similarity · 50% compliance)',
                },
                {
                  name: 'DREEK ENTERPRISE',
                  severity: 'close',
                  similarityScore: 0,
                  reason: 'Similar registered name on CAC',
                },
              ],
              complianceIssues: [],
              suggestions: ['DEREK MAGNET FOODS ENTERPRISES'],
              checkedAt: '2026-12-28T12:00:00.000Z',
              source: 'cac_api',
            },
          },
        });
      }
      if (url === '/cac/applications') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              application: stagedApp,
              payment: {
                reference: 'CACPAY-AVAIL-1',
                amount: 35000,
                currency: 'NGN',
                mode: 'mock',
                authorizationUrl: '/cac/pay/cac-avail-1',
                accessCode: 'MOCK_ACCESS',
              },
            },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    renderWithRoutes('/cac/search');

    const input1 = screen.getByPlaceholderText(/Kolawole Fresh Foods Enterprises/i) as HTMLInputElement;
    const checkBtn = screen.getByTestId('cac-check-availability-btn');
    expect(checkBtn).toBeDisabled();

    await user.type(input1, 'Derek Magnet Ventures');
    expect(checkBtn).toBeEnabled();

    // 1. Live CAC check renders matches without RC column + suggestion shortcut
    await user.click(checkBtn);
    const resultBox = await screen.findByTestId('cac-availability-result');
    expect(resultBox).toHaveTextContent('Live CAC check');
    expect(resultBox).toHaveTextContent('DETEK ENTERPRISE');
    expect(resultBox).toHaveTextContent('96.1% similar');
    expect(screen.getByTestId('cac-similar-names-chips')).toHaveTextContent('DREEK ENTERPRISE');
    expect(resultBox).not.toHaveTextContent(/RC-|BN-/);

    await user.click(screen.getByTestId('cac-use-suggestion-btn'));
    expect(input1.value).toBe('Derek Magnet Foods Enterprises');
    // Stale verdict clears when Choice 1 changes
    expect(screen.queryByTestId('cac-availability-result')).not.toBeInTheDocument();

    // 2. Degraded 200 fallback renders neutral gray card and leaves register button enabled
    searchMode = 'degraded';
    await user.click(screen.getByTestId('cac-check-availability-btn'));
    const degradedBox = await screen.findByTestId('cac-availability-degraded');
    expect(degradedBox).toHaveTextContent(/couldn't reach the CAC registry/i);
    expect(screen.getByTestId('cac-search-submit')).toBeEnabled();

    // 3. Hard network error also degrades gracefully and still lets user register
    searchMode = 'network_fail';
    await user.click(screen.getByTestId('cac-check-availability-btn'));
    expect(await screen.findByTestId('cac-availability-degraded')).toBeInTheDocument();
    expect(screen.getByTestId('cac-search-submit')).toBeEnabled();

    await user.click(screen.getByTestId('cac-search-submit'));
    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications',
        expect.objectContaining({
          proposedName: 'Derek Magnet Foods Enterprises',
        }),
      );
    });
  });

  it('renders 45 dependent categories from cac-natures.json, saves Company Info before Stage 3 Payment, supports retry & prefill, and redirects tab-1 wizard errors', async () => {
    const user = userEvent.setup();
    expect(DEFAULT_NATURE_OF_BUSINESS_CATALOG.length).toBe(631);

    const initialApp = makeApplication({
      id: 'cac-cat-1',
      proposedName: 'Kora Cloud Ventures',
      natureOfBusiness: null,
      businessInfo: null,
    });

    const catA = 'Digital Services - Computing & Infrastructure Services';
    const catB = 'Digital Services - Commerce & Retail Services';
    const specificB = PUBLIC_NATURES_PARSED[catB].specificNatureOfBusiness[0].name;

    const savedCompanyApp = makeApplication({
      id: 'cac-cat-1',
      proposedName: 'Kora Cloud Ventures',
      natureOfBusiness: specificB,
      businessInfo: {
        email: 'ops@koracloud.ng',
        phone: '08031234567',
        state: 'Lagos',
        city: 'Ikeja',
        streetNumber: '14',
        address: 'Allen Avenue, Ikeja',
        commencementDate: recentIsoDate(2),
        natureCategory: catB,
      },
    });

    let currentApp = initialApp;
    let failNaturesOnce = true;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/cac-natures.json')) {
          if (failNaturesOnce) {
            failNaturesOnce = false;
            return new Response('Upstream error', { status: 503 });
          }
          return new Response(PUBLIC_NATURES_BYTES, {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('{}', { status: 404 });
      }),
    );

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-cat-1') {
        return Promise.resolve({ data: { success: true, data: currentApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    apiMock.patch.mockImplementation((url: string) => {
      if (url === '/cac/applications/cac-cat-1/company-info') {
        currentApp = savedCompanyApp;
        return Promise.resolve({ data: { success: true, data: savedCompanyApp } });
      }
      return Promise.resolve({ data: { success: true, data: currentApp } });
    });

    renderWithRoutes('/cac/info/cac-cat-1');

    // Network boundary retry state works cleanly
    const retryBtn = await screen.findByTestId('cac-natures-retry');
    await user.click(retryBtn);

    const categorySelect = (await screen.findByTestId('cac-nature-category')) as HTMLSelectElement;
    const specificSelect = screen.getByTestId('cac-specific-nature') as HTMLSelectElement;

    expect(categorySelect.querySelectorAll('option').length).toBe(46); // 45 categories + placeholder
    expect(specificSelect).toBeDisabled();

    // Selecting category A populates only category A options
    await user.selectOptions(categorySelect, catA);
    expect(specificSelect).toBeEnabled();
    const specA = PUBLIC_NATURES_PARSED[catA].specificNatureOfBusiness[0].name;
    await user.selectOptions(specificSelect, specA);
    expect(specificSelect.value).toBe(specA);

    // Switching category resets specific nature cleanly
    await user.selectOptions(categorySelect, catB);
    expect(specificSelect.value).toBe('');
    await user.selectOptions(specificSelect, specificB);

    // Required phone validation blocks submit
    const phoneInput = screen.getByLabelText(/Company Phone/i);
    await user.clear(phoneInput);
    await user.type(screen.getByLabelText(/Company City/i), 'Ikeja');
    await user.type(screen.getByLabelText(/Company Street Number/i), '14');
    await user.type(screen.getByLabelText(/Company Street Address/i), 'Allen Avenue, Ikeja');
    await user.click(screen.getByTestId('cac-info-submit'));
    expect(await screen.findByTestId('cac-info-submit-error')).toHaveTextContent(/phone/i);
    expect(apiMock.patch).not.toHaveBeenCalled();

    // Valid phone submits to /company-info and proceeds to Stage 3 Payment
    await user.type(phoneInput, '08031234567');
    await user.clear(screen.getByLabelText(/Company Email/i));
    await user.type(screen.getByLabelText(/Company Email/i), 'ops@koracloud.ng');
    await user.click(screen.getByTestId('cac-info-submit'));

    await waitFor(() => {
      expect(apiMock.patch).toHaveBeenCalledWith(
        '/cac/applications/cac-cat-1/company-info',
        expect.objectContaining({
          natureCategory: catB,
          specificNature: specificB,
          businessInfo: expect.objectContaining({
            streetNumber: '14',
            address: 'Allen Avenue, Ikeja',
            phone: '08031234567',
          }),
        }),
      );
    });

    // Arrives at Stage 3 Payment with back link to /cac/info/:id
    expect(await screen.findByTestId('cac-checkout-amount')).toHaveTextContent('35,000');
    const backLink = screen.getByRole('link', { name: /Edit company information/i });
    expect(backLink).toHaveAttribute('href', '/cac/info/cac-cat-1');

    // Re-opening /cac/info/:id mid-form prefills saved category, specific nature, street number & address
    cleanup();
    renderWithRoutes('/cac/info/cac-cat-1');
    const reCategory = (await screen.findByTestId('cac-nature-category')) as HTMLSelectElement;
    const reSpecific = screen.getByTestId('cac-specific-nature') as HTMLSelectElement;
    expect(reCategory.value).toBe(catB);
    expect(reSpecific.value).toBe(specificB);
    expect((screen.getByLabelText(/Company Street Number/i) as HTMLInputElement).value).toBe('14');
    expect((screen.getByLabelText(/Company Street Address/i) as HTMLInputElement).value).toBe(
      'Allen Avenue, Ikeja',
    );
  });

  it('copies Stage 2 streetNumber + address on Same-as-business and redirects incomplete tab-1 submit to /cac/info/:id', async () => {
    const user = userEvent.setup();
    const docStub = {
      key: 'cac/doc.png',
      filename: 'doc.png',
      mimeType: 'image/png',
      sizeBytes: 120,
      uploadedAt: '2026-12-21T10:00:00.000Z',
    };
    const appIncompleteBiz = makeApplication({
      id: 'cac-tab1-redir',
      status: 'awaiting_details',
      paymentStatus: 'paid',
      natureOfBusiness: 'Parcel Delivery Services',
      businessInfo: {
        email: 'ops@zumalogistics.ng',
        phone: '', // Intentionally missing to verify Wizard -> Stage 2 redirect
        state: 'Lagos',
        city: 'Ikeja',
        streetNumber: '14',
        address: 'Allen Avenue, Ikeja',
        commencementDate: recentIsoDate(2),
        natureCategory: 'Digital Services - Transport & Logistics Services',
      },
      proprietors: [
        {
          fullName: 'Adaeze Nwosu',
          nationality: 'Nigerian',
          dateOfBirth: '1992-05-14',
          sex: 'female',
          email: 'adaeze@zumalogistics.ng',
          phone: '08031234567',
          address: '4 Admiralty Way',
          city: 'Lekki',
          state: 'Lagos',
          occupation: 'Founder',
          idType: 'nin_slip',
          idNumberLast4: '4819',
        },
      ],
      documents: {
        idDocument: docStub,
        passportPhoto: docStub,
        signature: docStub,
      },
    });

    let currentWizardApp = appIncompleteBiz;
    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-tab1-redir') {
        return Promise.resolve({ data: { success: true, data: currentWizardApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });
    apiMock.patch.mockImplementation((_url: string, body: { proprietors?: typeof appIncompleteBiz.proprietors }) => {
      if (body?.proprietors) {
        currentWizardApp = { ...currentWizardApp, proprietors: body.proprietors };
      }
      return Promise.resolve({ data: { success: true, data: currentWizardApp } });
    });

    renderWithRoutes('/cac/apply/cac-tab1-redir');

    // Switch to Owner Details step 1 and test Same details as my business checkbox combining streetNumber + address
    await user.click(await screen.findByRole('tab', { name: /Owner Details/i }));
    const sameCheckbox = await screen.findByLabelText(/Same details as my business/i);
    await user.click(sameCheckbox);
    expect((screen.getByLabelText('Home street address') as HTMLInputElement).value).toBe(
      '14 Allen Avenue, Ikeja',
    );

    // Move to Review & Send (step 3) and try submitting with broken Stage-2 phone -> redirects to /cac/info/:id
    await user.click(screen.getByRole('tab', { name: /Review & Send/i }));
    expect(await screen.findByTestId('cac-wizard-step-3')).toBeInTheDocument();
    await user.click(screen.getByTestId('cac-attest-checkbox'));
    await user.click(screen.getByTestId('cac-submit-button'));

    expect(
      await screen.findByTestId('cac-info-proposed-name', {}, { timeout: 5000 }),
    ).toHaveTextContent('Zion Harvest Enterprises');
  });
});
