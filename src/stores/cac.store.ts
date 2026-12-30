import { create } from 'zustand';
import api, { getErrorMessage } from '@/lib/axios.ts';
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
 SaveCompanyInfoPayload,
} from '@/types/index.ts';

const DEFAULT_FEE_NGN = Number(import.meta.env.VITE_CAC_FEE_NGN || 25000) || 25000;
let activeDetailSeq = 0;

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

interface CacState {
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
 searchName: (
  proposedName: string,
  lineOfBusiness?: string,
  natureOfBusiness?: string,
 ) => Promise<CacSearchResult>;
 clearSearch: () => void;

 fetchApplications: () => Promise<CacApplication[]>;
 fetchApplication: (id: string) => Promise<CacApplication | null>;
deleteApplication: (id: string) => Promise<void>;

 createApplication: (payload: {
 proposedName: string;
 alternateName?: string;
 alternateName2?: string;
 natureOfBusiness?: string;
 businessId?: string | null;
 }) => Promise<CacCheckoutInit>;

 verifyPayment: (id: string, reference?: string) => Promise<CacApplication>;

 saveCompanyInfo: (
 id: string,
 payload: SaveCompanyInfoPayload,
 ) => Promise<CacApplication>;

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

 set({ configLoading: true, configError: null });
 try {
 const { data } = await api.get<{ success: boolean; data: CacConfig }>('/cac/config');
 set({ config: data.data });
 return data.data;
 } catch (err: unknown) {
 set({ configError: getErrorMessage(err, 'Could not load CAC fee configuration') });
 return null;
 } finally {
 set({ configLoading: false });
 }
 },

 searchName: async (proposedName, lineOfBusiness, natureOfBusiness) => {
 set({ searchLoading: true, searchError: null });
 try {
 const trimmedLine = lineOfBusiness?.trim();
 const trimmedNature = natureOfBusiness?.trim();
 const { data } = await api.post<{ success: boolean; data: CacSearchResult }>('/cac/search', {
 proposedName,
 ...(trimmedLine ? { lineOfBusiness: trimmedLine } : {}),
 ...(trimmedNature ? { natureOfBusiness: trimmedNature } : {}),
 });
 set({ searchResult: data.data });
 return data.data;
 } catch (err: unknown) {
 const message = getErrorMessage(err, 'Name availability search failed');
 set({ searchError: message });
 throw new Error(message);
 } finally {
 set({ searchLoading: false });
 }
 },

 clearSearch: () => {
 if (get().searchResult === null && get().searchError === null) return;
 set({ searchResult: null, searchError: null });
 },

 fetchApplications: async () => {
 set({ listLoading: true, listError: null });
 try {
 const { data } = await api.get<{ success: boolean; data: CacApplication[] }>(
 '/cac/applications',
 );
 set({ applications: data.data });
 return data.data;
 } catch (err: unknown) {
 set({ listError: getErrorMessage(err, 'Failed to load your CAC applications') });
 return [];
 } finally {
 set({ listLoading: false });
 }
 },

 deleteApplication: async (id) => {
  await api.delete(`/cac/applications/${id}`);
  set((s) => ({
    applications: s.applications.filter((app) => app.id !== id),
    activeApplication: s.activeApplication?.id === id ? null : s.activeApplication,
  }));
},

fetchApplication: async (id) => {
 const seq = ++activeDetailSeq;
 const staleOther = get().activeApplication?.id !== id;
 set({
 ...(staleOther ? { activeApplication: null } : {}),
 detailLoading: true,
 detailError: null,
 });
 try {
 const { data } = await api.get<{ success: boolean; data: CacApplication }>(
 `/cac/applications/${id}`,
 );
 if (seq !== activeDetailSeq) return data.data;
 set((s) => ({
 activeApplication: data.data,
 applications: upsertInList(s.applications, data.data),
 }));
 return data.data;
 } catch (err: unknown) {
 if (seq !== activeDetailSeq) return null;
 set({
 activeApplication: null,
 detailError: getErrorMessage(err, 'CAC application not found'),
 });
 return null;
 } finally {
 if (seq === activeDetailSeq) {
 set({ detailLoading: false });
 }
 }
 },

 createApplication: async (payload) => {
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
 },

 verifyPayment: async (id, reference) => {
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
 },

 saveCompanyInfo: async (id, payload) => {
 set({ savingStep: true });
 try {
 const { data } = await api.patch<{ success: boolean; data: CacApplication }>(
 `/cac/applications/${id}/company-info`,
 payload,
 );
 const updated = data.data;
 set((s) => ({
 activeApplication: updated,
 applications: upsertInList(s.applications, updated),
 lastSavedAt: new Date().toISOString(),
 }));
 return updated;
 } finally {
 set({ savingStep: false });
 }
 },

 saveWizardStep: async (id, patch) => {
 set({ savingStep: true });
 try {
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
 } finally {
 set({ savingStep: false });
 }
 },

 uploadDocument: async (id, docKind, file) => {
 set({ savingStep: true });
 try {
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
 } finally {
 set({ savingStep: false });
 }
 },

 submitApplication: async (id) => {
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
 },

 resubmitApplication: async (id, payload) => {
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
 },

 mockTransition: async (id, status, queryReason) => {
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
 },

 downloadOfficialDocument: async (id, docKind, filename) => {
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
 },

 clearActive: () => {
 activeDetailSeq += 1;
 set({ activeApplication: null, detailError: null, detailLoading: false });
 },

 clear: () => {
 activeDetailSeq += 1;
 set({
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
 });
 },
}));