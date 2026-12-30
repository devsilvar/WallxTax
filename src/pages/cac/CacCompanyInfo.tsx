import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';

import Button from '@/components/ui/Button.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import Skeleton from '@/components/ui/Skeleton.tsx';
import { useCacNatures } from '@/hooks/useCacNatures.ts';
import { useSuggestCacCategory } from '@/hooks/useSuggestCacCategory.ts';
import { getErrorMessage } from '@/lib/axios.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import type { CacApplication, CacNaturesFile } from '@/types/index.ts';

import { CacCompanyInfoFields } from '@/components/cac/CacCompanyInfoFields.tsx';
import {
  readSelectedLineOfBusinessCategory,
  readSelectedSpecificNature,
} from '@/components/cac/cacData.ts';
import { MAX_COMMENCEMENT_AGE_DAYS } from '@/components/cac/cacValidation.ts';
import {
  buildInitialCompanyInfoValues,
  resolveSuggestedNatureSelection,
  shiftUtcYmd,
  validateCompanyInfoValues,
  type CompanyInfoFieldErrors,
  type CompanyInfoFieldKey,
  type CompanyInfoFormValues,
} from '@/components/cac/companyInfoHelpers.ts';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';

type CompanyInfoEditorProps = {
  application: CacApplication;
  natures: CacNaturesFile;
  categories: string[];
  initialValues: CompanyInfoFormValues;
  savingStep: boolean;
  onSaveCompanyInfo: ReturnType<typeof useCacStore.getState>['saveCompanyInfo'];
  onSaveWizardStep: ReturnType<typeof useCacStore.getState>['saveWizardStep'];
};

function CompanyInfoEditor({
  application,
  natures,
  categories,
  initialValues,
  savingStep,
  onSaveCompanyInfo,
  onSaveWizardStep,
}: CompanyInfoEditorProps) {
  const navigate = useNavigate();
  const [values, setValues] = useState<CompanyInfoFormValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<CompanyInfoFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [aiAssistOpen, setAiAssistOpen] = useState(false);
  const [aiDescription, setAiDescription] = useState('');
  const [aiAppliedHint, setAiAppliedHint] = useState<string | null>(null);
  const [localAiError, setLocalAiError] = useState<string | null>(null);
  const { suggest, isSuggesting, suggestError, clearSuggestError } = useSuggestCacCategory();

  const todayYmd = shiftUtcYmd(0);
  const minCommencementYmd = shiftUtcYmd(-MAX_COMMENCEMENT_AGE_DAYS);
  const specificOptions = values.natureCategory
    ? natures[values.natureCategory]?.specificNatureOfBusiness ?? []
    : [];
  const isPostPaymentEdit =
    application.status === 'awaiting_details' || application.status === 'queried';

  function clearFieldError(field: CompanyInfoFieldKey): void {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleCategoryChange(nextCategory: string): void {
    clearFieldError('natureCategory');
    clearFieldError('specificNature');
    setSubmitError(null);
    setAiAppliedHint(null);
    setValues((prev) => ({
      ...prev,
      natureCategory: nextCategory,
      specificNature: '',
    }));
  }

  function handleFieldChange(field: CompanyInfoFieldKey, nextValue: string): void {
    clearFieldError(field);
    if (field === 'streetNumber' || field === 'address') {
      clearFieldError('streetNumber');
      clearFieldError('address');
    }
    if (field === 'specificNature') {
      setAiAppliedHint(null);
    }
    setSubmitError(null);
    setValues((prev) => ({ ...prev, [field]: nextValue }));
  }

  function handleToggleAiAssist(): void {
    clearSuggestError();
    setLocalAiError(null);
    setAiAssistOpen((prev) => !prev);
  }

  function handleAiDescriptionChange(nextDescription: string): void {
    clearSuggestError();
    setLocalAiError(null);
    setAiDescription(nextDescription);
  }

  async function handleSuggestCategory(): Promise<void> {
    setLocalAiError(null);
    const suggestion = await suggest(aiDescription, application.proposedName);
    if (!suggestion) return;

    const resolved = resolveSuggestedNatureSelection(
      natures,
      suggestion.lineOfBusiness,
      suggestion.natureOfBusiness,
    );
    if (!resolved) {
      setLocalAiError('Could not match an exact CAC category. Please select manually below.');
      return;
    }

    clearFieldError('natureCategory');
    clearFieldError('specificNature');
    setSubmitError(null);
    setValues((prev) => ({
      ...prev,
      natureCategory: resolved.natureCategory,
      specificNature: resolved.specificNature,
    }));
    setAiAppliedHint('Suggested by AI — you can edit anytime');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmitError(null);

    const errors = validateCompanyInfoValues(values, natures);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstMsg = Object.values(errors).find((msg): msg is string => Boolean(msg));
      setSubmitError(firstMsg ?? 'Please review the highlighted fields before continuing.');
      return;
    }

    const cleanBusinessInfo = {
      email: values.email.trim(),
      phone: values.phone.trim(),
      state: values.state.trim(),
      city: values.city.trim(),
      streetNumber: values.streetNumber.trim() || undefined,
      address: values.address.trim(),
      commencementDate: values.commencementDate.trim(),
      natureCategory: values.natureCategory.trim(),
    };

    try {
      if (isPostPaymentEdit) {
        await onSaveWizardStep(application.id, { businessInfo: cleanBusinessInfo });
        navigate(`/cac/apply/${application.id}`);
        return;
      }

      await onSaveCompanyInfo(application.id, {
        entityType: values.entityType,
        natureCategory: values.natureCategory.trim(),
        specificNature: values.specificNature.trim(),
        businessInfo: cleanBusinessInfo,
      });
      navigate(`/cac/apply/${application.id}`);
    } catch (err: unknown) {
      setSubmitError(
        getErrorMessage(err, 'Could not save company information right now. Please try again.'),
      );
    }
  }

  const backHref = isPostPaymentEdit ? `/cac/apply/${application.id}` : '/cac/search';
  const backText = isPostPaymentEdit ? 'Back to form' : 'Back to business name';
  const submitLabel = isPostPaymentEdit
    ? 'Save & Return to Form'
    : 'Save & Continue to Form';

  return (
    <div className="type-brand mx-auto max-w-3xl">
      <CacDossierHeader
        currentStage={2}
        title="Company Information"
        subtitle="Select what your business does and where it operates."
        application={application}
        backTo={backHref}
        backLabel={backText}
      />

      {isPostPaymentEdit && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-primary-200 bg-primary-50/70 px-4 py-3 text-xs text-primary-900"
        >
          Your filing fee is already paid. Update any company details below and save to return to
          your registration form.
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-6 rounded-2xl border border-hairline bg-white p-5 sm:p-7"
      >
        <CacCompanyInfoFields
          proposedName={application.proposedName}
          values={values}
          errors={fieldErrors}
          categories={categories}
          specificOptions={specificOptions}
          minDateYmd={minCommencementYmd}
          maxDateYmd={todayYmd}
          ownershipLocked={isPostPaymentEdit}
          aiAssist={{
            open: aiAssistOpen,
            description: aiDescription,
            isSuggesting,
            error: suggestError || localAiError,
            appliedHint: aiAppliedHint,
            onToggleOpen: handleToggleAiAssist,
            onDescriptionChange: handleAiDescriptionChange,
            onSuggest: () => {
              void handleSuggestCategory();
            },
          }}
          onCategoryChange={handleCategoryChange}
          onFieldChange={handleFieldChange}
        />

        {submitError && (
          <div
            role="alert"
            data-testid="cac-info-submit-error"
            className="rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-xs font-medium text-danger-800"
          >
            {submitError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
          <Link
            to={backHref}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backText}</span>
          </Link>

          <Button
            type="submit"
            variant="primary"
            size="md"
            subscriptionExempt
            isLoading={savingStep}
            data-testid="cac-info-submit"
            className="min-h-[44px] rounded-full px-6 text-sm font-medium"
          >
            <span>{submitLabel}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </div>
  );
}

/**
 * Stage 2 of CAC registration: loads application + taxonomy cleanly and renders the Stage 2 form.
 */
export function CacCompanyInfo() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const activeApplication = useCacStore((s) => s.activeApplication);
  const detailLoading = useCacStore((s) => s.detailLoading);
  const detailError = useCacStore((s) => s.detailError);
  const savingStep = useCacStore((s) => s.savingStep);
  const fetchApplication = useCacStore((s) => s.fetchApplication);
  const saveCompanyInfo = useCacStore((s) => s.saveCompanyInfo);
  const saveWizardStep = useCacStore((s) => s.saveWizardStep);

  const {
    natures,
    categories,
    isLoading: naturesLoading,
    error: naturesError,
    retry: retryNatures,
  } = useCacNatures();

  useEffect(() => {
    if (!id) return;
    void fetchApplication(id);
  }, [id, fetchApplication]);

  const hasMatchingApp = Boolean(activeApplication && activeApplication.id === id);

  if (
    hasMatchingApp &&
    activeApplication &&
    (activeApplication.status === 'submitted' ||
      activeApplication.status === 'approved' ||
      activeApplication.status === 'rejected')
  ) {
    return <Navigate to={`/cac/track/${activeApplication.id}`} replace />;
  }

  if ((!hasMatchingApp && (detailLoading || activeApplication)) || naturesLoading) {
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
        message="This CAC application could not be found."
        onRetry={() => navigate('/cac/search')}
      />
    );
  }

  if (naturesError || !natures) {
    return (
      <div className="type-brand mx-auto max-w-3xl">
        <CacDossierHeader
          currentStage={2}
          title="Company Information"
          subtitle="Select what your business does and where it operates."
          application={activeApplication}
        />
        <div
          role="alert"
          data-testid="cac-natures-error"
          className="rounded-2xl border border-danger-200 bg-danger-50/70 p-6 text-center"
        >
          <p className="text-sm font-medium text-danger-900">
            {naturesError ?? 'Could not load CAC business categories.'}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="md"
            subscriptionExempt
            data-testid="cac-natures-retry"
            onClick={retryNatures}
            className="mt-4 min-h-[44px]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry loading categories</span>
          </Button>
        </div>
      </div>
    );
  }

  const preferredCategory = readSelectedLineOfBusinessCategory(activeApplication.id);
  const preferredSpecificNature = readSelectedSpecificNature(activeApplication.id);
  const initialValues = buildInitialCompanyInfoValues(
    activeApplication,
    natures,
    user,
    undefined,
    preferredCategory,
    preferredSpecificNature,
  );
  const editorKey = `${activeApplication.id}:${activeApplication.updatedAt}:${categories.length}`;

  return (
    <CompanyInfoEditor
      key={editorKey}
      application={activeApplication}
      natures={natures}
      categories={categories}
      initialValues={initialValues}
      savingStep={savingStep}
      onSaveCompanyInfo={saveCompanyInfo}
      onSaveWizardStep={saveWizardStep}
    />
  );
}

export default CacCompanyInfo;
