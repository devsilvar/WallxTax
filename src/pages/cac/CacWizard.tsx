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
  Send,
  Upload,
  X,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { formatNgn } from '@/lib/format.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import { CacProprietorCardList } from '@/components/cac/CacProprietorCardList.tsx';
import {
  areDocumentsComplete,
  countCompletedWizardSteps,
  countUploadedDocuments,
  formatTimeClock,
  getResumeWizardStep,
  isProprietorInfoComplete,
} from '@/components/cac/cacData.ts';
import {
  CAC_VALIDATION_CODES,
  collectWizardDossierIssues,
  extractServerValidationIssues,
  getFieldDomId,
  validateStep2Issues,
  type CacValidationIssue,
} from '@/components/cac/cacValidation.ts';
import {
  MAX_UPLOAD_BYTES,
  compressImageIfLarge,
  formatUploadBytes,
  validateCacUploadCandidate,
} from '@/components/cac/cacUploadHelpers.ts';
import { formatBusinessStreetAddress } from '@/components/cac/companyInfoHelpers.ts';
import {
  EMPTY_PROPRIETOR,
  MAX_PROPRIETORS,
  MIN_PARTNERSHIP_PROPRIETORS,
  composeProprietorFullName,
  copyBusinessContactToProprietor,
  formatProprietorStreetAddress,
  hydrateProprietorsFromApplication,
  normalizeProprietorForSave,
} from '@/components/cac/proprietorHelpers.ts';
import type {
  CacDocumentKind,
  CacDocuments,
  CacProprietorInfo,
  CacUploadedDocument,
} from '@/types/index.ts';

const DOCUMENT_SLOTS: ReadonlyArray<{
  kind: CacDocumentKind;
  title: string;
  hint: string;
  accept: string;
}> = [
  {
    kind: 'idDocument',
    title: 'NIN Slip',
    hint: 'Clear scan or photo of your NIN slip (JPG, PNG, WebP, or PDF).',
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

function collectMissingDocIssues(
  documents: CacDocuments | null | undefined,
): CacValidationIssue[] {
  const missing: CacValidationIssue[] = [];
  if (!documents?.idDocument) {
    missing.push({
      code: CAC_VALIDATION_CODES.DOC_ID_MISSING,
      field: 'documents.idDocument',
      message: 'Upload your NIN slip before continuing.',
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

const STEP_HELP: Record<1 | 2 | 3, string> = {
  1: 'Enter owner details exactly as printed on the NIN slip.',
  2: 'Upload all 3 documents — each saves independently. Oversized images shrink automatically.',
  3: 'Review everything below before submitting. Nothing is reserved or approved yet — our specialist handles review and CAC filing.',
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
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [proprietors, setProprietors] = useState<CacProprietorInfo[]>([EMPTY_PROPRIETOR]);
  const [dirtyStep, setDirtyStep] = useState<1 | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [attestError, setAttestError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [validationIssues, setValidationIssues] = useState<
    CacValidationIssue[]
  >([]);
  const [pendingFocusDomId, setPendingFocusDomId] = useState<string | null>(null);
  const [uploadingKinds, setUploadingKinds] = useState<Set<CacDocumentKind>>(
    new Set(),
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
  const [showFormerNamesByIndex, setShowFormerNamesByIndex] = useState<
    Record<number, boolean>
  >({});
  const [sameAsBusiness, setSameAsBusiness] = useState(false);

  const todayYmd = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    if (!id) return;
    void fetchApplication(id);
  }, [id, fetchApplication]);

  useEffect(() => {
    if (!activeApplication || activeApplication.id !== id) return;
    const hydrateKey = `${activeApplication.id}:${activeApplication.status}:${activeApplication.entityType}`;
    if (hydratedAppKeyRef.current === hydrateKey) return;

    hydratedAppKeyRef.current = hydrateKey;

    const initialProps = hydrateProprietorsFromApplication(activeApplication, user);
    setProprietors(initialProps);

    const formerMap: Record<number, boolean> = {};
    initialProps.forEach((p, idx) => {
      if (p.formerNames) formerMap[idx] = true;
    });
    setShowFormerNamesByIndex(formerMap);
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
        setStep(2);
      } else {
        setStep(1);
      }
    } else {
      setStep(getResumeWizardStep(activeApplication));
    }
  }, [activeApplication, id, user]);

  // Debounced quiet autosave whenever Owner/Partner details (Step 1) have unsaved keystrokes
  useEffect(() => {
    if (!dirtyStep || !activeApplication || activeApplication.id !== id) return;
    if (
      activeApplication.status !== 'pending_payment' &&
      activeApplication.status !== 'awaiting_details' &&
      activeApplication.status !== 'queried'
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      const patch = {
        proprietors: proprietors.map(normalizeProprietorForSave),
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
  }, [dirtyStep, proprietors, activeApplication, id, saveWizardStep]);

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
    const el =
      document.getElementById(pendingFocusDomId) ??
      document.getElementById(pendingFocusDomId.replace(/-fullName$/, '-surname'));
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
      const patch = {
        proprietors: proprietors.map(normalizeProprietorForSave),
      };
      await saveWizardStep(activeApplication.id, patch);
      setDirtyStep(null);
    } catch {
      // Keep user unobstructed when navigating cleanly between tabs
    }
  }, [dirtyStep, activeApplication, proprietors, saveWizardStep]);

  if (activeApplication && activeApplication.id === id) {
    if (
      activeApplication.status === 'pending_payment' &&
      (!activeApplication.natureOfBusiness || !activeApplication.businessInfo)
    ) {
      return <Navigate to={`/cac/info/${activeApplication.id}`} replace />;
    }
    if (
      activeApplication.status === 'submitted' ||
      activeApplication.status === 'approved' ||
      activeApplication.status === 'rejected'
    ) {
      return <Navigate to={`/cac/track/${activeApplication.id}`} replace />;
    }
  }

  const hasMatchingApp = Boolean(activeApplication && activeApplication.id === id);

  if (!hasMatchingApp && (detailLoading || activeApplication)) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailError && !hasMatchingApp) {
    return (
      <ErrorState
        message={detailError}
        onRetry={() => {
          if (id) void fetchApplication(id);
        }}
      />
    );
  }

  if (!activeApplication || !hasMatchingApp) {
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
  const isPartnership = activeApplication.entityType === 'partnership';

  const step1ValidDone =
    isProprietorInfoComplete(activeApplication) &&
    validateStep2Issues(proprietors, new Date(), isPartnership).length === 0;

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
    if (issue.tab === 1 && activeApplication) {
      setStepError('Fix your company information first.');
      navigate(`/cac/info/${activeApplication.id}`);
      return;
    }
    const targetStep: 1 | 2 = issue.tab === 2 ? 1 : 2;
    setStep(targetStep);
    setPendingFocusDomId(getFieldDomId(issue.field));
  }

  function switchToStep(nextStep: 1 | 2 | 3) {
    setStepError(null);
    void flushDirtySilently();
    setStep(nextStep);
  }

  function updateProprietorAt(
    index: number,
    patch: Partial<CacProprietorInfo>,
    clearedFields: string[],
  ) {
    if (index === 0 && (patch.email !== undefined || patch.phone !== undefined || patch.streetNumber !== undefined || patch.address !== undefined || patch.city !== undefined || patch.state !== undefined)) {
      setSameAsBusiness(false);
    }
    for (const f of clearedFields) {
      clearFieldError(`proprietors.${index}.${f}`);
    }
    setDirtyStep(1);
    setProprietors((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const next = { ...item, ...patch, idType: 'nin_slip' as const };
        next.fullName = composeProprietorFullName(next);
        return next;
      }),
    );
  }

  function handleAddPartner() {
    if (proprietors.length >= MAX_PROPRIETORS) return;
    setDirtyStep(1);
    setProprietors((prev) => [...prev, { ...EMPTY_PROPRIETOR }]);
  }

  function handleRemovePartner(index: number) {
    if (!isPartnership || proprietors.length <= MIN_PARTNERSHIP_PROPRIETORS) return;
    setDirtyStep(1);
    setProprietors((prev) => prev.filter((_, idx) => idx !== index));
    applyValidationIssues([], 2);
  }

  function handleCopyBusinessContact(checked: boolean) {
    setSameAsBusiness(checked);
    if (!checked) return;
    const savedBiz = activeApplication?.businessInfo;
    if (!savedBiz) return;
    setDirtyStep(1);
    setProprietors((prev) =>
      prev.map((item, idx) =>
        idx === 0 ? copyBusinessContactToProprietor(item, savedBiz) : item,
      ),
    );
    clearFieldError('proprietors.0.email');
    clearFieldError('proprietors.0.phone');
    clearFieldError('proprietors.0.streetNumber');
    clearFieldError('proprietors.0.address');
    clearFieldError('proprietors.0.city');
    clearFieldError('proprietors.0.state');
  }

  async function handleSaveStep1(advance: boolean) {
    if (!activeApplication) return;
    setStepError(null);
    if (advance) {
      const issues = validateStep2Issues(proprietors, new Date(), isPartnership);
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
        proprietors: proprietors.map(normalizeProprietorForSave),
      });
      setDirtyStep(null);
      if (advance) setStep(2);
    } catch (err: unknown) {
      const serverIssues = extractServerValidationIssues(err);
      if (serverIssues.length > 0) {
        applyValidationIssues(serverIssues, 2);
        setStepError(serverIssues[0].message);
        scrollToIssue(serverIssues[0]);
        return;
      }
      setStepError(
        getErrorMessage(err, 'Could not save Owner Details right now. If your application was already submitted, you will be redirected to tracking.'),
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

    const candidateCheck = validateCacUploadCandidate(file);
    if (!candidateCheck.ok) {
      setUploadErrors((prev) => ({
        ...prev,
        [kind]: candidateCheck.message,
      }));
      return;
    }

    const preparedFile = await compressImageIfLarge(file);
    if (preparedFile.size > MAX_UPLOAD_BYTES) {
      setUploadErrors((prev) => ({
        ...prev,
        [kind]: `File exceeds 5 MB (${formatUploadBytes(preparedFile.size)}). Please upload a smaller scan.`,
      }));
      return;
    }

    setUploadingKinds((prev) => new Set(prev).add(kind));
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
      setUploadingKinds((prev) => { const next = new Set(prev); next.delete(kind); return next; });
      requestAnimationFrame(restoreScroll);
    }
  }

  function handleStep2Next() {
    setStepError(null);
    const missing = collectMissingDocIssues(activeApplication?.documents);
    if (missing.length > 0) {
      applyValidationIssues(missing, 3);
      setStepError('Please upload all 3 required documents before continuing to review.');
      scrollToIssue(missing[0]);
      return;
    }
    applyValidationIssues([], 3);
    setStep(3);
  }

  async function handleSubmitDossier() {
    if (!activeApplication) return;
    setStepError(null);
    setAttestError(null);

    const allIssues = collectWizardDossierIssues(
      activeApplication.businessInfo,
      proprietors,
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
      const cleanProps = proprietors.map(normalizeProprietorForSave);
      await saveWizardStep(activeApplication.id, {
        proprietors: cleanProps,
      });
      setDirtyStep(null);

      if (activeApplication.paymentStatus !== 'paid') {
        navigate(`/cac/pay/${activeApplication.id}`);
        return;
      }

      if (activeApplication.status === 'queried') {
        await resubmitApplication(activeApplication.id, {
          proposedName: activeApplication.proposedName,
          resolutionNote: 'Updated details and documents in the form per specialist note.',
          proprietors: cleanProps,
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
  const reviewBizInfo = activeApplication.businessInfo;
  const reviewStreetLine = formatBusinessStreetAddress(reviewBizInfo);

  return (
    <div className="type-brand mx-auto max-w-3xl">
      <CacDossierHeader
        currentStage={3}
        title={isQueried ? 'Fix Your Registration Form' : 'Complete Your Registration Form'}
        subtitle="Three quick steps — fill at your pace and settle the fee only when everything is ready."
        application={activeApplication}
        backTo={`/cac/info/${activeApplication.id}`}
        backLabel="Company Info"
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
                'Update the flagged detail or document photo, then confirm and resend on Step 3.'}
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
            {activeApplication.paymentStatus === 'paid' && (
              <>
                <span className="font-medium tabular-nums text-ink">
                  {formatNgn(activeApplication.feeAmount)}
                </span>{' '}
                paid —{' '}
              </>
            )}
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
        className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {[
          {
            num: 1 as const,
            label: 'Owner Details',
            done: step1ValidDone,
            issueTab: 2 as const,
          },
          {
            num: 2 as const,
            label: `Documents (${uploadedCount}/3)`,
            done: areDocumentsComplete(activeApplication),
            issueTab: 3 as const,
          },
          { num: 3 as const, label: 'Review & Send', done: false, issueTab: null },
        ].map((tab) => {
          const isCurrent = step === tab.num;
          const tabIssueCount = tab.issueTab
            ? validationIssues.filter((issue) => issue.tab === tab.issueTab).length
            : 0;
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
              {validationIssues.map((issue) => {
                const labelPrefix =
                  issue.tab === 1
                    ? 'Company Info'
                    : issue.tab === 2
                      ? 'Step 1 (Owner Details)'
                      : 'Step 2 (Documents)';
                return (
                  <li key={`${issue.field}-${issue.code}`}>
                    <button
                      type="button"
                      onClick={() => scrollToIssue(issue)}
                      className="inline-flex min-h-[44px] items-center text-left text-danger-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500 rounded px-1"
                    >
                      • {labelPrefix}: {issue.message}
                    </button>
                  </li>
                );
              })}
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
            <CacProprietorCardList
              proprietors={proprietors}
              isPartnership={isPartnership}
              todayYmd={todayYmd}
              fieldErrors={fieldErrors}
              sameAsBusiness={sameAsBusiness}
              showFormerNamesByIndex={showFormerNamesByIndex}
              onUpdateProprietor={updateProprietorAt}
              onAddPartner={handleAddPartner}
              onRemovePartner={handleRemovePartner}
              onToggleFormerNames={(idx, show) =>
                setShowFormerNamesByIndex((prev) => ({ ...prev, [idx]: show }))
              }
              onCopyBusinessContact={handleCopyBusinessContact}
            />

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline pt-4">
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
          <div className="space-y-5" data-testid="cac-wizard-step-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
              <div>
                <h2 className="font-heading text-base font-semibold text-ink">
                  Your documents ({uploadedCount}/3)
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Upload all 3 documents — each saves independently as you attach it (max 5 MB each).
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
                const isUploading = uploadingKinds.has(slot.kind);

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
                              ? 'Saving…'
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
                            {uploaded.mimeType} · {formatUploadBytes(uploaded.sizeBytes)}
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
                onClick={() => switchToStep(1)}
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
                data-testid="cac-step2-next"
                onClick={handleStep2Next}
                className="min-h-[44px] rounded-full px-6 text-sm font-medium"
              >
                <span>Review &amp; Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6" data-testid="cac-wizard-step-3">
            <div className="border-b border-gray-200 pb-4">
              <h2 className="font-heading text-[22px] font-bold tracking-tight text-gray-900">
                Review &amp; send
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-gray-600">
                Review your details below before sending them to our specialist. Your business name is not reserved or approved with CAC yet.
              </p>
            </div>

            <div className="space-y-3">
              {/* Business Information Card (read-only, collected at Stage 2) */}
              <div
                data-testid="cac-review-company-card"
                className="rounded-xl border border-gray-200 bg-canvas/50 p-5"
              >
                <div className="min-w-0">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <h3 className="font-heading text-[15px] font-bold text-gray-900">
                        Business Information
                      </h3>
                    </div>
                    <span className="rounded-full border border-hairline bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                      Stage 2 (Read-only)
                    </span>
                  </div>
                  <div className="space-y-2 text-[13px] leading-relaxed text-gray-700">
                    <p className="flex items-start gap-2">
                      <span className="min-w-[110px] font-semibold text-gray-500">Business Name:</span>
                      <span className="flex-1 font-medium text-ink">{activeApplication.proposedName}</span>
                    </p>
                    {reviewBizInfo?.natureCategory && (
                      <p className="flex items-start gap-2">
                        <span className="min-w-[110px] font-semibold text-gray-500">Category:</span>
                        <span className="flex-1">{reviewBizInfo.natureCategory}</span>
                      </p>
                    )}
                    {activeApplication.natureOfBusiness && (
                      <p className="flex items-start gap-2">
                        <span className="min-w-[110px] font-semibold text-gray-500">Activity:</span>
                        <span className="flex-1">{activeApplication.natureOfBusiness}</span>
                      </p>
                    )}
                    <p className="flex items-start gap-2">
                      <span className="min-w-[110px] font-semibold text-gray-500">Address:</span>
                      <span className="flex-1">
                        {[reviewStreetLine, reviewBizInfo?.city, reviewBizInfo?.state]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span className="min-w-[110px] font-semibold text-gray-500">Email:</span>
                      <span className="flex-1">{reviewBizInfo?.email || '—'}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span className="min-w-[110px] font-semibold text-gray-500">Phone:</span>
                      <span className="flex-1">{reviewBizInfo?.phone || '—'}</span>
                    </p>
                    {reviewBizInfo?.commencementDate && (
                      <p className="flex items-start gap-2">
                        <span className="min-w-[110px] font-semibold text-gray-500">Commencement:</span>
                        <span className="flex-1">{reviewBizInfo.commencementDate}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Owner / Partner Details Cards */}
              {proprietors.map((prop, idx) => {
                const displayName = composeProprietorFullName(prop) || prop.fullName;
                const displayAddress = [
                  formatProprietorStreetAddress(prop),
                  prop.lga,
                  prop.city,
                  prop.state,
                ]
                  .filter(Boolean)
                  .join(', ');
                return (
                  <div
                    key={idx}
                    data-testid={`cac-review-proprietor-${idx}`}
                    className="group rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-gray-300 hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="mb-3 flex items-center gap-2">
                          <span className="font-heading flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-[11px] font-bold text-white">
                            1
                          </span>
                          <h3 className="font-heading text-[15px] font-bold text-gray-900">
                            {isPartnership ? `Partner ${idx + 1} Details` : 'Owner Details'}
                          </h3>
                        </div>
                        <div className="space-y-2 text-[13px] leading-relaxed text-gray-700">
                          <p className="flex items-start gap-2">
                            <span className="min-w-[90px] font-semibold text-gray-500">Full Name:</span>
                            <span className="flex-1">{displayName || '—'}</span>
                          </p>
                          <p className="flex items-start gap-2">
                            <span className="min-w-[90px] font-semibold text-gray-500">Gender:</span>
                            <span className="flex-1 capitalize">{prop.sex}</span>
                          </p>
                          <p className="flex items-start gap-2">
                            <span className="min-w-[90px] font-semibold text-gray-500">Address:</span>
                            <span className="flex-1">{displayAddress || '—'}</span>
                          </p>
                          <p className="flex items-start gap-2">
                            <span className="min-w-[90px] font-semibold text-gray-500">Nationality:</span>
                            <span className="flex-1">{prop.nationality}</span>
                          </p>
                          <p className="flex items-start gap-2">
                            <span className="min-w-[90px] font-semibold text-gray-500">Occupation:</span>
                            <span className="flex-1">{prop.occupation}</span>
                          </p>
                          <p className="flex items-start gap-2">
                            <span className="min-w-[90px] font-semibold text-gray-500">NIN:</span>
                            <span className="flex-1 font-mono text-[12px] tabular-nums tracking-wider">{prop.idNumberLast4}</span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => switchToStep(1)}
                        className="inline-flex min-h-[40px] shrink-0 items-center rounded-lg px-3.5 text-[13px] font-semibold text-primary-700 transition-colors hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Uploaded Documents Card */}
              <div className="group rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-gray-300 hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="font-heading flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-[11px] font-bold text-white">
                        2
                      </span>
                      <h3 className="font-heading text-[15px] font-bold text-gray-900">
                        Uploaded Documents
                      </h3>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <span className="font-heading text-[13px] font-semibold text-emerald-800">
                        {uploadedCount} of 3 files verified and attached
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchToStep(2)}
                    className="inline-flex min-h-[40px] shrink-0 items-center rounded-lg px-3.5 text-[13px] font-semibold text-primary-700 transition-colors hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </div>

            <div
              role="note"
              data-testid="cac-wizard-submission-notice"
              className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 text-[13px] leading-relaxed text-amber-950"
            >
              <p className="font-semibold">What happens next</p>
              <p className="mt-1 text-amber-900">
                Submitting sends your application into our specialist review queue — nothing has been
                reserved or registered with CAC yet. Our team will verify your details, handle
                availability reservation and filing with CAC, and update you here and by email.
              </p>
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
                  className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-gray-300 text-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                />
                <span className="select-none text-[13.5px] leading-relaxed text-gray-700">
                  I confirm that the business details and uploaded documents belong truthfully to the owner(s) named above, and I understand name reservation and CAC approval await specialist review.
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
                onClick={() => switchToStep(2)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-gray-300 bg-white px-6 text-[14px] font-semibold text-gray-700 transition-all hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 active:scale-[0.98]"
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
                className="font-heading min-h-[48px] rounded-full px-8 text-[15px] font-bold shadow-lg shadow-primary-600/25 transition-all hover:shadow-xl hover:shadow-primary-600/30 active:scale-[0.98]"
              >
                <Send className="h-4.5 w-4.5" aria-hidden="true" />
                <span>
                  {isQueried
                    ? 'Resend to Specialist'
                    : activeApplication.paymentStatus !== 'paid'
                      ? 'Continue to Final Payment'
                      : 'Send to Specialist'}
                </span>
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
