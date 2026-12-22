import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Lock,
  Send,
  Plus,
  Upload,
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
  SAMPLE_BUSINESS_INFO,
  SAMPLE_PROPRIETOR_INFO,
  areDocumentsComplete,
  countCompletedWizardSteps,
  countUploadedDocuments,
  createSampleKycFile,
  formatTimeClock,
  getResumeWizardStep,
  isBusinessInfoComplete,
  isProprietorInfoComplete,
} from '@/components/cac/cacData.ts';
import type {
  CacBusinessInfo,
  CacDocumentKind,
  CacProprietorInfo,
  CacUploadedDocument,
} from '@/types/index.ts';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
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
    hint: 'NIN slip, Voter card, Driver’s licence, or Passport (JPG, PNG, WebP, or PDF · max 5 MB).',
    accept: '.jpg,.jpeg,.png,.webp,.pdf',
  },
  {
    kind: 'passportPhoto',
    title: 'Recent Passport Photograph',
    hint: 'Portrait photograph on a clean neutral background (JPG, PNG, or WebP · max 5 MB).',
    accept: '.jpg,.jpeg,.png,.webp',
  },
  {
    kind: 'signature',
    title: 'Specimen Signature',
    hint: 'Clear dark-ink signature on plain white paper (JPG, PNG, WebP, or PDF · max 5 MB).',
    accept: '.jpg,.jpeg,.png,.webp,.pdf',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const STEP_HELP: Record<1 | 2 | 3 | 4, string> = {
  1: 'Where CAC sends official notices and where your business officially operates.',
  2: 'The owner’s details must match the government ID you upload in the next section.',
  3: 'Three uploads — photo ID, passport photo, signature. Each file attaches immediately.',
  4: 'Check everything below, attest, and transmit your filing to CAC.',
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

  const hydratedAppIdRef = useRef<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [businessInfo, setBusinessInfo] =
    useState<CacBusinessInfo>(EMPTY_BUSINESS_INFO);
  const [proprietor, setProprietor] =
    useState<CacProprietorInfo>(EMPTY_PROPRIETOR);
  const [stepError, setStepError] = useState<string | null>(null);
  const [uploadingKind, setUploadingKind] = useState<CacDocumentKind | null>(
    null,
  );
  const [uploadErrors, setUploadErrors] = useState<
    Partial<Record<CacDocumentKind, string>>
  >({});
  const [attested, setAttested] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showFormerNames, setShowFormerNames] = useState(false);

  useEffect(() => {
    if (!id) return;
    void fetchApplication(id);
  }, [id, fetchApplication]);

  useEffect(() => {
    if (!activeApplication || activeApplication.id !== id) return;
    if (hydratedAppIdRef.current === activeApplication.id) return;

    hydratedAppIdRef.current = activeApplication.id;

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
    setStep(getResumeWizardStep(activeApplication));
  }, [activeApplication, id, user]);

  if (activeApplication && activeApplication.id === id) {
    if (activeApplication.status === 'pending_payment') {
      return <Navigate to={`/cac/pay/${activeApplication.id}`} replace />;
    }
    if (
      activeApplication.status === 'submitted' ||
      activeApplication.status === 'queried' ||
      activeApplication.status === 'approved' ||
      activeApplication.status === 'rejected'
    ) {
      return <Navigate to={`/cac/track/${activeApplication.id}`} replace />;
    }
  }

  if (detailLoading && !activeApplication) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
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
        message="This CAC application could not be loaded."
        onRetry={() => navigate('/cac')}
      />
    );
  }

  const completedSections = countCompletedWizardSteps(activeApplication);
  const stepsRemaining = Math.max(0, 3 - completedSections);
  const uploadedCount = countUploadedDocuments(activeApplication);

  function validateStep1(): string | null {
    if (!businessInfo.email.trim()) return 'Enter your business contact email.';
    if (businessInfo.phone.trim().length < 7)
      return 'Enter a valid business phone number.';
    if (businessInfo.address.trim().length < 5)
      return 'Enter your full Nigerian business street address.';
    if (businessInfo.city.trim().length < 2)
      return 'Enter your business city or LGA.';
    if (!businessInfo.state.trim())
      return 'Select the Nigerian state of business.';
    if (!businessInfo.commencementDate.trim())
      return 'Select a business commencement date.';
    return null;
  }

  function validateStep2(): string | null {
    if (proprietor.fullName.trim().length < 3)
      return 'Enter the proprietor’s full legal name.';
    if (!proprietor.dateOfBirth.trim())
      return 'Enter the proprietor’s date of birth.';
    if (!proprietor.email.trim())
      return 'Enter the proprietor’s email address.';
    if (proprietor.phone.trim().length < 7)
      return 'Enter the proprietor’s phone number.';
    if (proprietor.address.trim().length < 5)
      return 'Enter the proprietor’s residential address.';
    if (proprietor.city.trim().length < 2)
      return 'Enter the proprietor’s residential city.';
    if (proprietor.occupation.trim().length < 2)
      return 'Enter the proprietor’s occupation.';
    if (proprietor.idNumberLast4.trim().length !== 4) {
      return 'Enter the last 4 characters/digits of your Government ID.';
    }
    return null;
  }

  async function handleSaveStep1(advance: boolean) {
    if (!activeApplication) return;
    setStepError(null);
    if (advance) {
      const validationMsg = validateStep1();
      if (validationMsg) {
        setStepError(validationMsg);
        return;
      }
    }
    try {
      await saveWizardStep(activeApplication.id, { businessInfo });
      if (advance) setStep(2);
    } catch (err: unknown) {
      setStepError(
        getErrorMessage(err, 'Failed to save Business Information draft.'),
      );
    }
  }

  async function handleSaveStep2(advance: boolean) {
    if (!activeApplication) return;
    setStepError(null);
    if (advance) {
      const validationMsg = validateStep2();
      if (validationMsg) {
        setStepError(validationMsg);
        return;
      }
    }
    try {
      await saveWizardStep(activeApplication.id, {
        proprietors: [
          {
            ...proprietor,
            formerNames: proprietor.formerNames?.trim() || undefined,
            idNumberLast4: proprietor.idNumberLast4.trim().toUpperCase(),
          },
        ],
      });
      if (advance) setStep(3);
    } catch (err: unknown) {
      setStepError(
        getErrorMessage(err, 'Failed to save Proprietor details draft.'),
      );
    }
  }

  async function handleFileSelect(kind: CacDocumentKind, file: File | null) {
    if (!file || !activeApplication) return;
    setUploadErrors((prev) => ({ ...prev, [kind]: undefined }));
    setStepError(null);

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadErrors((prev) => ({
        ...prev,
        [kind]: `File exceeds 5 MB (${formatBytes(file.size)}). Please upload a smaller scan.`,
      }));
      return;
    }

    if (file.type && !ALLOWED_MIME_SET.has(file.type.toLowerCase())) {
      setUploadErrors((prev) => ({
        ...prev,
        [kind]: 'Unsupported format. Use JPG, PNG, WebP, or PDF.',
      }));
      return;
    }

    setUploadingKind(kind);
    try {
      await uploadDocument(activeApplication.id, kind, file);
    } catch (err: unknown) {
      setUploadErrors((prev) => ({
        ...prev,
        [kind]: getErrorMessage(
          err,
          'Upload failed. Please verify the file and retry.',
        ),
      }));
    } finally {
      setUploadingKind(null);
    }
  }

  async function handleSubmitDossier() {
    if (!activeApplication) return;
    setStepError(null);

    const bErr = validateStep1();
    if (bErr) {
      setStepError(bErr);
      setStep(1);
      return;
    }
    const pErr = validateStep2();
    if (pErr) {
      setStepError(pErr);
      setStep(2);
      return;
    }
    if (!areDocumentsComplete(activeApplication)) {
      setStepError(
        'Upload all 3 required KYC documents before transmitting to CAC.',
      );
      setStep(3);
      return;
    }
    if (!attested) {
      setStepError(
        'Confirm the proprietor attestation statement before submitting.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await saveWizardStep(activeApplication.id, {
        businessInfo,
        proprietors: [
          {
            ...proprietor,
            formerNames: proprietor.formerNames?.trim() || undefined,
            idNumberLast4: proprietor.idNumberLast4.trim().toUpperCase(),
          },
        ],
      });
      await submitApplication(activeApplication.id);
      navigate(`/cac/track/${activeApplication.id}`);
    } catch (err: unknown) {
      setStepError(
        getErrorMessage(
          err,
          'Submission to CAC failed. Check all fields and retry.',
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
    <div>
      <CacDossierHeader
        currentStage={3}
        title="Complete Your Filing (Form CAC-BN1)"
        subtitle="Four short sections: business info, owner details, 3 documents, then review and submit. Everything autosaves, so you can stop and come back anytime."
        application={activeApplication}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6e8ec] bg-white px-4 py-2.5 text-xs sm:px-5">
        <div className="flex items-center gap-2 text-gray-700">
          <CheckCircle2
            className="h-3.5 w-3.5 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span data-testid="cac-wizard-progress-banner">
            <span className="font-medium tabular-nums text-[#0f1115]">
              {formatNgn(activeApplication.feeAmount)}
            </span>{' '}
            paid —{' '}
            {stepsRemaining === 0
              ? 'all sections ready for final review'
              : `${stepsRemaining} ${stepsRemaining === 1 ? 'section' : 'sections'} remaining`}
          </span>
        </div>

        <span className="font-mono text-[11px] tabular-nums text-gray-500">
          {savingStep
            ? 'Saving draft...'
            : savedTimeText
              ? `Saved · ${savedTimeText}`
              : 'Draft synced'}
        </span>
      </div>

      <nav
        aria-label="Form CAC-BN1 sections"
        className="mb-3 flex flex-wrap gap-6 border-b border-[#e6e8ec]"
      >
        {[
          {
            num: 1 as const,
            label: '1. Business Info',
            done: isBusinessInfoComplete(activeApplication),
          },
          {
            num: 2 as const,
            label: '2. Owner Details',
            done: isProprietorInfoComplete(activeApplication),
          },
          {
            num: 3 as const,
            label: `3. Documents (${uploadedCount}/3)`,
            done: areDocumentsComplete(activeApplication),
          },
          { num: 4 as const, label: '4. Review & Submit', done: false },
        ].map((tab) => {
          const isCurrent = step === tab.num;
          return (
            <button
              key={tab.num}
              type="button"
              onClick={() => {
                setStepError(null);
                setStep(tab.num);
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 border-b-2 pb-2.5 text-[12.5px] font-medium transition-colors focus-visible:outline-none ${
                isCurrent
                  ? 'border-primary-600 text-[#0f1115]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <span>{tab.label}</span>
              {tab.done && (
                <Check
                  className="h-3.5 w-3.5 text-emerald-600"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      <p className="mb-6 text-[12px] leading-relaxed text-gray-500">
        {STEP_HELP[step]}
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Active Form Section"
          className="rounded-xl border border-[#e6e8ec] bg-white p-5 sm:p-6 lg:col-span-7"
        >
          {stepError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{stepError}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6" data-testid="cac-wizard-step-1">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f3f5] pb-3.5">
                <div>
                  <h2 className="font-heading text-[14.5px] font-semibold text-[#0f1115]">
                    Business details
                  </h2>
                  <p className="mt-0.5 text-[12px] text-gray-500">
                    Where CAC will send official notices about your
                    registration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBusinessInfo({ ...SAMPLE_BUSINESS_INFO })}
                  className="text-xs font-medium text-primary-700 hover:text-primary-800 hover:underline"
                >
                  Fill sample details
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-[12.5px] font-semibold text-[#0f1115]">
                  How CAC can reach you
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Business email"
                    type="email"
                    value={businessInfo.email}
                    onChange={(e) =>
                      setBusinessInfo((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    placeholder="hello@yourbusiness.ng"
                    required
                  />
                  <Input
                    label="Official Business Phone"
                    type="tel"
                    value={businessInfo.phone}
                    onChange={(e) =>
                      setBusinessInfo((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    placeholder="08031234567"
                    required
                  />
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[12.5px] font-semibold text-[#0f1115]">
                  Where your business operates
                </p>
                <Input
                  label="Business street address"
                  value={businessInfo.address}
                  onChange={(e) =>
                    setBusinessInfo((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                  placeholder="14 Allen Avenue, Ikeja"
                  required
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Input
                    label="City / LGA"
                    value={businessInfo.city}
                    onChange={(e) =>
                      setBusinessInfo((prev) => ({
                        ...prev,
                        city: e.target.value,
                      }))
                    }
                    placeholder="Ikeja"
                    required
                  />
                  <div className="space-y-1">
                    <label
                      htmlFor="biz-state"
                      className="block text-sm font-medium text-gray-700"
                    >
                      State
                    </label>
                    <select
                      id="biz-state"
                      value={businessInfo.state}
                      onChange={(e) =>
                        setBusinessInfo((prev) => ({
                          ...prev,
                          state: e.target.value,
                        }))
                      }
                      className="min-h-[40px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-[#0f1115] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                    >
                      {NIGERIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Commencement Date"
                    type="date"
                    value={businessInfo.commencementDate}
                    onChange={(e) =>
                      setBusinessInfo((prev) => ({
                        ...prev,
                        commencementDate: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f3f5] pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  subscriptionExempt
                  isLoading={savingStep}
                  onClick={() => void handleSaveStep1(false)}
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
                  className="rounded-full px-5 text-[13px] font-medium"
                >
                  <span>Save &amp; Continue</span>
                  <ArrowRight className="ml-2 h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6" data-testid="cac-wizard-step-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f3f5] pb-3.5">
                <div>
                  <h2 className="font-heading text-[14.5px] font-semibold text-[#0f1115]">
                    Sole proprietor details
                  </h2>
                  <p className="mt-0.5 text-[12px] text-gray-500">
                    Exactly as printed on the government ID you will upload in
                    the next step.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProprietor({ ...SAMPLE_PROPRIETOR_INFO })}
                  className="text-xs font-medium text-primary-700 hover:text-primary-800 hover:underline"
                >
                  Fill sample proprietor
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-[12.5px] font-semibold text-[#0f1115]">
                  Legal identity
                </p>
                <Input
                  label="Full Legal Name"
                  value={proprietor.fullName}
                  onChange={(e) =>
                    setProprietor((prev) => ({
                      ...prev,
                      fullName: e.target.value,
                    }))
                  }
                  placeholder="Adekunle Babatunde Okafor"
                  required
                />
                {showFormerNames ? (
                  <div className="space-y-1.5">
                    <Input
                      label="Former Names"
                      value={proprietor.formerNames ?? ''}
                      onChange={(e) =>
                        setProprietor((prev) => ({
                          ...prev,
                          formerNames: e.target.value,
                        }))
                      }
                      placeholder="Any names you have used before"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setShowFormerNames(false);
                        setProprietor((prev) => ({ ...prev, formerNames: '' }));
                      }}
                      className="text-[11.5px] font-medium text-gray-500 hover:text-[#0f1115] hover:underline"
                    >
                      Remove former names
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowFormerNames(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 self-start rounded-full border border-dashed border-gray-300 px-3.5 text-[12px] font-medium text-gray-600 transition-colors hover:border-primary-300 hover:bg-primary-50/60 hover:text-primary-800"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>I have former names to declare (optional)</span>
                  </button>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Input
                    label="Date of Birth"
                    type="date"
                    value={proprietor.dateOfBirth}
                    onChange={(e) =>
                      setProprietor((prev) => ({
                        ...prev,
                        dateOfBirth: e.target.value,
                      }))
                    }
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
                      onChange={(e) =>
                        setProprietor((prev) => ({
                          ...prev,
                          sex: e.target.value === 'female' ? 'female' : 'male',
                        }))
                      }
                      className="min-h-[40px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-[#0f1115] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>
                  <Input
                    label="Nationality"
                    value={proprietor.nationality}
                    onChange={(e) =>
                      setProprietor((prev) => ({
                        ...prev,
                        nationality: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[12.5px] font-semibold text-[#0f1115]">
                  Contact & home address
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Your email"
                    type="email"
                    value={proprietor.email}
                    onChange={(e) =>
                      setProprietor((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    required
                  />
                  <Input
                    label="Your phone"
                    type="tel"
                    value={proprietor.phone}
                    onChange={(e) =>
                      setProprietor((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <Input
                  label="Home street address"
                  value={proprietor.address}
                  onChange={(e) =>
                    setProprietor((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                  placeholder="22 Bode Thomas Street, Surulere"
                  required
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Input
                    label="Residential City"
                    value={proprietor.city}
                    onChange={(e) =>
                      setProprietor((prev) => ({
                        ...prev,
                        city: e.target.value,
                      }))
                    }
                    required
                  />
                  <div className="space-y-1">
                    <label
                      htmlFor="prop-state"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Residential State
                    </label>
                    <select
                      id="prop-state"
                      value={proprietor.state}
                      onChange={(e) =>
                        setProprietor((prev) => ({
                          ...prev,
                          state: e.target.value,
                        }))
                      }
                      className="min-h-[40px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-[#0f1115] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                    >
                      {NIGERIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Occupation"
                    value={proprietor.occupation}
                    onChange={(e) =>
                      setProprietor((prev) => ({
                        ...prev,
                        occupation: e.target.value,
                      }))
                    }
                    placeholder="Entrepreneur"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#e6e8ec] bg-[#fafafa] p-4 sm:grid-cols-2">
                <p className="sm:col-span-2 text-[12.5px] font-semibold text-[#0f1115]">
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
                    onChange={(e) =>
                      setProprietor((prev) => ({
                        ...prev,
                        idType: e.target.value as CacProprietorInfo['idType'],
                      }))
                    }
                    className="min-h-[40px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-[#0f1115] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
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
                  label="Last 4 Characters of ID Number"
                  value={proprietor.idNumberLast4}
                  maxLength={4}
                  onChange={(e) =>
                    setProprietor((prev) => ({
                      ...prev,
                      idNumberLast4: e.target.value
                        .replace(/[^A-Za-z0-9]/g, '')
                        .slice(0, 4),
                    }))
                  }
                  placeholder="e.g. 4819"
                  required
                />
                <p className="sm:col-span-2 flex items-center gap-1.5 text-[11px] text-gray-500">
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    Only the final 4 digits are kept in dossier metadata
                    alongside your encrypted upload.
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f3f5] pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  subscriptionExempt
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft
                    className="mr-1.5 h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  <span>Back</span>
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    subscriptionExempt
                    isLoading={savingStep}
                    onClick={() => void handleSaveStep2(false)}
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
                    className="rounded-full px-5 text-[13px] font-medium"
                  >
                    <span>Save &amp; Continue</span>
                    <ArrowRight
                      className="ml-2 h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4" data-testid="cac-wizard-step-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f3f5] pb-3.5">
                <div>
                  <h2 className="font-heading text-[14.5px] font-semibold text-[#0f1115]">
                    Your documents ({uploadedCount}/3)
                  </h2>
                  <p className="mt-0.5 text-[12px] text-gray-500">
                    Upload one at a time — each file saves to your filing right
                    away.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={uploadingKind !== null}
                  onClick={() => {
                    void (async () => {
                      for (const slot of DOCUMENT_SLOTS) {
                        if (!activeApplication.documents?.[slot.kind]) {
                          const sampleFile = await createSampleKycFile(
                            slot.kind,
                          );
                          await handleFileSelect(slot.kind, sampleFile);
                        }
                      }
                    })();
                  }}
                  className="text-xs font-medium text-primary-700 hover:text-primary-800 hover:underline disabled:opacity-50"
                >
                  Attach all 3 sample scans
                </button>
              </div>

              <div className="divide-y divide-[#f1f3f5] rounded-xl border border-[#e6e8ec]">
                {DOCUMENT_SLOTS.map((slot) => {
                  const uploaded: CacUploadedDocument | null | undefined =
                    activeApplication.documents?.[slot.kind];
                  const slotError = uploadErrors[slot.kind];
                  const isUploading = uploadingKind === slot.kind;

                  return (
                    <div key={slot.kind} className="p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <p className="text-[13px] font-medium text-[#0f1115]">
                              {slot.title}
                            </p>
                            {uploaded && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                <Check className="h-3 w-3" aria-hidden="true" />
                                Ready
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-gray-500">
                            {slot.hint}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => {
                              void createSampleKycFile(slot.kind).then(
                                (sampleFile) =>
                                  handleFileSelect(slot.kind, sampleFile),
                              );
                            }}
                            className="text-xs font-medium text-gray-600 hover:text-[#0f1115] hover:underline disabled:opacity-50"
                          >
                            Use Sample Scan
                          </button>

                          <label className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 py-1.5 text-xs font-medium text-[#0f1115] transition-colors hover:bg-gray-50 focus-within:ring-2 focus-within:ring-primary-500">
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
                        <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#e6e8ec] bg-[#fafafa] p-2.5">
                          {uploaded.previewDataUrl ? (
                            <img
                              src={uploaded.previewDataUrl}
                              alt={`${slot.title} preview`}
                              className="h-11 w-16 shrink-0 rounded border border-[#e6e8ec] bg-white object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#e6e8ec] bg-white text-primary-700">
                              <FileText
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1 text-xs">
                            <p className="truncate font-medium text-[#0f1115]">
                              {uploaded.filename}
                            </p>
                            <p className="font-mono text-[11px] tabular-nums text-gray-500">
                              {uploaded.mimeType} ·{' '}
                              {formatBytes(uploaded.sizeBytes)}
                            </p>
                          </div>
                        </div>
                      )}

                      {slotError && (
                        <p
                          className="mt-2 text-xs font-medium text-rose-700"
                          role="alert"
                        >
                          {slotError}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f3f5] pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  subscriptionExempt
                  onClick={() => setStep(2)}
                >
                  <ArrowLeft
                    className="mr-1.5 h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  <span>Back</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  subscriptionExempt
                  data-testid="cac-step3-next"
                  onClick={() => {
                    if (!areDocumentsComplete(activeApplication)) {
                      setStepError(
                        'Please upload all 3 documents before continuing to review.',
                      );
                      return;
                    }
                    setStep(4);
                  }}
                  className="rounded-full px-5 text-[13px] font-medium"
                >
                  <span>Review Full Dossier</span>
                  <ArrowRight className="ml-2 h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5" data-testid="cac-wizard-step-4">
              <div className="border-b border-[#f1f3f5] pb-3.5">
                <h2 className="font-heading text-[14.5px] font-semibold text-[#0f1115]">
                  Review &amp; Submit
                </h2>
                <p className="mt-0.5 text-[12px] text-gray-500">
                  One last look before your filing goes to CAC.
                </p>
              </div>

              <div className="divide-y divide-[#f1f3f5] rounded-xl border border-[#e6e8ec] text-xs">
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#0f1115]">
                      1. Business Information
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="font-medium text-primary-700 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="mt-1 text-gray-600">
                    {businessInfo.address}, {businessInfo.city},{' '}
                    {businessInfo.state} · {businessInfo.email} ·{' '}
                    {businessInfo.phone}
                  </p>
                </div>

                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#0f1115]">
                      2. Owner Details
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="font-medium text-primary-700 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="mt-1 text-gray-600">
                    {proprietor.fullName} ({proprietor.nationality},{' '}
                    {proprietor.occupation}) · ID{' '}
                    <span className="font-mono tabular-nums">
                      ****{proprietor.idNumberLast4}
                    </span>
                  </p>
                </div>

                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#0f1115]">
                      3. KYC Attachments
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="font-medium text-primary-700 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="mt-1 font-medium text-emerald-700">
                    {uploadedCount} of 3 files verified and attached
                  </p>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#e6e8ec] bg-[#fafafa] p-4 text-xs leading-relaxed text-gray-600">
                <input
                  type="checkbox"
                  checked={attested}
                  onChange={(e) => setAttested(e.target.checked)}
                  data-testid="cac-attest-checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span>
                  I confirm under CAMA 2020 that all particulars and uploaded
                  documents belong truthfully to the stated sole proprietor.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f3f5] pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  subscriptionExempt
                  onClick={() => setStep(3)}
                >
                  <ArrowLeft
                    className="mr-1.5 h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  <span>Back</span>
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  subscriptionExempt
                  isLoading={submitting}
                  data-testid="cac-submit-dossier-btn"
                  onClick={() => void handleSubmitDossier()}
                  className="rounded-full px-5 text-[13px] font-medium"
                >
                  <Send className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                  <span>Submit Application to CAC</span>
                </Button>
              </div>
            </div>
          )}
        </section>

        <aside
          aria-label="Live Form CAC-BN1 Dossier Preview"
          className="rounded-xl border border-[#e3dfd4] bg-[#fdfcf9] p-5 sm:p-6 lg:sticky lg:top-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[#e3dfd4] pb-3.5">
            <div>
              <h2 className="font-heading text-[13.5px] font-semibold text-[#0f1115]">
                Live Form CAC-BN1 Sheet
              </h2>
              <p className="text-[11.5px] text-gray-500">
                Syncs automatically as you edit
              </p>
            </div>
            <span className="font-mono text-[10.5px] font-medium text-gray-500">
              BN1-DRAFT
            </span>
          </div>

          <dl className="mt-3 divide-y divide-[#ebe7dc] text-xs">
            <div className="py-2.5">
              <dt className="text-[11px] text-gray-500">
                Reserved Business Name
              </dt>
              <dd className="mt-0.5 font-medium text-[#0f1115]">
                {activeApplication.proposedName}{' '}
                <span className="font-mono text-[11px] font-normal tabular-nums text-gray-500">
                  ({activeApplication.avCode ?? 'Pending'})
                </span>
              </dd>
            </div>

            <div className="py-2.5">
              <dt className="text-[11px] text-gray-500">
                Principal Nature of Business
              </dt>
              <dd className="mt-0.5 text-gray-800">
                {activeApplication.natureOfBusiness ?? 'General Trading'}
              </dd>
            </div>

            <div className="py-2.5">
              <dt className="text-[11px] text-gray-500">Principal Address</dt>
              <dd className="mt-0.5 text-gray-800">
                {businessInfo.address.trim()
                  ? `${businessInfo.address}, ${businessInfo.city || '...'}, ${businessInfo.state}`
                  : 'Waiting on Step 1'}
              </dd>
            </div>

            <div className="py-2.5">
              <dt className="text-[11px] text-gray-500">Sole Proprietor</dt>
              <dd className="mt-0.5 text-gray-800">
                {proprietor.fullName.trim()
                  ? `${proprietor.fullName} · ${proprietor.occupation || 'Proprietor'}`
                  : 'Waiting on Step 2'}
              </dd>
            </div>

            <div className="py-2.5">
              <dt className="text-[11px] text-gray-500">
                KYC Attachments ({uploadedCount}/3)
              </dt>
              <dd className="mt-1.5 space-y-1">
                {DOCUMENT_SLOTS.map((slot) => {
                  const hasDoc = Boolean(
                    activeApplication.documents?.[slot.kind],
                  );
                  return (
                    <div
                      key={slot.kind}
                      className="flex items-center justify-between"
                    >
                      <span className="text-gray-600">{slot.title}</span>
                      <span
                        className={`font-medium ${
                          hasDoc ? 'text-emerald-700' : 'text-gray-400'
                        }`}
                      >
                        {hasDoc ? 'Attached' : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </dd>
            </div>
          </dl>

          <div className="mt-4 border-t border-[#ebe7dc] pt-3">
            <Link
              to="/cac"
              className="text-[11.5px] font-medium text-gray-500 hover:text-[#0f1115]"
            >
              Return to CAC Overview (draft remains saved)
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
