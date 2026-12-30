import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

import CacDossierHeader from '@/components/cac/CacDossierHeader.tsx';
import { CacNameOptionsCard } from '@/components/cac/CacNameOptionsCard.tsx';
import { CacNameTipsCard } from '@/components/cac/CacNameTipsCard.tsx';
import { CAC_NAME_GUIDE_RULES } from '@/components/cac/cacData.ts';
import {
  hasQualifier,
  validateNoDuplicateNames,
  validateProposedBusinessName,
  validateQualifierPresence,
} from '@/components/cac/cacValidation.ts';
import Button from '@/components/ui/Button.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { getDefaultCacFeeNgn, useCacStore } from '@/stores/cac.store.ts';
import type { CacSearchResult } from '@/types/index.ts';

const UNIQUE_CONFIRM_DELAY_MS = 250;

function buildConflictMessage(result: CacSearchResult): string {
  const conflictingMatch = result.matches?.[0]?.name;
  const suggested = result.suggestions?.[0];
  const matchSuffix = conflictingMatch ? ` (${conflictingMatch})` : '';
  const suggestionSuffix = suggested ? ` Try another name such as "${suggested}".` : '';
  return `This business name is unavailable or conflicts with an existing registration${matchSuffix}. Please change your first choice to continue.${suggestionSuffix}`;
}

/**
 * Stage 1 of CAC registration: collects 2-3 unique preferred business names,
 * runs submit-time CAC availability screening, and navigates to Company Info.
 */
export default function CacNameSearch() {
  const navigate = useNavigate();

  const config = useCacStore((s) => s.config);
  const createApplication = useCacStore((s) => s.createApplication);
  const searchName = useCacStore((s) => s.searchName);
  const clearSearch = useCacStore((s) => s.clearSearch);
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);

  const [names, setNames] = useState<[string, string, string]>(['', '', '']);
  const [formError, setFormError] = useState<string | null>(null);
  const [availabilitySuccess, setAvailabilitySuccess] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  const isMountedRef = useRef(true);
  const navTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  const feeAmount = config?.feeAmount ?? getDefaultCacFeeNgn();
  const filledNames = names.map((n) => n.trim()).filter(Boolean);
  const duplicateErrors = validateNoDuplicateNames(names);
  const anyNameHasQualifier = filledNames.some((n) => hasQualifier(n));

  function setNameAt(index: number, value: string): void {
    setNames((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
    setFormError(null);
    setAvailabilitySuccess(null);
    if (index === 0) {
      clearSearch();
    }
  }

  async function handleRegisterSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (registering) return;

    setFormError(null);
    setAvailabilitySuccess(null);

    if (filledNames.length < 2) {
      setFormError('Enter at least 2 business name options to continue.');
      return;
    }
    if (Object.keys(duplicateErrors).length > 0) {
      setFormError(
        'Each business name option must be unique. Change the duplicate name before continuing.',
      );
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

    setRegistering(true);
    try {
      let availabilityResult: CacSearchResult | null = null;
      try {
        availabilityResult = await searchName(filledNames[0]);
      } catch {
        // Availability check errors remain non-blocking so users can continue.
      }

      if (!isMountedRef.current) return;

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
        setFormError(buildConflictMessage(availabilityResult));
        return;
      }

      const isConfirmedUnique = Boolean(
        availabilityResult &&
          !availabilityResult.degraded &&
          availabilityResult.verdict === 'available',
      );
      if (isConfirmedUnique) {
        setAvailabilitySuccess('Name is unique — you can continue');
      }

      const checkout = await createApplication({
        proposedName: filledNames[0],
        alternateName: filledNames[1] || undefined,
        alternateName2: filledNames[2] || undefined,
        businessId: activeBusiness?.id ?? null,
      });

      if (!isMountedRef.current) return;

      if (isConfirmedUnique) {
        await new Promise<void>((resolve) => {
          navTimerRef.current = window.setTimeout(resolve, UNIQUE_CONFIRM_DELAY_MS);
        });
        if (!isMountedRef.current) return;
      }

      navigate(`/cac/info/${checkout.application.id}`);
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      setAvailabilitySuccess(null);
      setFormError(
        getErrorMessage(err, 'Could not register this name right now. Please try again.'),
      );
    } finally {
      if (isMountedRef.current) {
        setRegistering(false);
      }
    }
  }

  return (
    <div className="type-brand space-y-6">
      <CacDossierHeader
        currentStage={1}
        title="Register Your Business Name"
        subtitle="Enter up to 3 preferred business name options and click Continue Registration."
      />

      <form
        noValidate
        onSubmit={(e) => void handleRegisterSubmit(e)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
      >
        <div className="space-y-5 lg:col-span-5">
          <CacNameTipsCard rules={CAC_NAME_GUIDE_RULES} />
        </div>

        <div className="space-y-5 lg:col-span-7">
          <CacNameOptionsCard
            names={names}
            filledNamesCount={filledNames.length}
            anyNameHasQualifier={anyNameHasQualifier}
            duplicateErrors={duplicateErrors}
            onNameChange={setNameAt}
          />

          <section
            aria-label="Continue registration"
            className="space-y-4 rounded-2xl border border-[#e3dfd4] bg-[#fdfcf9] p-5 sm:p-6"
          >
            <p data-testid="cac-payment-copy" className="text-sm font-medium text-ink">
              Registration costs &#8358;{feeAmount.toLocaleString('en-NG')}. You&apos;ll pay before we submit to CAC.
            </p>

            {availabilitySuccess && (
              <div
                role="status"
                data-testid="cac-availability-success"
                className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{availabilitySuccess}</span>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                data-testid="cac-search-error"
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
