import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

import Button from '@/components/ui/Button.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { useCacNatures } from '@/hooks/useCacNatures.ts';
import { useSuggestCacCategory } from '@/hooks/useSuggestCacCategory.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useCacStore } from '@/stores/cac.store.ts';
import { CacAvailabilityStudio } from '@/components/cac/CacAvailabilityStudio.tsx';
import { CacNameOptionsCard } from '@/components/cac/CacNameOptionsCard.tsx';
import { CacNameTipsCard } from '@/components/cac/CacNameTipsCard.tsx';
import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import {
  CAC_NAME_GUIDE_RULES,
  buildFallbackNaturesFromCatalog,
  getSpecificNaturesForCategory,
  saveSelectedLineOfBusinessCategory,
  saveSelectedSpecificNature,
} from '@/components/cac/cacData.ts';
import {
  hasQualifier,
  validateProposedBusinessName,
  validateQualifierPresence,
} from '@/components/cac/cacValidation.ts';
import type { CacSearchResult } from '@/types/index.ts';

const FALLBACK_NATURES = buildFallbackNaturesFromCatalog();

function toTitleCaseIfAllCaps(value: string): string {
  const trimmed = value.trim();
  const letters = trimmed.replace(/[^A-Za-z]/g, '');
  if (letters.length < 3 || letters !== letters.toUpperCase()) {
    return trimmed;
  }
  return trimmed
    .toLowerCase()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

/**
 * Stage 1 of CAC registration: collect 1-3 preferred business names, run an optional live
 * line-of-business availability check, and proceed straight to Company & Ownership Info.
 */
export default function CacNameSearch() {
  const navigate = useNavigate();

  const config = useCacStore((s) => s.config);
  const createApplication = useCacStore((s) => s.createApplication);
  const searchResult = useCacStore((s) => s.searchResult);
  const searchLoading = useCacStore((s) => s.searchLoading);
  const searchError = useCacStore((s) => s.searchError);
  const searchName = useCacStore((s) => s.searchName);
  const clearSearch = useCacStore((s) => s.clearSearch);
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);

  const [names, setNames] = useState<[string, string, string]>(['', '', '']);
  const [description, setDescription] = useState('');
  const [lineOfBusiness, setLineOfBusiness] = useState('');
  const [specificNature, setSpecificNature] = useState('');
  const [aiAppliedHint, setAiAppliedHint] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);
  const checkedTupleRef = useRef<string | null>(null);

  const { natures: loadedNatures, isLoading: naturesLoading } = useCacNatures();
  const { suggest, isSuggesting, suggestError, clearSuggestError } = useSuggestCacCategory();

  const effectiveNatures = loadedNatures ?? FALLBACK_NATURES;
  const categoryOptions = Array.from(
    new Set([
      ...Object.keys(effectiveNatures),
      ...(lineOfBusiness.trim() ? [lineOfBusiness.trim()] : []),
    ]),
  ).sort((a, b) => a.localeCompare(b));
  const specificNatureOptions = lineOfBusiness.trim()
    ? Array.from(
        new Set([
          ...getSpecificNaturesForCategory(effectiveNatures, lineOfBusiness.trim()),
          ...(specificNature.trim() ? [specificNature.trim()] : []),
        ]),
      ).sort((a, b) => a.localeCompare(b))
    : [];

  const feeAmount = config?.feeAmount ?? 35000;
  const filledNames = names.map((n) => n.trim()).filter(Boolean);
  const anyNameHasQualifier = filledNames.some((n) => hasQualifier(n));

  function setNameAt(index: number, value: string): void {
    setNames((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
    if (index === 0) {
      clearSearch();
      checkedTupleRef.current = null;
      setFormError(null);
    }
  }

  function handleLineOfBusinessChange(value: string): void {
    setLineOfBusiness(value);
    setSpecificNature('');
    setAiAppliedHint(null);
    clearSuggestError();
    clearSearch();
    checkedTupleRef.current = null;
  }

  function handleSpecificNatureChange(value: string): void {
    setSpecificNature(value);
    setAiAppliedHint(null);
    clearSuggestError();
    clearSearch();
    checkedTupleRef.current = null;
  }

  async function handleSuggestCategory(): Promise<void> {
    const suggested = await suggest(description, names[0] || undefined);
    if (!suggested) return;

    const matchedCategory =
      categoryOptions.find(
        (cat) => cat.toLowerCase() === suggested.lineOfBusiness.trim().toLowerCase(),
      ) || suggested.lineOfBusiness.trim();
    const catNatures = getSpecificNaturesForCategory(effectiveNatures, matchedCategory);
    const matchedNature =
      catNatures.find(
        (item) => item.toLowerCase() === suggested.natureOfBusiness.trim().toLowerCase(),
      ) || suggested.natureOfBusiness.trim();

    setLineOfBusiness(matchedCategory);
    setSpecificNature(matchedNature);
    setAiAppliedHint('Suggested by AI — you can edit anytime');
    clearSearch();
    checkedTupleRef.current = null;
  }

  function handleUseSuggestion(suggestion: string): void {
    const formatted = toTitleCaseIfAllCaps(suggestion);
    setNameAt(0, formatted);
    setFormError(null);
  }

  async function handleRegisterSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setFormError(null);

    if (filledNames.length < 2) {
      setFormError('Enter at least 2 business name options to continue.');
      return;
    }
    for (const name of filledNames) {
      const nameErr = validateProposedBusinessName(name);
      if (nameErr) {
        setFormError(nameErr.message);
        return;
      }
    }
    const qualifierErr = validateQualifierPresence(filledNames);
    if (qualifierErr) {
      setFormError(qualifierErr.message);
      return;
    }

    const trimmedLine = lineOfBusiness.trim();
    const trimmedNature = specificNature.trim();
    const tupleKey = `${filledNames[0].toLowerCase()}|${trimmedLine}|${trimmedNature}`;

    setRegistering(true);
    try {
      if (checkedTupleRef.current !== tupleKey) {
        let availabilityResult: CacSearchResult | null = null;
        try {
          availabilityResult = await searchName(
            filledNames[0],
            trimmedLine || undefined,
            trimmedNature || undefined,
          );
        } catch {
          // Live availability check errors remain non-blocking so users can continue.
        }
        checkedTupleRef.current = tupleKey;

        const blocker = availabilityResult?.complianceIssues?.find(
          (issue) => issue.severity === 'blocker',
        );
        if (blocker) {
          setFormError(blocker.message);
          return;
        }
        if (
          availabilityResult &&
          !availabilityResult.degraded &&
          (availabilityResult.verdict === 'unavailable' ||
            availabilityResult.verdict === 'caution')
        ) {
          setFormError(
            'Availability check flagged a possible conflict. Pick an alternative suggestion or click Continue Registration again to proceed anyway.',
          );
          return;
        }
      }

      const checkout = await createApplication({
        proposedName: filledNames[0],
        alternateName: filledNames[1] || undefined,
        alternateName2: filledNames[2] || undefined,
        businessId: activeBusiness?.id ?? null,
      });
      if (trimmedLine) {
        saveSelectedLineOfBusinessCategory(checkout.application.id, trimmedLine);
      }
      if (trimmedNature) {
        saveSelectedSpecificNature(checkout.application.id, trimmedNature);
      }
      navigate(`/cac/info/${checkout.application.id}`);
    } catch (err: unknown) {
      setFormError(
        getErrorMessage(err, 'Could not register this name right now. Please try again.'),
      );
    } finally {
      setRegistering(false);
    }
  }

  return (
    <div className="type-brand space-y-6">
      <CacDossierHeader
        currentStage={1}
        title="Register Your Business Name"
        subtitle="Enter up to 3 name options, describe your business or pick its CAC category, and click Continue Registration."
      />

      <form
        noValidate
        onSubmit={(e) => void handleRegisterSubmit(e)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
      >
        <div className="space-y-5 lg:col-span-6">
          <CacNameTipsCard rules={CAC_NAME_GUIDE_RULES} />
          <CacNameOptionsCard
            names={names}
            filledNamesCount={filledNames.length}
            anyNameHasQualifier={anyNameHasQualifier}
            onNameChange={setNameAt}
          />
        </div>

        <div className="space-y-5 lg:col-span-6">
          <CacAvailabilityStudio
            firstChoiceName={names[0]}
            description={description}
            onDescriptionChange={(val) => {
              setDescription(val);
              clearSuggestError();
            }}
            lineOfBusiness={lineOfBusiness}
            onLineOfBusinessChange={handleLineOfBusinessChange}
            specificNature={specificNature}
            onSpecificNatureChange={handleSpecificNatureChange}
            categoryOptions={categoryOptions}
            specificNatureOptions={specificNatureOptions}
            naturesLoading={naturesLoading}
            onSuggestCategory={handleSuggestCategory}
            isSuggesting={isSuggesting}
            suggestError={suggestError}
            aiAppliedHint={aiAppliedHint}
            searchResult={searchResult}
            searchLoading={searchLoading}
            searchError={searchError}
            onUseSuggestion={handleUseSuggestion}
          />

          <section
            aria-label="Continue registration"
            className="space-y-4 rounded-2xl border border-[#e3dfd4] bg-[#fdfcf9] p-5 sm:p-6"
          >
            <p
              data-testid="cac-payment-copy"
              className="text-sm font-medium text-ink"
            >
              Registration costs &#8358;{feeAmount.toLocaleString('en-NG')}. You&apos;ll pay before we submit to CAC.
            </p>

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-xs font-medium text-danger-800"
              >
                {formError}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              subscriptionExempt
              isLoading={registering}
              data-testid="cac-search-submit"
              className="min-h-[46px] w-full rounded-full text-sm font-semibold"
            >
              <span>
                {registering ? 'Checking & continuing…' : 'Continue Registration'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </section>
        </div>
      </form>
    </div>
  );
}
