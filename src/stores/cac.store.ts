import { create } from 'zustand';
import api, { getErrorMessage } from '@/lib/axios.ts';
import {
  simBuildOfficialSvg,
  simCreateApplication,
  simGetApplication,
  simGetConfig,
  simListApplications,
  simMockTransition,
  simResubmitApplication,
  simSaveWizardStep,
  simSearchName,
  simSubmitApplication,
  simUploadDocument,
  simVerifyPayment,
} from '@/components/cac/cacSimulator.ts';
import type {
  CacApplication,
  CacBusinessInfo,
  CacCheckoutInit,
  CacConfig,
  CacDocumentKind,
  CacDocuments,
  CacProprietorInfo,
  CacSearchResult,
  CacStatus,
} from '@/types/index.ts';

const DEFAULT_FEE_NGN = Number(import.meta.env.VITE_CAC_FEE_NGN || 35000) || 35000;
const CAC_MODE = (import.meta.env.VITE_CAC_MODE as string | undefined) || 'auto';

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isUnmountedCacApiError(err: unknown): boolean {
  if (CAC_MODE === 'api') return false;
  if (!err || typeof err !== 'object') return false;

  const candidate = err as {
    response?: {
      status?: number;
      data?: { error?: { code?: string }; code?: string } | string;
    };
  };

  const status = candidate.response?.status;
  if (status === 404) {
    const data = candidate.response?.data;
    const domainCode =
      typeof data === 'object' && data !== null
        ? data.error?.code || data.code
        : undefined;
    if (domainCode && domainCode.startsWith('CAC_')) {
      return false;
    }
    return true;
  }

  return false;
}

interface CacState {
  simulationActive: boolean;
  config: CacConfig | null;
  configLoading: boolean;
  configError: string | null;

  applications: CacApplication[];
  listLoading: boolean;
  listError: string | null;

  activeApplication: CacApplication | null;
  detailLoading: boolean;
  detailError: string | null;

  searchResult: CacSearchResult | null;
  searchLoading: boolean;
  searchError: string | null;

  savingStep: boolean;
  lastSavedAt: string | null;

  fetchConfig: (force?: boolean) => Promise<CacConfig | null>;
  searchName: (proposedName: string, natureOfBusiness?: string) => Promise<CacSearchResult>;
  clearSearch: () => void;

  fetchApplications: () => Promise<CacApplication[]>;
  fetchApplication: (id: string) => Promise<CacApplication | null>;

  createApplication: (payload: {
    proposedName: string;
    alternateName?: string;
    natureOfBusiness: string;
    businessId?: string | null;
  }) => Promise<CacCheckoutInit>;

  verifyPayment: (id: string, reference?: string) => Promise<CacApplication>;

  saveWizardStep: (
    id: string,
    patch: {
      businessInfo?: Partial<CacBusinessInfo>;
      proprietors?: Array<Partial<CacProprietorInfo>>;
      documents?: Partial<CacDocuments>;
    },
  ) => Promise<CacApplication>;

  uploadDocument: (
    id: string,
    docKind: CacDocumentKind,
    file: File,
  ) => Promise<CacApplication>;

  submitApplication: (id: string) => Promise<CacApplication>;

  resubmitApplication: (
    id: string,
    payload: {
      resolutionNote?: string;
      proposedName?: string;
      businessInfo?: CacBusinessInfo;
      proprietors?: CacProprietorInfo[];
    },
  ) => Promise<CacApplication>;

  mockTransition: (
    id: string,
    status: Exclude<CacStatus, 'pending_payment' | 'awaiting_details'>,
    queryReason?: string,
  ) => Promise<CacApplication>;

  downloadOfficialDocument: (
    id: string,
    docKind: 'certificate' | 'status-report',
    filename?: string,
  ) => Promise<void>;

  clearActive: () => void;
  clear: () => void;
}

function upsertInList(list: CacApplication[], updated: CacApplication): CacApplication[] {
  const idx = list.findIndex((item) => item.id === updated.id);
  if (idx === -1) return [updated, ...list];
  const next = list.slice();
  next[idx] = updated;
  return next;
}

export function getDefaultCacFeeNgn(): number {
  return DEFAULT_FEE_NGN;
}

export const useCacStore = create<CacState>((set, get) => ({
  simulationActive: CAC_MODE === 'simulation',
  config: null,
  configLoading: false,
  configError: null,

  applications: [],
  listLoading: false,
  listError: null,

  activeApplication: null,
  detailLoading: false,
  detailError: null,

  searchResult: null,
  searchLoading: false,
  searchError: null,

  savingStep: false,
  lastSavedAt: null,

  fetchConfig: async (force = false) => {
    const existing = get().config;
    if (existing && !force) return existing;

    if (get().simulationActive) {
      const cfg = simGetConfig(DEFAULT_FEE_NGN);
      set({ config: cfg, configError: null });
      return cfg;
    }

    set({ configLoading: true, configError: null });
    try {
      const { data } = await api.get<{ success: boolean; data: CacConfig }>('/cac/config');
      set({ config: data.data });
      return data.data;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const cfg = simGetConfig(DEFAULT_FEE_NGN);
        set({ simulationActive: true, config: cfg, configError: null });
        return cfg;
      }
      set({ configError: getErrorMessage(err, 'Could not load CAC fee configuration') });
      return null;
    } finally {
      set({ configLoading: false });
    }
  },

  searchName: async (proposedName, natureOfBusiness) => {
    set({ searchLoading: true, searchError: null });
    try {
      if (get().simulationActive) {
        const simulated = simSearchName(proposedName, natureOfBusiness);
        set({ searchResult: simulated });
        return simulated;
      }
      const { data } = await api.post<{ success: boolean; data: CacSearchResult }>('/cac/search', {
        proposedName,
        ...(natureOfBusiness ? { natureOfBusiness } : {}),
      });
      set({ searchResult: data.data });
      return data.data;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const simulated = simSearchName(proposedName, natureOfBusiness);
        set({ simulationActive: true, searchResult: simulated, searchError: null });
        return simulated;
      }
      const message = getErrorMessage(err, 'Name availability search failed');
      set({ searchError: message });
      throw new Error(message);
    } finally {
      set({ searchLoading: false });
    }
  },

  clearSearch: () => set({ searchResult: null, searchError: null }),

  fetchApplications: async () => {
    set({ listLoading: true, listError: null });
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const simulated = simListApplications(fee);
        set({ applications: simulated });
        return simulated;
      }
      const { data } = await api.get<{ success: boolean; data: CacApplication[] }>(
        '/cac/applications',
      );
      set({ applications: data.data });
      return data.data;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const simulated = simListApplications(fee);
        set({ simulationActive: true, applications: simulated, listError: null });
        return simulated;
      }
      set({ listError: getErrorMessage(err, 'Failed to load your CAC applications') });
      return [];
    } finally {
      set({ listLoading: false });
    }
  },

  fetchApplication: async (id) => {
    set({ detailLoading: true, detailError: null });
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const found = simGetApplication(id, fee);
        if (!found) {
          set({ activeApplication: null, detailError: 'CAC application not found' });
          return null;
        }
        set((s) => ({
          activeApplication: found,
          applications: upsertInList(s.applications, found),
        }));
        return found;
      }
      const { data } = await api.get<{ success: boolean; data: CacApplication }>(
        `/cac/applications/${id}`,
      );
      set((s) => ({
        activeApplication: data.data,
        applications: upsertInList(s.applications, data.data),
      }));
      return data.data;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const found = simGetApplication(id, fee);
        set((s) => ({
          simulationActive: true,
          activeApplication: found,
          detailError: found ? null : 'CAC application not found',
          applications: found ? upsertInList(s.applications, found) : s.applications,
        }));
        return found;
      }
      set({
        activeApplication: null,
        detailError: getErrorMessage(err, 'CAC application not found'),
      });
      return null;
    } finally {
      set({ detailLoading: false });
    }
  },

  createApplication: async (payload) => {
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const created = simCreateApplication(fee, payload);
        set((s) => ({
          activeApplication: created.application,
          applications: upsertInList(s.applications, created.application),
        }));
        return created;
      }
      const { data } = await api.post<{ success: boolean; data: CacCheckoutInit }>(
        '/cac/applications',
        payload,
      );
      const created = data.data;
      set((s) => ({
        activeApplication: created.application,
        applications: upsertInList(s.applications, created.application),
      }));
      return created;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const created = simCreateApplication(fee, payload);
        set((s) => ({
          simulationActive: true,
          activeApplication: created.application,
          applications: upsertInList(s.applications, created.application),
        }));
        return created;
      }
      throw err;
    }
  },

  verifyPayment: async (id, reference) => {
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const updated = simVerifyPayment(id, fee).application;
        set((s) => ({
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
        }));
        return updated;
      }
      const { data } = await api.post<{
        success: boolean;
        data: { alreadyPaid: boolean; application: CacApplication };
      }>(`/cac/applications/${id}/verify-payment`, reference ? { reference } : {});
      const updated = data.data.application;
      set((s) => ({
        activeApplication: updated,
        applications: upsertInList(s.applications, updated),
      }));
      return updated;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const updated = simVerifyPayment(id, fee).application;
        set((s) => ({
          simulationActive: true,
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
        }));
        return updated;
      }
      throw err;
    }
  },

  saveWizardStep: async (id, patch) => {
    set({ savingStep: true });
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const updated = simSaveWizardStep(id, fee, patch);
        set((s) => ({
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
          lastSavedAt: new Date().toISOString(),
        }));
        return updated;
      }
      const { data } = await api.patch<{ success: boolean; data: CacApplication }>(
        `/cac/applications/${id}`,
        patch,
      );
      const updated = data.data;
      set((s) => ({
        activeApplication: updated,
        applications: upsertInList(s.applications, updated),
        lastSavedAt: new Date().toISOString(),
      }));
      return updated;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const updated = simSaveWizardStep(id, fee, patch);
        set((s) => ({
          simulationActive: true,
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
          lastSavedAt: new Date().toISOString(),
        }));
        return updated;
      }
      throw err;
    } finally {
      set({ savingStep: false });
    }
  },

  uploadDocument: async (id, docKind, file) => {
    set({ savingStep: true });
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const updated = await simUploadDocument(id, fee, docKind, file);
        set((s) => ({
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
          lastSavedAt: new Date().toISOString(),
        }));
        return updated;
      }
      const formData = new FormData();
      formData.append('docKind', docKind);
      formData.append('file', file);
      const { data } = await api.post<{
        success: boolean;
        data: { application: CacApplication };
      }>(`/cac/applications/${id}/documents`, formData);
      const updated = data.data.application;
      set((s) => ({
        activeApplication: updated,
        applications: upsertInList(s.applications, updated),
        lastSavedAt: new Date().toISOString(),
      }));
      return updated;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const updated = await simUploadDocument(id, fee, docKind, file);
        set((s) => ({
          simulationActive: true,
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
          lastSavedAt: new Date().toISOString(),
        }));
        return updated;
      }
      throw err;
    } finally {
      set({ savingStep: false });
    }
  },

  submitApplication: async (id) => {
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const updated = simSubmitApplication(id, fee);
        set((s) => ({
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
        }));
        return updated;
      }
      const { data } = await api.post<{ success: boolean; data: CacApplication }>(
        `/cac/applications/${id}/submit`,
        {},
      );
      const updated = data.data;
      set((s) => ({
        activeApplication: updated,
        applications: upsertInList(s.applications, updated),
      }));
      return updated;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const updated = simSubmitApplication(id, fee);
        set((s) => ({
          simulationActive: true,
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
        }));
        return updated;
      }
      throw err;
    }
  },

  resubmitApplication: async (id, payload) => {
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const updated = simResubmitApplication(id, fee, payload);
        set((s) => ({
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
        }));
        return updated;
      }
      const { data } = await api.post<{ success: boolean; data: CacApplication }>(
        `/cac/applications/${id}/resubmit`,
        payload,
      );
      const updated = data.data;
      set((s) => ({
        activeApplication: updated,
        applications: upsertInList(s.applications, updated),
      }));
      return updated;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const updated = simResubmitApplication(id, fee, payload);
        set((s) => ({
          simulationActive: true,
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
        }));
        return updated;
      }
      throw err;
    }
  },

  mockTransition: async (id, status, queryReason) => {
    const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
    try {
      if (get().simulationActive) {
        const updated = simMockTransition(id, fee, status, queryReason);
        set((s) => ({
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
        }));
        return updated;
      }
      const { data } = await api.post<{ success: boolean; data: CacApplication }>(
        `/cac/applications/${id}/mock-transition`,
        { status, ...(queryReason ? { queryReason } : {}) },
      );
      const updated = data.data;
      set((s) => ({
        activeApplication: updated,
        applications: upsertInList(s.applications, updated),
      }));
      return updated;
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const updated = simMockTransition(id, fee, status, queryReason);
        set((s) => ({
          simulationActive: true,
          activeApplication: updated,
          applications: upsertInList(s.applications, updated),
        }));
        return updated;
      }
      throw err;
    }
  },

  downloadOfficialDocument: async (id, docKind, filename) => {
    const targetName =
      filename ||
      (docKind === 'certificate' ? 'CAC_Certificate.svg' : 'CAC_Status_Report.svg');

    if (get().simulationActive) {
      const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
      const app = get().activeApplication ?? simGetApplication(id, fee);
      if (!app) throw new Error('Application not found for document download');
      triggerBlobDownload(simBuildOfficialSvg(app, docKind), targetName);
      return;
    }

    try {
      const response = await api.get(
        `/cac/applications/${id}/official-documents/${docKind}`,
        { responseType: 'blob' },
      );
      const headerContentType =
        typeof response.headers?.['content-type'] === 'string'
          ? response.headers['content-type']
          : '';
      const blobType = response.data instanceof Blob ? response.data.type : '';
      const resolvedMime = (headerContentType || blobType).toLowerCase().includes('pdf')
        ? 'application/pdf'
        : 'image/svg+xml';
      const isPdf = resolvedMime === 'application/pdf';
      const resolvedFilename = filename?.trim()
        ? isPdf
          ? filename.replace(/\.svg$/i, '.pdf')
          : filename
        : docKind === 'certificate'
          ? isPdf
            ? 'CAC_Certificate.pdf'
            : 'CAC_Certificate.svg'
          : isPdf
            ? 'CAC_Status_Report.pdf'
            : 'CAC_Status_Report.svg';
      const blob = new Blob([response.data], { type: resolvedMime });
      triggerBlobDownload(blob, resolvedFilename);
    } catch (err: unknown) {
      if (isUnmountedCacApiError(err)) {
        const fee = get().config?.feeAmount ?? DEFAULT_FEE_NGN;
        const app = get().activeApplication ?? simGetApplication(id, fee);
        if (!app) throw new Error('Application not found for document download');
        set({ simulationActive: true });
        triggerBlobDownload(simBuildOfficialSvg(app, docKind), targetName);
        return;
      }
      throw err;
    }
  },

  clearActive: () => set({ activeApplication: null, detailError: null }),

  clear: () =>
    set({
      simulationActive: CAC_MODE === 'simulation',
      config: null,
      configLoading: false,
      configError: null,
      applications: [],
      listLoading: false,
      listError: null,
      activeApplication: null,
      detailLoading: false,
      detailError: null,
      searchResult: null,
      searchLoading: false,
      searchError: null,
      savingStep: false,
      lastSavedAt: null,
    }),
}));
