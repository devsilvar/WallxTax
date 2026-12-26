import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Lock,
  Plus,
  Send,
  Upload,
  X,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Input from '@/components/ui/Input.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { formatNgn } from '@/lib/format.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import {
  NIGERIAN_STATES,
  areDocumentsComplete,
  countCompletedWizardSteps,
  countUploadedDocuments,
  formatTimeClock,
  getResumeWizardStep,
  isBusinessInfoComplete,
  isProprietorInfoComplete,
} from '@/components/cac/cacData.ts';
import {
  CAC_VALIDATION_CODES,
  collectWizardDossierIssues,
  extractServerValidationIssues,
  getFieldDomId,
  validateStep1Issues,
  validateStep2Issues,
  type CacValidationIssue,
} from '@/components/cac/cacValidation.ts';
import type {
  CacBusinessInfo,
  CacDocumentKind,
  CacDocuments,
  CacProprietorInfo,
  CacUploadedDocument,
} from '@/types/index.ts';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const COMPRESS_THRESHOLD_BYTES = 3.5 * 1024 * 1024;
const ALLOWED_MIME_SET = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const EMPTY_BUSINESS_INFO: CacBusinessInfo = {
  email: '',
  phone: '',
  address: '',
  city: '',
  state: 'Lagos',
  commencementDate: new Date().toISOString().slice(0, 10),
};

const EMPTY_PROPRIETOR: CacProprietorInfo = {
  fullName: '',
  formerNames: '',
  nationality: 'Nigerian',
  dateOfBirth: '',
  sex: 'male',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: 'Lagos',
  occupation: '',
  idType: 'nin_slip',
  idNumberLast4: '',
};

const DOCUMENT_SLOTS: ReadonlyArray<{
  kind: CacDocumentKind;
  title: string;
  hint: string;
  accept: string;
}> = [
  {
    kind: 'idDocument',
    title: 'Valid Government Photo ID',
    hint: 'NIN slip, Voter card, Driver’s licence, or Passport (JPG, PNG, WebP, or PDF).',
    accept: '.jpg,.jpeg,.png,.webp,.pdf',
  },
  {
    kind: 'passportPhoto',
    title: 'Recent Passport Photograph',
    hint: 'Clear photo on a plain background (JPG, PNG, or WebP).',
    accept: '.jpg,.jpeg,.png,.webp',
  },
  {
    kind: 'signature',
    title: 'Specimen Signature',
    hint: 'Dark-ink signature written on plain white paper (JPG, PNG, WebP, or PDF).',
    accept: '.jpg,.jpeg,.png,.webp,.pdf',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function compressImageIfLarge(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size <= COMPRESS_THRESHOLD_BYTES) {
    return file;
  }
  if (typeof URL.createObjectURL !== 'function' || typeof Image === 'undefined') {
    return file;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const testCtx = testCanvas.getContext?.('2d');
    if (!testCtx) return file;

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        const timeout = window.setTimeout(() => reject(new Error('Image decode timeout')), 1500);
        el.onload = () => {
          window.clearTimeout(timeout);
          resolve(el);
        };
        el.onerror = (err) => {
          window.clearTimeout(timeout);
          reject(err);
        };
        el.src = objectUrl;
      });
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.84),
      );
      if (!blob || blob.size >= file.size) return file;
      const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
      return new File([blob], cleanName, { type: 'image/jpeg' });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

function collectMissingDocIssues(
  documents: CacDocuments | null | undefined,
): CacValidationIssue[] {
  const missing: CacValidationIssue[] = [];
  if (!documents?.idDocument) {
    missing.push({
      code: CAC_VALIDATION_CODES.DOC_ID_MISSING,
      field: 'documents.idDocument',
      message: 'Upload your valid government photo ID before continuing.',
      tab: 3,
    });
  }
  if (!documents?.passportPhoto) {
    missing.push({
      code: CAC_VALIDATION_CODES.DOC_PASSPORT_MISSING,
      field: 'documents.passportPhoto',
      message: 'Upload your passport photograph before continuing.',
      tab: 3,
    });
  }
  if (!documents?.signature) {
    missing.push({
      code: CAC_VALIDATION_CODES.DOC_SIGNATURE_MISSING,
      field: 'documents.signature',
      message: 'Upload your signature on plain white paper before continuing.',
      tab: 3,
    });
  }
  return missing;
}

const STEP_HELP: Record<1 | 2 | 3 | 4, string> = {
  1: 'Where CAC will reach you and where your business operates.',
  2: 'Enter the business owner’s details as printed on the government ID.',
  3: 'Upload 3 quick photos — oversized phone pictures shrink automatically.',
  4: 'Check everything below, confirm, and send your filing to our CAC specialist.',
};

export default function CacWizard() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const activeApplication = useCacStore((s) => s.activeApplication);
  const detailLoading = useCacStore((s) => s.detailLoading);
  const detailError = useCacStore((s) => s.detailError);
  const savingStep = useCacStore((s) => s.savingStep);
  const lastSavedAt = useCacStore((s) => s.lastSavedAt);
  const fetchApplication = useCacStore((s) => s.fetchApplication);
  const saveWizardStep = useCacStore((s) => s.saveWizardStep);
  const uploadDocument = useCacStore((s) => s.uploadDocument);
  const submitApplication = useCacStore((s) => s.submitApplication);
  const resubmitApplication = useCacStore((s) => s.resubmitApplication);

  const hydratedAppKeyRef = useRef<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [businessInfo, setBusinessInfo] =
    useState<CacBusinessInfo>(EMPTY_BUSINESS_INFO);
  const [proprietor, setProprietor] =
    useState<CacProprietorInfo>(EMPTY_PROPRIETOR);
  const [dirtyStep, setDirtyStep] = useState<1 | 2 | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [attestError, setAttestError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [validationIssues, setValidationIssues] = useState<
    CacValidationIssue[]
  >([]);
  const [pendingFocusDomId, setPendingFocusDomId] = useState<string | null>(null);
  const [uploadingKind, setUploadingKind] = useState<CacDocumentKind | null>(
    null,
  );
  const [uploadErrors, setUploadErrors] = useState<
    Partial<Record<CacDocumentKind, string>>
  >({});
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    url: string;
    filename: string;
  } | null>(null);
  const [attested, setAttested] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showFormerNames, setShowFormerNames] = useState(false);
  const [sameAsBusiness, setSameAsBusiness] = useState(false);

  const todayYmd = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const twoYearsAgoYmd = useMemo(() => {
    const dt = new Date();
    dt.setUTCFullYear(dt.getUTCFullYear() - 2);
    return dt.toISOString().slice(0, 10);
  }, []);

  useEffect(() => {
    if (!id) return;
    void fetchApplication(id);
  }, [id, fetchApplication]);

  useEffect(() => {
    if (!activeApplication || activeApplication.id !== id) return;
    const hydrateKey = `${activeApplication.id}:${activeApplication.status}`;
    if (hydratedAppKeyRef.current === hydrateKey) return;

    hydratedAppKeyRef.current = hydrateKey;

    setBusinessInfo({
      ...EMPTY_BUSINESS_INFO,
      email: activeApplication.businessInfo?.email ?? user?.email ?? '',
      phone: activeApplication.businessInfo?.phone ?? user?.phone ?? '',
      address: activeApplication.businessInfo?.address ?? '',
      city: activeApplication.businessInfo?.city ?? '',
      state: activeApplication.businessInfo?.state ?? 'Lagos',
      commencementDate:
        activeApplication.businessInfo?.commencementDate ??
        EMPTY_BUSINESS_INFO.commencementDate,
      natureOfBusinessCode:
        activeApplication.businessInfo?.natureOfBusinessCode,
    });

    const savedProp = activeApplication.proprietors?.[0];
    setProprietor({
      ...EMPTY_PROPRIETOR,
      fullName: savedProp?.fullName ?? user?.fullName ?? '',
      formerNames: savedProp?.formerNames ?? '',
      nationality: savedProp?.nationality ?? 'Nigerian',
      dateOfBirth: savedProp?.dateOfBirth ?? '',
      sex: savedProp?.sex ?? 'male',
      email: savedProp?.email ?? user?.email ?? '',
      phone: savedProp?.phone ?? user?.phone ?? '',
      address: savedProp?.address ?? '',
      city: savedProp?.city ?? '',
      state: savedProp?.state ?? 'Lagos',
      occupation: savedProp?.occupation ?? '',
      idType: savedProp?.idType ?? 'nin_slip',
      idNumberLast4: savedProp?.idNumberLast4 ?? '',
    });

    setShowFormerNames(Boolean(savedProp?.formerNames));
    setDirtyStep(null);

    if (activeApplication.status === 'queried') {
      const q = (activeApplication.queryReason ?? '').toLowerCase();
      if (
        q.includes('signature') ||
        q.includes('passport') ||
        q.includes('photo') ||
        q.includes('upload') ||
        q.includes('document') ||
        q.includes('nin') ||
        q.includes('id card')
      ) {
        setStep(3);
      } else if (
        q.includes('owner') ||
        q.includes('proprietor') ||
        q.includes('birth')
      ) {
        setStep(2);
      } else {
        setStep(1);
      }
    } else {
      setStep(getResumeWizardStep(activeApplication));
    }
  }, [activeApplication, id, user]);

  // Debounced quiet autosave whenever Steps 1 or 2 have unsaved keystrokes
  useEffect(() => {
    if (!dirtyStep || !activeApplication || activeApplication.id !== id) return;
    if (
      activeApplication.status !== 'awaiting_details' &&
      activeApplication.status !== 'queried'
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      const patch =
        dirtyStep === 1
          ? { businessInfo }
          : {
              proprietors: [
                {
                  ...proprietor,
                  formerNames: proprietor.formerNames?.trim() || undefined,
                  idNumberLast4: proprietor.idNumberLast4
                    .replace(/\D/g, '')
                    .slice(0, 4),
                },
              ],
            };
      void saveWizardStep(activeApplication.id, patch)
        .then(() => {
          setDirtyStep((current) => (current === dirtyStep ? null : current));
        })
        .catch(() => {
          // Non-blocking background sync — explicit save surfaces validation messages
        });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [dirtyStep, businessInfo, proprietor, activeApplication, id, saveWizardStep]);

  // Guard closing the browser tab while edits haven't synced
  useEffect(() => {
    if (!dirtyStep) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirtyStep]);

  // Reliable focus jump after step transitions
  useEffect(() => {
    if (!pendingFocusDomId) return;
    const el = document.getElementById(pendingFocusDomId);
    if (el) {
      el.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      if ('focus' in el && typeof el.focus === 'function') {
        el.focus();
      }
      setPendingFocusDomId(null);
    }
  }, [step, pendingFocusDomId]);

  // Escape closes document zoom preview
  useEffect(() => {
    if (!previewDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewDoc]);

  const flushDirtySilently = useCallback(async () => {
    if (!dirtyStep || !activeApplication) return;
    try {
      const patch =
        dirtyStep === 1
          ? { businessInfo }
          : {
              proprietors: [
                {
                  ...proprietor,
                  formerNames: proprietor.formerNames?.trim() || undefined,
                  idNumberLast4: proprietor.idNumberLast4
                    .replace(/\D/g, '')
                    .slice(0, 4),
                },
              ],
            };
      await saveWizardStep(activeApplication.id, patch);
      setDirtyStep(null);
    } catch {
      // Keep user unobstructed when navigating cleanly between tabs
    }
  }, [dirtyStep, activeApplication, businessInfo, proprietor, saveWizardStep]);

  if (activeApplication && activeApplication.id === id) {
    if (activeApplication.status === 'pending_payment') {
      return <Navigate to={`/cac/pay/${activeApplication.id}`} replace />;
    }
    if (
      activeApplication.status === 'submitted' ||
      activeApplication.status === 'approved' ||
      activeApplication.status === 'rejected'
    ) {
      return <Navigate to={`/cac/track/${activeApplication.id}`} replace />;
    }
  }

  if (detailLoading && !activeApplication) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailError && !activeApplication) {
    return (
      <ErrorState
        message={detailError}
        onRetry={() => {
          if (id) void fetchApplication(id);
        }}
      />
    );
  }

  if (!activeApplication) {
    return (
      <ErrorState
        message="This Business Name filing could not be loaded."
        onRetry={() => navigate('/cac')}
      />
    );
  }

  const completedSections = countCompletedWizardSteps(activeApplication);
  const stepsRemaining = Math.max(0, 3 - completedSections);
  const uploadedCount = countUploadedDocuments(activeApplication);
  const isQueried = activeApplication.status === 'queried';

  const step1ValidDone =
    isBusinessInfoComplete(activeApplication) &&
    validateStep1Issues(businessInfo).length === 0;
  const step2ValidDone =
    isProprietorInfoComplete(activeApplication) &&
    validateStep2Issues(proprietor).length === 0;

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setValidationIssues((prev) => prev.filter((item) => item.field !== field));
  }

  function applyValidationIssues(
    issues: CacValidationIssue[],
    scopeTab?: 1 | 2 | 3,
  ) {
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (scopeTab) {
        const prefix =
          scopeTab === 1
            ? 'businessInfo.'
            : scopeTab === 2
              ? 'proprietors.'
              : 'documents.';
        for (const k of Object.keys(next)) {
          if (k.startsWith(prefix)) delete next[k];
        }
      }
      for (const issue of issues) {
        next[issue.field] = issue.message;
      }
      return next;
    });

    setValidationIssues((prev) => {
      const kept = scopeTab
        ? prev.filter((item) => item.tab !== scopeTab)
        : [];
      const merged = [...kept];
      for (const issue of issues) {
        if (!merged.some((m) => m.field === issue.field)) {
          merged.push(issue);
        }
      }
      return merged;
    });
  }

  function scrollToIssue(issue: CacValidationIssue) {
    const domId = getFieldDomId(issue.field);
    setStep(issue.tab);
    setPendingFocusDomId(domId);
  }

  function switchToStep(nextStep: 1 | 2 | 3 | 4) {
    setStepError(null);
    void flushDirtySilently();
    setStep(nextStep);
  }

  function handleCopyBusinessContact(checked: boolean) {
    setSameAsBusiness(checked);
    if (!checked) return;
    setDirtyStep(2);
    setProprietor((prev) => ({
      ...prev,
      email: businessInfo.email.trim() || prev.email,
      phone: businessInfo.phone.trim() || prev.phone,
      address: businessInfo.address.trim() || prev.address,
      city: businessInfo.city.trim() || prev.city,
      state: businessInfo.state || prev.state,
    }));
    clearFieldError('proprietors.0.email');
    clearFieldError('proprietors.0.phone');
    clearFieldError('proprietors.0.address');
    clearFieldError('proprietors.0.city');
    clearFieldError('proprietors.0.state');
  }

  async function handleSaveStep1(advance: boolean) {
    if (!activeApplication) return;
    setStepError(null);
    if (advance) {
      const issues = validateStep1Issues(businessInfo);
      if (issues.length > 0) {
        applyValidationIssues(issues, 1);
        setStepError(issues[0].message);
        scrollToIssue(issues[0]);
        return;
      }
      applyValidationIssues([], 1);
    }
    try {
      await saveWizardStep(activeApplication.id, { businessInfo });
      setDirtyStep(null);
      if (advance) setStep(2);
    } catch (err: unknown) {
      const serverIssues = extractServerValidationIssues(err);
      if (serverIssues.length > 0) {
        applyValidationIssues(serverIssues, 1);
        setStepError(serverIssues[0].message);
        scrollToIssue(serverIssues[0]);
        return;
      }
      setStepError(
        getErrorMessage(err, 'Could not save Business Info right now.'),
      );
    }
  }

  async function handleSaveStep2(advance: boolean) {
    if (!activeApplication) return;
    setStepError(null);
    if (advance) {
      const issues = validateStep2Issues(proprietor);
      if (issues.length > 0) {
        applyValidationIssues(issues, 2);
        setStepError(issues[0].message);
        scrollToIssue(issues[0]);
        return;
      }
      applyValidationIssues([], 2);
    }
    try {
      await saveWizardStep(activeApplication.id, {
        proprietors: [
          {
            ...proprietor,
            formerNames: proprietor.formerNames?.trim() || undefined,
            idNumberLast4: proprietor.idNumberLast4.replace(/\D/g, '').slice(0, 4),
          },
        ],
      });
      setDirtyStep(null);
      if (advance) setStep(3);
    } catch (err: unknown) {
      const serverIssues = extractServerValidationIssues(err);
      if (serverIssues.length > 0) {
        applyValidationIssues(serverIssues, 2);
        setStepError(serverIssues[0].message);
        scrollToIssue(serverIssues[0]);
        return;
      }
      setStepError(
        getErrorMessage(err, 'Could not save Owner Details right now.'),
      );
    }
  }

  async function handleFileSelect(kind: CacDocumentKind, file: File | null) {
    if (!file || !activeApplication) return;
    // The sr-only file input gets disabled mid-upload and focus bounces, which
    // makes the browser's scroll anchoring yank the view. Pin the scroll
    // position across the whole upload cycle.
    const scroller = document.querySelector('main');
    const prevScrollTop = scroller ? scroller.scrollTop : window.scrollY;
    const restoreScroll = () => {
      if (scroller) scroller.scrollTop = prevScrollTop;
      window.scrollTo({ top: prevScrollTop, left: 0, behavior: 'instant' });
    };
    setUploadErrors((prev) => ({ ...prev, [kind]: undefined }));
    setStepError(null);

    if (file.type && !ALLOWED_MIME_SET.has(file.type.toLowerCase())) {
      setUploadErrors((prev) => ({
        ...prev,
        [kind]: 'Unsupported file format. Upload JPG, PNG, WebP, or PDF.',
      }));
      return;
    }

    const preparedFile = await compressImageIfLarge(file);
    if (preparedFile.size > MAX_UPLOAD_BYTES) {
      setUploadErrors((prev) => ({
        ...prev,
        [kind]: `File exceeds 5 MB (${formatBytes(preparedFile.size)}). Please upload a smaller scan.`,
      }));
      return;
    }

    setUploadingKind(kind);
    try {
      await uploadDocument(activeApplication.id, kind, preparedFile);
      clearFieldError(`documents.${kind}`);
    } catch (err: unknown) {
      setUploadErrors((prev) => ({
        ...prev,
        [kind]: getErrorMessage(
          err,
          'Upload failed. Please check the file and try again.',
        ),
      }));
    } finally {
      setUploadingKind(null);
      requestAnimationFrame(restoreScroll);
    }
  }

  function handleStep3Next() {
    setStepError(null);
    const missing = collectMissingDocIssues(activeApplication?.documents);
    if (missing.length > 0) {
      applyValidationIssues(missing, 3);
      setStepError('Please upload all 3 required photos before continuing to review.');
      scrollToIssue(missing[0]);
      return;
    }
    applyValidationIssues([], 3);
    setStep(4);
  }

  async function handleSubmitDossier() {
    if (!activeApplication) return;
    setStepError(null);
    setAttestError(null);

    const allIssues = collectWizardDossierIssues(
      businessInfo,
      proprietor,
      activeApplication,
    );
    if (allIssues.length > 0) {
      applyValidationIssues(allIssues);
      setStepError(
        `Please fix ${allIssues.length} required ${allIssues.length === 1 ? 'item' : 'items'} before sending.`,
      );
      scrollToIssue(allIssues[0]);
      return;
    }
    if (!attested) {
      const msg = 'Tick the confirmation box below before sending your application.';
      setAttestError(msg);
      setStepError(msg);
      return;
    }

    setSubmitting(true);
    try {
      const cleanProp = {
        ...proprietor,
        formerNames: proprietor.formerNames?.trim() || undefined,
        idNumberLast4: proprietor.idNumberLast4.replace(/\D/g, '').slice(0, 4),
      };
      await saveWizardStep(activeApplication.id, {
        businessInfo,
        proprietors: [cleanProp],
      });
      setDirtyStep(null);

      if (activeApplication.status === 'queried') {
        await resubmitApplication(activeApplication.id, {
          proposedName: activeApplication.proposedName,
          resolutionNote: 'Updated details and documents in the form per specialist note.',
          businessInfo,
          proprietors: [cleanProp],
        });
      } else {
        await submitApplication(activeApplication.id);
      }

      navigate(`/cac/track/${activeApplication.id}`);
    } catch (err: unknown) {
      const serverIssues = extractServerValidationIssues(err);
      if (serverIssues.length > 0) {
        applyValidationIssues(serverIssues);
        setStepError(
          `Please fix ${serverIssues.length} required ${serverIssues.length === 1 ? 'item' : 'items'} before sending.`,
        );
        scrollToIssue(serverIssues[0]);
        return;
      }
      setStepError(
        getErrorMessage(
          err,
          'Could not submit right now. Please check all fields and try again.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  const savedTimeText = formatTimeClock(
    lastSavedAt ?? activeApplication.updatedAt,
  );

  return (
    <div className="type-brand mx-auto max-w-3xl">
      <CacDossierHeader
        currentStage={3}
        title={isQueried ? 'Fix Your Registration Form' : 'Complete Your Registration Form'}
        subtitle="Four short parts — fill at your pace and come back anytime."
        application={activeApplication}
      />

      {isQueried && (
        <div
          role="status"
          data-testid="cac-wizard-query-banner"
          className="mb-5 flex items-start gap-3 rounded-2xl border-2 border-danger-400 bg-danger-50/70 p-4 text-xs text-danger-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold">1 thing to fix before we send this to CAC</p>
            <p className="mt-0.5 leading-relaxed text-danger-900">
              {activeApplication.queryReason ??
                'Update the flagged detail or document photo, then confirm and resend on Step 4.'}
            </p>
          </div>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-white px-4 py-3 text-xs sm:px-5">
        <div className="flex items-center gap-2 text-ink-muted">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span data-testid="cac-wizard-progress-banner">
            <span className="font-medium tabular-nums text-ink">
              {formatNgn(activeApplication.feeAmount)}
            </span>{' '}
            paid —{' '}
            {stepsRemaining === 0
              ? 'all sections ready for final review'
              : `${stepsRemaining} ${stepsRemaining === 1 ? 'section' : 'sections'} remaining`}
          </span>
        </div>

        <span
          aria-live="polite"
          className="font-mono text-[11px] tabular-nums text-ink-subtle"
        >
          {savingStep
            ? 'Saving changes...'
            : dirtyStep
              ? 'Unsaved edits'
              : savedTimeText
                ? `Saved · ${savedTimeText}`
                : 'Draft synced'}
        </span>
      </div>

      <nav
        aria-label="Registration form steps"
        role="tablist"
        className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {[
          {
            num: 1 as const,
            label: 'Business Info',
            done: step1ValidDone,
          },
          {
            num: 2 as const,
            label: 'Owner Details',
            done: step2ValidDone,
          },
          {
            num: 3 as const,
            label: `Documents (${uploadedCount}/3)`,
            done: areDocumentsComplete(activeApplication),
          },
          { num: 4 as const, label: 'Review & Send', done: false },
        ].map((tab) => {
          const isCurrent = step === tab.num;
          const tabIssueCount = validationIssues.filter(
            (issue) => issue.tab === tab.num,
          ).length;
          return (
            <button
              key={tab.num}
              id={`cac-wizard-tab-${tab.num}`}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-controls="cac-wizard-panel"
              onClick={() => switchToStep(tab.num)}
              className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                isCurrent
                  ? 'border-transparent bg-ink text-white shadow-[0_1px_3px_rgba(15,17,21,0.18)]'
                  : tab.done
                    ? 'border-emerald-200 bg-emerald-50/70 text-ink hover:bg-emerald-50'
                    : 'border-hairline bg-white text-ink-muted hover:border-hairline-strong hover:text-ink'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold tabular-nums ${
                  isCurrent
                    ? 'bg-white/15 text-white'
                    : tab.done
                      ? 'bg-emerald-600 text-white'
                      : 'border border-hairline-strong text-ink-subtle'
                }`}
              >
                {tab.done && !isCurrent ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  tab.num
                )}
              </span>
              <span className="min-w-0 flex-1 truncate">{tab.label}</span>
              {tabIssueCount > 0 && (
                <span
                  data-testid={`cac-tab-error-badge-${tab.num}`}
                  className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-danger-600 px-1.5 text-[10px] font-semibold tabular-nums text-white"
                  aria-label={`${tabIssueCount} validation issues`}
                >
                  {tabIssueCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <p className="mb-5 text-xs leading-relaxed text-ink-muted">
        {STEP_HELP[step]}
      </p>

      <section
        id="cac-wizard-panel"
        role="tabpanel"
        aria-labelledby={`cac-wizard-tab-${step}`}
        aria-label="Active Form Section"
        className="rounded-2xl border border-hairline bg-white p-5 sm:p-7"
      >
        {validationIssues.length > 0 && (
          <div
            role="alert"
            data-testid="cac-fix-summary-panel"
            className="mb-5 rounded-xl border border-danger-200 bg-danger-50/90 p-4 text-xs text-danger-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                Fix these {validationIssues.length}{' '}
                {validationIssues.length === 1 ? 'item' : 'items'}
              </span>
              <button
                type="button"
                onClick={() => scrollToIssue(validationIssues[0])}
                className="min-h-[44px] px-2 font-medium text-danger-800 underline hover:text-danger-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500 rounded"
              >
                Go to first issue
              </button>
            </div>
            <ul className="mt-2 space-y-1">
              {validationIssues.map((issue) => (
                <li key={`${issue.field}-${issue.code}`}>
                  <button
                    type="button"
                    onClick={() => scrollToIssue(issue)}
                    className="inline-flex min-h-[44px] items-center text-left text-danger-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500 rounded px-1"
                  >
                    • Step {issue.tab}: {issue.message}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {stepError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-xs font-medium text-danger-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{stepError}</span>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6" data-testid="cac-wizard-step-1">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
              <div>
                <h2 className="font-heading text-base font-semibold text-ink">
                  Business details
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Where CAC will send official updates and certificates.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-ink">
                How CAC can reach you
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  id={getFieldDomId('businessInfo.email')}
                  label="Business email"
                  type="email"
                  autoComplete="email"
                  value={businessInfo.email}
                  onChange={(e) => {
                    clearFieldError('businessInfo.email');
                    setDirtyStep(1);
                    setBusinessInfo((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }));
                  }}
                  error={fieldErrors['businessInfo.email']}
                  placeholder="hello@yourbusiness.ng"
                  required
                />
                <Input
                  id={getFieldDomId('businessInfo.phone')}
                  label="Official Business Phone"
                  type="tel"
                  autoComplete="tel"
                  value={businessInfo.phone}
                  onChange={(e) => {
                    clearFieldError('businessInfo.phone');
                    setDirtyStep(1);
                    setBusinessInfo((prev) => ({
                      ...prev,
                      phone: e.target.value,
                    }));
                  }}
                  error={fieldErrors['businessInfo.phone']}
                  placeholder="08031234567"
                  required
                />
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-ink">
                Where your business operates
              </p>
              <Input
                id={getFieldDomId('businessInfo.address')}
                label="Business street address"
                autoComplete="street-address"
                value={businessInfo.address}
                onChange={(e) => {
                  clearFieldError('businessInfo.address');
                  setDirtyStep(1);
                  setBusinessInfo((prev) => ({
                    ...prev,
                    address: e.target.value,
                  }));
                }}
                error={fieldErrors['businessInfo.address']}
                placeholder="14 Allen Avenue, Ikeja"
                required
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  id={getFieldDomId('businessInfo.city')}
                  label="City / LGA"
                  autoComplete="address-level2"
                  value={businessInfo.city}
                  onChange={(e) => {
                    clearFieldError('businessInfo.city');
                    setDirtyStep(1);
                    setBusinessInfo((prev) => ({
                      ...prev,
                      city: e.target.value,
                    }));
                  }}
                  error={fieldErrors['businessInfo.city']}
                  placeholder="Ikeja"
                  required
                />
                <div className="space-y-1">
                  <label
                    htmlFor={getFieldDomId('businessInfo.state')}
                    className="block text-sm font-medium text-gray-700"
                  >
                    State
                  </label>
                  <select
                    id={getFieldDomId('businessInfo.state')}
                    value={businessInfo.state}
                    aria-invalid={fieldErrors['businessInfo.state'] ? true : undefined}
                    aria-describedby={
                      fieldErrors['businessInfo.state'] ? 'business-state-error' : undefined
                    }
                    onChange={(e) => {
                      clearFieldError('businessInfo.state');
                      setDirtyStep(1);
                      setBusinessInfo((prev) => ({
                        ...prev,
                        state: e.target.value,
                      }));
                    }}
                    className={`min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
                      fieldErrors['businessInfo.state']
                        ? 'border-danger-500'
                        : 'border-gray-300'
                    }`}
                  >
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {fieldErrors['businessInfo.state'] && (
                    <p id="business-state-error" role="alert" className="text-sm text-danger-600">
                      {fieldErrors['businessInfo.state']}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Input
                    id={getFieldDomId('businessInfo.commencementDate')}
                    label="Commencement Date"
                    type="date"
                    min={twoYearsAgoYmd}
                    max={todayYmd}
                    value={businessInfo.commencementDate}
                    onChange={(e) => {
                      clearFieldError('businessInfo.commencementDate');
                      setDirtyStep(1);
                      setBusinessInfo((prev) => ({
                        ...prev,
                        commencementDate: e.target.value,
                      }));
                    }}
                    error={fieldErrors['businessInfo.commencementDate']}
                    required
                  />
                  <p className="text-[11px] text-ink-subtle">
                    Today or up to 2 years ago
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                subscriptionExempt
                isLoading={savingStep}
                onClick={() => void handleSaveStep1(false)}
                className="min-h-[44px]"
              >
                Save Draft
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                subscriptionExempt
                isLoading={savingStep}
                data-testid="cac-step1-next"
                onClick={() => void handleSaveStep1(true)}
                className="min-h-[44px] rounded-full px-6 text-sm font-medium"
              >
                <span>Save &amp; Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6" data-testid="cac-wizard-step-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
              <div>
                <h2 className="font-heading text-base font-semibold text-ink">
                  Business owner details
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Must match the government ID you upload next.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-ink">Legal identity</p>
              <Input
                id={getFieldDomId('proprietors.0.fullName')}
                label="Full Legal Name"
                autoComplete="name"
                value={proprietor.fullName}
                onChange={(e) => {
                  clearFieldError('proprietors.0.fullName');
                  setDirtyStep(2);
                  setProprietor((prev) => ({
                    ...prev,
                    fullName: e.target.value,
                  }));
                }}
                error={fieldErrors['proprietors.0.fullName']}
                placeholder="Adekunle Babatunde Okafor"
                required
              />
              {showFormerNames ? (
                <div className="space-y-1.5">
                  <Input
                    label="Former Names"
                    value={proprietor.formerNames ?? ''}
                    onChange={(e) => {
                      setDirtyStep(2);
                      setProprietor((prev) => ({
                        ...prev,
                        formerNames: e.target.value,
                      }));
                    }}
                    placeholder="Any names you have used before"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowFormerNames(false);
                      setDirtyStep(2);
                      setProprietor((prev) => ({ ...prev, formerNames: '' }));
                    }}
                    className="min-h-[44px] px-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
                  >
                    Remove former names
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowFormerNames(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-full border border-dashed border-gray-300 px-4 text-xs font-medium text-ink-muted transition-colors hover:border-primary-300 hover:bg-primary-50/60 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>I have former names to declare (optional)</span>
                </button>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  id={getFieldDomId('proprietors.0.dateOfBirth')}
                  label="Date of Birth"
                  type="date"
                  autoComplete="bday"
                  max={todayYmd}
                  value={proprietor.dateOfBirth}
                  onChange={(e) => {
                    clearFieldError('proprietors.0.dateOfBirth');
                    setDirtyStep(2);
                    setProprietor((prev) => ({
                      ...prev,
                      dateOfBirth: e.target.value,
                    }));
                  }}
                  error={fieldErrors['proprietors.0.dateOfBirth']}
                  required
                />
                <div className="space-y-1">
                  <label
                    htmlFor="prop-sex"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Sex
                  </label>
                  <select
                    id="prop-sex"
                    value={proprietor.sex}
                    onChange={(e) => {
                      setDirtyStep(2);
                      setProprietor((prev) => ({
                        ...prev,
                        sex: e.target.value === 'female' ? 'female' : 'male',
                      }));
                    }}
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
                <Input
                  id={getFieldDomId('proprietors.0.nationality')}
                  label="Nationality"
                  value={proprietor.nationality}
                  onChange={(e) => {
                    clearFieldError('proprietors.0.nationality');
                    setDirtyStep(2);
                    setProprietor((prev) => ({
                      ...prev,
                      nationality: e.target.value,
                    }));
                  }}
                  error={fieldErrors['proprietors.0.nationality']}
                  required
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-ink">
                  Contact &amp; home address
                </p>
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-2 text-xs font-medium text-primary-700 hover:bg-primary-50">
                  <input
                    type="checkbox"
                    checked={sameAsBusiness}
                    onChange={(e) => handleCopyBusinessContact(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span>Same details as my business</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  id={getFieldDomId('proprietors.0.email')}
                  label="Owner email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={proprietor.email}
                  onChange={(e) => {
                    clearFieldError('proprietors.0.email');
                    setSameAsBusiness(false);
                    setDirtyStep(2);
                    setProprietor((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }));
                  }}
                  error={fieldErrors['proprietors.0.email']}
                  required
                />
                <Input
                  id={getFieldDomId('proprietors.0.phone')}
                  label="Owner phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="08031234567"
                  value={proprietor.phone}
                  onChange={(e) => {
                    clearFieldError('proprietors.0.phone');
                    setSameAsBusiness(false);
                    setDirtyStep(2);
                    setProprietor((prev) => ({
                      ...prev,
                      phone: e.target.value,
                    }));
                  }}
                  error={fieldErrors['proprietors.0.phone']}
                  required
                />
              </div>

              <Input
                id={getFieldDomId('proprietors.0.address')}
                label="Home street address"
                autoComplete="street-address"
                value={proprietor.address}
                onChange={(e) => {
                  clearFieldError('proprietors.0.address');
                  setSameAsBusiness(false);
                  setDirtyStep(2);
                  setProprietor((prev) => ({
                    ...prev,
                    address: e.target.value,
                  }));
                }}
                error={fieldErrors['proprietors.0.address']}
                placeholder="22 Bode Thomas Street, Surulere"
                required
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  id={getFieldDomId('proprietors.0.city')}
                  label="Residential City"
                  autoComplete="address-level2"
                  placeholder="Surulere"
                  value={proprietor.city}
                  onChange={(e) => {
                    clearFieldError('proprietors.0.city');
                    setSameAsBusiness(false);
                    setDirtyStep(2);
                    setProprietor((prev) => ({
                      ...prev,
                      city: e.target.value,
                    }));
                  }}
                  error={fieldErrors['proprietors.0.city']}
                  required
                />
                <div className="space-y-1">
                  <label
                    htmlFor={getFieldDomId('proprietors.0.state')}
                    className="block text-sm font-medium text-gray-700"
                  >
                    Residential State
                  </label>
                  <select
                    id={getFieldDomId('proprietors.0.state')}
                    value={proprietor.state}
                    aria-invalid={fieldErrors['proprietors.0.state'] ? true : undefined}
                    aria-describedby={
                      fieldErrors['proprietors.0.state'] ? 'prop-state-error' : undefined
                    }
                    onChange={(e) => {
                      clearFieldError('proprietors.0.state');
                      setSameAsBusiness(false);
                      setDirtyStep(2);
                      setProprietor((prev) => ({
                        ...prev,
                        state: e.target.value,
                      }));
                    }}
                    className={`min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
                      fieldErrors['proprietors.0.state']
                        ? 'border-danger-500'
                        : 'border-gray-300'
                    }`}
                  >
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {fieldErrors['proprietors.0.state'] && (
                    <p id="prop-state-error" role="alert" className="text-sm text-danger-600">
                      {fieldErrors['proprietors.0.state']}
                    </p>
                  )}
                </div>
                <Input
                  id={getFieldDomId('proprietors.0.occupation')}
                  label="Occupation"
                  value={proprietor.occupation}
                  onChange={(e) => {
                    clearFieldError('proprietors.0.occupation');
                    setDirtyStep(2);
                    setProprietor((prev) => ({
                      ...prev,
                      occupation: e.target.value,
                    }));
                  }}
                  error={fieldErrors['proprietors.0.occupation']}
                  placeholder="Entrepreneur"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-hairline bg-canvas p-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-xs font-semibold text-ink">
                Government ID
              </p>
              <div className="space-y-1">
                <label
                  htmlFor="prop-id-type"
                  className="block text-sm font-medium text-gray-700"
                >
                  Government ID Type
                </label>
                <select
                  id="prop-id-type"
                  value={proprietor.idType}
                  onChange={(e) => {
                    setDirtyStep(2);
                    setProprietor((prev) => ({
                      ...prev,
                      idType: e.target.value as CacProprietorInfo['idType'],
                    }));
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                >
                  <option value="nin_slip">
                    National Identity Number (NIN)
                  </option>
                  <option value="international_passport">
                    International Passport
                  </option>
                  <option value="drivers_license">
                    Driver&apos;s Licence
                  </option>
                  <option value="voters_card">
                    Permanent Voter&apos;s Card
                  </option>
                </select>
              </div>

              <Input
                id={getFieldDomId('proprietors.0.idNumberLast4')}
                label="Last 4 digits of ID number"
                inputMode="numeric"
                value={proprietor.idNumberLast4}
                maxLength={4}
                onChange={(e) => {
                  clearFieldError('proprietors.0.idNumberLast4');
                  setDirtyStep(2);
                  setProprietor((prev) => ({
                    ...prev,
                    idNumberLast4: e.target.value
                      .replace(/\D/g, '')
                      .slice(0, 4),
                  }));
                }}
                error={fieldErrors['proprietors.0.idNumberLast4']}
                placeholder="4 digits e.g. 4819"
                required
              />
              <p className="sm:col-span-2 flex items-center gap-1.5 text-[11.5px] text-ink-subtle">
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Only the last 4 digits are saved alongside your encrypted ID upload.
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                subscriptionExempt
                onClick={() => switchToStep(1)}
                className="min-h-[44px]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  subscriptionExempt
                  isLoading={savingStep}
                  onClick={() => void handleSaveStep2(false)}
                  className="min-h-[44px]"
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  subscriptionExempt
                  isLoading={savingStep}
                  data-testid="cac-step2-next"
                  onClick={() => void handleSaveStep2(true)}
                  className="min-h-[44px] rounded-full px-6 text-sm font-medium"
                >
                  <span>Save &amp; Continue</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5" data-testid="cac-wizard-step-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
              <div>
                <h2 className="font-heading text-base font-semibold text-ink">
                  Your documents ({uploadedCount}/3)
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Each photo saves as soon as you attach it (up to 5 MB).
                </p>
              </div>
            </div>

            <div className="divide-y divide-hairline rounded-xl border border-hairline">
              {DOCUMENT_SLOTS.map((slot) => {
                const uploaded: CacUploadedDocument | null | undefined =
                  activeApplication.documents?.[slot.kind];
                const slotError =
                  uploadErrors[slot.kind] ??
                  fieldErrors[`documents.${slot.kind}`];
                const slotErrorId = `doc-err-${slot.kind}`;
                const isUploading = uploadingKind === slot.kind;

                return (
                  <div
                    key={slot.kind}
                    id={getFieldDomId(`documents.${slot.kind}`)}
                    tabIndex={-1}
                    className={`p-4 outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                      slotError ? 'bg-danger-50/40' : ''
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-ink">
                            {slot.title}
                          </p>
                          {uploaded && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              <Check className="h-3 w-3" aria-hidden="true" />
                              Ready
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-muted">{slot.hint}</p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        <label className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-gray-300 bg-white px-5 py-2 text-xs font-medium text-ink transition-colors hover:bg-gray-50 focus-within:ring-2 focus-within:ring-primary-500">
                          <Upload
                            className="h-3.5 w-3.5 text-primary-600"
                            aria-hidden="true"
                          />
                          <span>
                            {isUploading
                              ? 'Uploading...'
                              : uploaded
                                ? 'Replace'
                                : 'Upload'}
                          </span>
                          <input
                            type="file"
                            accept={slot.accept}
                            disabled={isUploading}
                            aria-invalid={slotError ? true : undefined}
                            aria-describedby={slotError ? slotErrorId : undefined}
                            data-testid={`cac-upload-${slot.kind}`}
                            onChange={(e) => {
                              const picked = e.target.files?.[0] ?? null;
                              void handleFileSelect(slot.kind, picked);
                              e.target.value = '';
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>

                    {uploaded && (
                      <div className="mt-3 flex items-center gap-3 rounded-xl border border-hairline bg-canvas p-3">
                        {uploaded.previewDataUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewDoc({
                                title: slot.title,
                                url: uploaded.previewDataUrl!,
                                filename: uploaded.filename,
                              })
                            }
                            aria-label={`Zoom ${slot.title} preview`}
                            className="group relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-hairline bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                          >
                            <img
                              src={uploaded.previewDataUrl}
                              alt={`${slot.title} preview`}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
                              <Eye className="h-4 w-4 text-white" aria-hidden="true" />
                            </span>
                          </button>
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-hairline bg-white text-primary-700">
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 text-xs">
                          <p className="truncate font-medium text-ink">
                            {uploaded.filename}
                          </p>
                          <p className="font-mono text-[11px] tabular-nums text-ink-subtle">
                            {uploaded.mimeType} · {formatBytes(uploaded.sizeBytes)}
                          </p>
                        </div>
                      </div>
                    )}

                    {slotError && (
                      <p
                        id={slotErrorId}
                        className="mt-2 text-xs font-medium text-danger-700"
                        role="alert"
                      >
                        {slotError}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                subscriptionExempt
                onClick={() => switchToStep(2)}
                className="min-h-[44px]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                subscriptionExempt
                data-testid="cac-step3-next"
                onClick={handleStep3Next}
                className="min-h-[44px] rounded-full px-6 text-sm font-medium"
              >
                <span>Review &amp; Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6" data-testid="cac-wizard-step-4">
            <div className="border-b border-gray-200 pb-4">
              <h2 className="text-[22px] font-bold tracking-tight text-gray-900" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                Review & send
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-gray-600">
                Check your details below before sending them to our specialist.
              </p>
            </div>

            <div className="space-y-3">
              {/* Business Information Card */}
              <div className="group rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-gray-300 hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-[11px] font-bold text-white" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        1
                      </span>
                      <h3 className="text-[15px] font-bold text-gray-900" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        Business Information
                      </h3>
                    </div>
                    <div className="space-y-2 text-[13px] leading-relaxed text-gray-700">
                      <p className="flex items-start gap-2">
                        <span className="font-semibold text-gray-500 min-w-[70px]">Address:</span>
                        <span className="flex-1">{businessInfo.address}, {businessInfo.city}, {businessInfo.state}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="font-semibold text-gray-500 min-w-[70px]">Email:</span>
                        <span className="flex-1">{businessInfo.email}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="font-semibold text-gray-500 min-w-[70px]">Phone:</span>
                        <span className="flex-1">{businessInfo.phone}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchToStep(1)}
                    className="inline-flex min-h-[40px] shrink-0 items-center px-3.5 text-[13px] font-semibold text-primary-700 hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg transition-colors"
                  >
                    Edit
                  </button>
                </div>
              </div>

              {/* Owner Details Card */}
              <div className="group rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-gray-300 hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-[11px] font-bold text-white" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        2
                      </span>
                      <h3 className="text-[15px] font-bold text-gray-900" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        Owner Details
                      </h3>
                    </div>
                    <div className="space-y-2 text-[13px] leading-relaxed text-gray-700">
                      <p className="flex items-start gap-2">
                        <span className="font-semibold text-gray-500 min-w-[90px]">Full Name:</span>
                        <span className="flex-1">{proprietor.fullName}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="font-semibold text-gray-500 min-w-[90px]">Nationality:</span>
                        <span className="flex-1">{proprietor.nationality}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="font-semibold text-gray-500 min-w-[90px]">Occupation:</span>
                        <span className="flex-1">{proprietor.occupation}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="font-semibold text-gray-500 min-w-[90px]">ID Number:</span>
                        <span className="flex-1 font-mono text-[12px] tabular-nums tracking-wider">****{proprietor.idNumberLast4}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchToStep(2)}
                    className="inline-flex min-h-[40px] shrink-0 items-center px-3.5 text-[13px] font-semibold text-primary-700 hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg transition-colors"
                  >
                    Edit
                  </button>
                </div>
              </div>

              {/* Uploaded Documents Card */}
              <div className="group rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-gray-300 hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-[11px] font-bold text-white" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        3
                      </span>
                      <h3 className="text-[15px] font-bold text-gray-900" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        Uploaded Documents
                      </h3>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 border border-emerald-200">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <span className="text-[13px] font-semibold text-emerald-800" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        {uploadedCount} of 3 files verified and attached
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchToStep(3)}
                    className="inline-flex min-h-[40px] shrink-0 items-center px-3.5 text-[13px] font-semibold text-primary-700 hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg transition-colors"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </div>

            <div
              className={`rounded-xl border-2 p-5 transition-all ${
                attestError
                  ? 'border-red-400 bg-red-50/60'
                  : 'border-gray-200 bg-gray-50'
              }`}
            >
              <label className="flex cursor-pointer items-start gap-3.5">
                <input
                  type="checkbox"
                  checked={attested}
                  aria-invalid={attestError ? true : undefined}
                  aria-describedby={attestError ? 'cac-attest-error' : undefined}
                  onChange={(e) => {
                    setAttested(e.target.checked);
                    if (e.target.checked) setAttestError(null);
                  }}
                  data-testid="cac-attest-checkbox"
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-gray-300 text-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 cursor-pointer"
                />
                <span className="text-[13.5px] leading-relaxed text-gray-700 select-none">
                  I confirm that the business details and uploaded documents belong truthfully to the owner named above.
                </span>
              </label>
              {attestError && (
                <p
                  id="cac-attest-error"
                  role="alert"
                  className="mt-3 pl-8 text-[13px] font-semibold text-red-700"
                >
                  {attestError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-5">
              <button
                type="button"
                onClick={() => switchToStep(3)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-gray-300 bg-white px-6 text-[14px] font-semibold text-gray-700 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 transition-all active:scale-[0.98]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Documents</span>
              </button>
              <Button
                type="button"
                variant="primary"
                size="lg"
                subscriptionExempt
                isLoading={submitting}
                disabled={!attested}
                data-testid="cac-submit-button"
                onClick={() => void handleSubmitDossier()}
                className="min-h-[48px] rounded-full px-8 text-[15px] font-bold shadow-lg shadow-primary-600/25 hover:shadow-xl hover:shadow-primary-600/30 transition-all active:scale-[0.98]"
                style={{ fontFamily: "'Montserrat', sans-serif" }}
              >
                <Send className="h-4.5 w-4.5" aria-hidden="true" />
                <span>{isQueried ? 'Resend to Specialist' : 'Send to Specialist'}</span>
              </Button>
            </div>
          </div>
        )}
      </section>

      {previewDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewDoc.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{previewDoc.title}</p>
                <p className="truncate text-xs text-ink-subtle">{previewDoc.filename}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close document preview"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ink-muted hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex max-h-[75dvh] items-center justify-center overflow-auto bg-canvas p-4">
              <img
                src={previewDoc.url}
                alt={previewDoc.filename}
                className="max-h-[68dvh] w-auto rounded-lg border border-hairline object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
