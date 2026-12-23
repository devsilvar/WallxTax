import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { CacApplication, CacConfig, CacSearchResult } from '@/types/index.ts';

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
import CacShell from '@/components/cac/CacShell.tsx';
import CacLanding from '@/pages/cac/CacLanding.tsx';
import CacNameSearch from '@/pages/cac/CacNameSearch.tsx';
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
  beforeEach(() => {
    vi.clearAllMocks();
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
    expect(resolvePageTitle('/cac/search')).toBe('CAC Name Search');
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
    expect(screen.getByTestId('cac-start-cta')).toHaveTextContent('Search Business Name');

    const resumeList = await screen.findByTestId('cac-applications-list');
    expect(resumeList).toHaveTextContent('Zion Harvest Enterprises');
    expect(resumeList).toHaveTextContent('Almost done');
    expect(resumeList).toHaveTextContent('Continue form');
  });

  it('screens Business Names, displays CAMA compliance & conflict table, and proceeds to payment on clean match', async () => {
    const user = userEvent.setup();
    const conflictResult: CacSearchResult = {
      query: 'Zion Holdings Ltd',
      normalizedQuery: 'zion holdings ltd',
      available: false,
      verdict: 'unavailable',
      matches: [
        {
          name: 'ZION FOODS LOGISTICS',
          rcNumber: 'BN-310482',
          severity: 'close',
          similarityScore: 0.84,
          reason: 'Similar prefix registered under commerce.',
        },
      ],
      complianceIssues: [
        {
          code: 'ENTITY_SUFFIX_MISMATCH',
          severity: 'blocker',
          term: 'Limited / PLC / LLC Suffix',
          message: 'Business Names cannot include "Ltd".',
        },
      ],
      suggestions: ['Zion Harvest Ventures'],
      checkedAt: '2026-12-21T10:00:00.000Z',
    };

    const cleanResult: CacSearchResult = {
      query: 'Zion Harvest Ventures',
      normalizedQuery: 'zion harvest ventures',
      available: true,
      verdict: 'available',
      matches: [],
      complianceIssues: [],
      suggestions: [],
      checkedAt: '2026-12-21T10:01:00.000Z',
    };

    const stagedApp = makeApplication({ id: 'cac-new-9', proposedName: 'Zion Harvest Ventures' });

    apiMock.post.mockImplementation((url: string, body: { proposedName?: string }) => {
      if (url === '/cac/search') {
        if (body.proposedName === 'Zion Harvest Ventures') {
          return Promise.resolve({ data: { success: true, data: cleanResult } });
        }
        return Promise.resolve({ data: { success: true, data: conflictResult } });
      }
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

    const nameInput = screen.getByPlaceholderText(/Kolawole Fresh Foods Enterprises/i);
    await user.type(nameInput, 'Zion Holdings Ltd');

    expect(screen.getByRole('status')).toHaveTextContent('Limited / PLC / LLC Suffix');

    await user.click(screen.getByTestId('cac-search-submit'));

    const verdict = await screen.findByTestId('cac-search-verdict');
    expect(verdict).toHaveTextContent('BN-310482');
    expect(screen.getByTestId('cac-proceed-to-pay')).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Zion Harvest Ventures' }));

    await waitFor(() => {
      expect(screen.getByTestId('cac-proceed-to-pay')).not.toBeDisabled();
    });

    await user.click(screen.getByTestId('cac-proceed-to-pay'));

    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications',
        expect.any(Object),
      );
    });

    expect(
      await screen.findByTestId('cac-checkout-amount', {}, { timeout: 5000 }),
    ).toHaveTextContent('35,000');
  });

  it('auto-verifies Paystack callback reference on CacPay and navigates to wizard', async () => {
    let currentApp = makeApplication({ id: 'cac-pay-1', status: 'pending_payment' });
    const paidApp = makeApplication({
      id: 'cac-pay-1',
      status: 'awaiting_details',
      paymentStatus: 'paid',
    });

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

    renderWithRoutes('/cac/pay/cac-pay-1?reference=CACPAY-CB-1');

    expect(await screen.findByTestId('cac-wizard-progress-banner')).toHaveTextContent('35,000');
    expect(apiMock.post).toHaveBeenCalledWith(
      '/cac/applications/cac-pay-1/verify-payment',
      { reference: 'CACPAY-CB-1' },
    );
  });

  it('resumes CacWizard at Proprietor KYC when Business Info was previously saved and enforces upload limit', async () => {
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
        commencementDate: '2026-01-10',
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

    expect(await screen.findByTestId('cac-wizard-step-2')).toBeInTheDocument();
    expect(screen.getByTestId('cac-wizard-progress-banner')).toHaveTextContent('2 sections remaining');

    await user.type(screen.getByLabelText('Date of Birth'), '1992-05-14');
    await user.type(screen.getByLabelText('Home street address'), '4 Admiralty Way');
    await user.type(screen.getByLabelText('Residential City'), 'Lekki');
    await user.type(screen.getByLabelText('Occupation'), 'Merchant');
    await user.type(screen.getByLabelText('Last 4 digits of ID number'), '4819');

    await user.click(screen.getByTestId('cac-step2-next'));

    expect(await screen.findByTestId('cac-wizard-step-3')).toBeInTheDocument();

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
        commencementDate: '2026-01-10',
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

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-track-1') {
        return Promise.resolve({ data: { success: true, data: queriedApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    apiMock.post.mockImplementation((url: string) => {
      if (url === '/cac/applications/cac-track-1/resubmit') {
        return Promise.resolve({
          data: {
            success: true,
            data: { ...queriedApp, status: 'submitted', queryReason: null },
          },
        });
      }
      if (url === '/cac/applications/cac-track-1/mock-transition') {
        return Promise.resolve({ data: { success: true, data: approvedApp } });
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

    await user.click(await screen.findByTestId('cac-sim-approve-btn'));

    const certSheet = await screen.findByTestId('cac-certificate-sheet');
    expect(certSheet).toHaveTextContent('BN-7842109');
    expect(certSheet).toHaveTextContent('Zion Harvest Enterprises');
  });

  it('triggers one-click sample name screening and sample KYC upload in sandbox mode', async () => {
    const user = userEvent.setup();
    const cleanResult: CacSearchResult = {
      query: 'Amina Fresh Spices Enterprises',
      normalizedQuery: 'amina fresh spices enterprises',
      available: true,
      verdict: 'available',
      matches: [],
      complianceIssues: [],
      suggestions: [],
      checkedAt: '2026-12-21T10:01:00.000Z',
    };

    const draftApp = makeApplication({
      id: 'cac-sample-upload-1',
      status: 'awaiting_details',
      paymentStatus: 'paid',
      businessInfo: {
        email: 'shop@zionharvest.ng',
        phone: '08031234567',
        address: '12 Marina Street',
        city: 'Lagos Island',
        state: 'Lagos',
        commencementDate: '2026-01-10',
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
      documents: null,
    });

    apiMock.get.mockImplementation((url: string) => {
      if (url === '/cac/config') {
        return Promise.resolve({ data: { success: true, data: MOCK_CONFIG } });
      }
      if (url === '/cac/applications/cac-sample-upload-1') {
        return Promise.resolve({ data: { success: true, data: draftApp } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    apiMock.post.mockImplementation((url: string) => {
      if (url === '/cac/search') {
        return Promise.resolve({ data: { success: true, data: cleanResult } });
      }
      if (url === '/cac/applications/cac-sample-upload-1/documents') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              document: {
                key: 'mock/sample',
                filename: 'sample-nin-slip.png',
                mimeType: 'image/png',
                sizeBytes: 68,
                uploadedAt: '2026-12-21T10:02:00.000Z',
              },
              application: {
                ...draftApp,
                documents: {
                  idDocument: {
                    key: 'mock/sample',
                    filename: 'sample-nin-slip.png',
                    mimeType: 'image/png',
                    sizeBytes: 68,
                    uploadedAt: '2026-12-21T10:02:00.000Z',
                  },
                },
              },
            },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    const firstRender = renderWithRoutes('/cac/search');
    await user.click(screen.getByRole('button', { name: /Amina Fresh Spices Enterprises/i }));
    expect(await screen.findByTestId('cac-search-verdict')).toHaveTextContent(
      'Clear to Reserve',
    );
    firstRender.unmount();

    renderWithRoutes('/cac/apply/cac-sample-upload-1');
    expect(await screen.findByTestId('cac-wizard-step-3')).toBeInTheDocument();
    const useSampleButtons = screen.getAllByRole('button', { name: 'Use Sample Scan' });
    await user.click(useSampleButtons[0]);

    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications/cac-sample-upload-1/documents',
        expect.any(FormData),
      );
    });
  });

  it('engages full offline simulation transparently when backend returns 404 Cannot POST /api/v1/cac/search', async () => {
    const user = userEvent.setup();
    window.localStorage.removeItem('wallx_cac_simulation_v1');

    const unmounted404 = {
      response: {
        status: 404,
        data: '<!DOCTYPE html><html><body><pre>Cannot POST /api/v1/cac/search</pre></body></html>',
      },
    };
    apiMock.get.mockRejectedValue(unmounted404);
    apiMock.post.mockRejectedValue(unmounted404);
    apiMock.patch.mockRejectedValue(unmounted404);

    renderWithRoutes('/cac');

    // Landing renders seeded simulation filings without error banner
    const list = await screen.findByTestId('cac-applications-list');
    expect(list).toHaveTextContent('Adewale Solar & Technical Ventures');
    expect(list).toHaveTextContent('Oluwaseun Catering & Foods Services');
    expect(list).toHaveTextContent('Zuri Craft & Apparel Studios');

    // Click through to Search and run search without 404 error
    await user.click(screen.getByTestId('cac-start-cta'));
    await user.click(await screen.findByRole('button', { name: /Amina Fresh Spices Enterprises/i }));

    expect(await screen.findByTestId('cac-search-verdict')).toHaveTextContent('Clear to Reserve');

    // Reserve -> Pay -> Unlock Wizard -> Submit flow runs completely in simulation mode
    await user.click(screen.getByTestId('cac-proceed-to-pay'));
    await user.click(
      await screen.findByTestId('cac-pay-confirm-btn', {}, { timeout: 5000 }),
    );

    expect(
      await screen.findByTestId('cac-wizard-step-1', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Fill sample details' }));
    await user.click(screen.getByTestId('cac-step1-next'));

    expect(
      await screen.findByTestId('cac-wizard-step-2', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Fill sample proprietor' }));
    await user.click(screen.getByTestId('cac-step2-next'));

    expect(
      await screen.findByTestId('cac-wizard-step-3', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Attach all 3 sample scans' }));
    await waitFor(
      () => {
        expect(screen.getAllByText('Ready')).toHaveLength(3);
      },
      { timeout: 5000 },
    );
    await user.click(screen.getByTestId('cac-step3-next'));

    expect(
      await screen.findByTestId('cac-wizard-step-4', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('cac-attest-checkbox'));
    await user.click(screen.getByTestId('cac-submit-dossier-btn'));

    expect(
      await screen.findByTestId('cac-sim-approve-btn', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('cac-sim-approve-btn'));
    expect(
      await screen.findByTestId('cac-certificate-sheet', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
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

    const phoneInput = screen.getByLabelText('Official Business Phone');
    await user.clear(phoneInput);
    await user.type(phoneInput, '12345');
    const addrInput = screen.getByLabelText('Business street address');
    await user.clear(addrInput);
    await user.type(addrInput, 'Allen Way Only');

    await user.click(screen.getByRole('button', { name: /Save & Continue/i }));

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
    expect(screen.getByTestId('cac-specialist-stage-strip')).toHaveTextContent('Preparing');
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
        commencementDate: '2026-01-10',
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
    expect(await screen.findByTestId('cac-wizard-step-3')).toBeInTheDocument();

    await user.click(screen.getByTestId('cac-step3-next'));
    expect(await screen.findByTestId('cac-wizard-step-4')).toBeInTheDocument();
    await user.click(screen.getByTestId('cac-attest-checkbox'));
    await user.click(screen.getByTestId('cac-submit-dossier-btn'));

    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        '/cac/applications/cac-qry-wiz-1/resubmit',
        expect.objectContaining({
          proposedName: 'Zion Harvest Enterprises',
        }),
      );
    });
  });

  it('does not flip into offline simulation on transient 503 network errors', async () => {
    apiMock.get.mockResolvedValue({ data: { success: true, data: MOCK_CONFIG } });
    apiMock.post.mockRejectedValue({
      response: { status: 503, data: { error: { message: 'Service temporarily unavailable' } } },
    });

    await expect(useCacStore.getState().searchName('Zuri Studios')).rejects.toThrow();
    expect(useCacStore.getState().simulationActive).toBe(false);
  });
});
