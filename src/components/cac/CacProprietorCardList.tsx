import { Lock, Plus, Trash2 } from 'lucide-react';

import Input from '@/components/ui/Input.tsx';
import type { CacProprietorInfo } from '@/types/index.ts';

import { NIGERIAN_STATES } from './cacData.ts';
import { getFieldDomId } from './cacValidation.ts';
import { MAX_PROPRIETORS, MIN_PARTNERSHIP_PROPRIETORS } from './proprietorHelpers.ts';

type CacProprietorCardListProps = {
  proprietors: CacProprietorInfo[];
  isPartnership: boolean;
  todayYmd: string;
  fieldErrors: Record<string, string>;
  sameAsBusiness: boolean;
  showFormerNamesByIndex: Record<number, boolean>;
  onUpdateProprietor: (index: number, patch: Partial<CacProprietorInfo>, clearedFields: string[]) => void;
  onAddPartner: () => void;
  onRemovePartner: (index: number) => void;
  onToggleFormerNames: (index: number, show: boolean) => void;
  onCopyBusinessContact: (checked: boolean) => void;
};

type SingleProprietorCardProps = {
  index: number;
  total: number;
  isPartnership: boolean;
  proprietor: CacProprietorInfo;
  todayYmd: string;
  fieldErrors: Record<string, string>;
  sameAsBusiness: boolean;
  showFormerNames: boolean;
  onUpdate: (patch: Partial<CacProprietorInfo>, clearedFields: string[]) => void;
  onRemove: () => void;
  onToggleFormerNames: (show: boolean) => void;
  onCopyBusinessContact: (checked: boolean) => void;
};

function SingleProprietorCard({
  index,
  total,
  isPartnership,
  proprietor,
  todayYmd,
  fieldErrors,
  sameAsBusiness,
  showFormerNames,
  onUpdate,
  onRemove,
  onToggleFormerNames,
  onCopyBusinessContact,
}: SingleProprietorCardProps) {
  const prefix = `proprietors.${index}`;
  const stateError = fieldErrors[`${prefix}.state`];
  const stateErrId = `prop-${index}-state-error`;
  const surnameError = fieldErrors[`${prefix}.surname`] ?? fieldErrors[`${prefix}.fullName`];
  const cardHeading = isPartnership ? `Partner ${index + 1}` : 'Business owner details';

  return (
    <div
      data-testid={`cac-proprietor-card-${index}`}
      className={
        isPartnership
          ? 'space-y-5 rounded-xl border border-hairline bg-canvas/30 p-4 sm:p-5'
          : 'space-y-5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-base font-semibold text-ink">
              {cardHeading}
            </h2>
            {isPartnership && index === 0 && (
              <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-medium text-primary-700">
                Primary contact
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Must match the NIN slip {index === 0 ? 'uploaded in the next step' : 'and official records'}.
          </p>
        </div>

        {isPartnership && (
          <button
            type="button"
            disabled={total <= MIN_PARTNERSHIP_PROPRIETORS}
            data-testid={`cac-remove-partner-${index}`}
            onClick={onRemove}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-danger-700 transition-colors hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        )}
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold text-ink">Legal identity</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            id={getFieldDomId(`${prefix}.surname`)}
            label="Surname"
            autoComplete="family-name"
            value={proprietor.surname ?? ''}
            onChange={(e) => onUpdate({ surname: e.target.value }, ['surname', 'fullName'])}
            error={surnameError}
            placeholder="Okafor"
            required
          />
          <Input
            id={getFieldDomId(`${prefix}.firstName`)}
            label="First name"
            autoComplete="given-name"
            value={proprietor.firstName ?? ''}
            onChange={(e) => onUpdate({ firstName: e.target.value }, ['firstName', 'fullName'])}
            error={fieldErrors[`${prefix}.firstName`]}
            placeholder="Adaeze"
            required
          />
          <Input
            id={getFieldDomId(`${prefix}.otherNames`)}
            label="Other names (optional)"
            autoComplete="additional-name"
            value={proprietor.otherNames ?? ''}
            onChange={(e) => onUpdate({ otherNames: e.target.value }, ['otherNames', 'fullName'])}
            placeholder="Babatunde"
          />
        </div>

        {showFormerNames ? (
          <div className="space-y-1.5">
            <Input
              id={getFieldDomId(`${prefix}.formerNames`)}
              label="Former Names"
              value={proprietor.formerNames ?? ''}
              onChange={(e) => onUpdate({ formerNames: e.target.value }, ['formerNames'])}
              placeholder="Any names you have used before"
            />
            <button
              type="button"
              onClick={() => {
                onToggleFormerNames(false);
                onUpdate({ formerNames: '' }, ['formerNames']);
              }}
              className="min-h-[44px] rounded px-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Remove former names
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onToggleFormerNames(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-full border border-dashed border-gray-300 px-4 text-xs font-medium text-ink-muted transition-colors hover:border-primary-300 hover:bg-primary-50/60 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>I have former names to declare (optional)</span>
          </button>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor={getFieldDomId(`${prefix}.sex`)}
              className="block text-sm font-medium text-gray-700"
            >
              Gender
            </label>
            <select
              id={getFieldDomId(`${prefix}.sex`)}
              value={proprietor.sex}
              onChange={(e) =>
                onUpdate({ sex: e.target.value === 'female' ? 'female' : 'male' }, ['sex'])
              }
              className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>

          <Input
            id={getFieldDomId(`${prefix}.dateOfBirth`)}
            label="Date of Birth"
            type="date"
            autoComplete="bday"
            max={todayYmd}
            value={proprietor.dateOfBirth}
            onChange={(e) => onUpdate({ dateOfBirth: e.target.value }, ['dateOfBirth'])}
            error={fieldErrors[`${prefix}.dateOfBirth`]}
            required
          />

          <Input
            id={getFieldDomId(`${prefix}.nationality`)}
            label="Nationality"
            value={proprietor.nationality}
            onChange={(e) => onUpdate({ nationality: e.target.value }, ['nationality'])}
            error={fieldErrors[`${prefix}.nationality`]}
            required
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-ink">Contact &amp; home address</p>
          {index === 0 && (
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-2 text-xs font-medium text-primary-700 hover:bg-primary-50">
              <input
                type="checkbox"
                checked={sameAsBusiness}
                onChange={(e) => onCopyBusinessContact(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span>Same details as my business</span>
            </label>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id={getFieldDomId(`${prefix}.email`)}
            label="Owner email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={proprietor.email}
            onChange={(e) => onUpdate({ email: e.target.value }, ['email'])}
            error={fieldErrors[`${prefix}.email`]}
            required
          />
          <Input
            id={getFieldDomId(`${prefix}.phone`)}
            label="Owner phone"
            type="tel"
            autoComplete="tel"
            placeholder="08031234567"
            value={proprietor.phone}
            onChange={(e) => onUpdate({ phone: e.target.value }, ['phone'])}
            error={fieldErrors[`${prefix}.phone`]}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor={getFieldDomId(`${prefix}.state`)}
              className="block text-sm font-medium text-gray-700"
            >
              Residential State
            </label>
            <select
              id={getFieldDomId(`${prefix}.state`)}
              value={proprietor.state}
              aria-invalid={stateError ? true : undefined}
              aria-describedby={stateError ? stateErrId : undefined}
              onChange={(e) => onUpdate({ state: e.target.value }, ['state'])}
              className={`min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
                stateError ? 'border-danger-500' : 'border-gray-300'
              }`}
            >
              {NIGERIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            {stateError && (
              <p id={stateErrId} role="alert" className="text-sm text-danger-600">
                {stateError}
              </p>
            )}
          </div>

          <Input
            id={getFieldDomId(`${prefix}.lga`)}
            label="Local Government Area (LGA)"
            placeholder="Eti-Osa"
            value={proprietor.lga ?? ''}
            onChange={(e) => onUpdate({ lga: e.target.value }, ['lga'])}
            error={fieldErrors[`${prefix}.lga`]}
            required
          />

          <Input
            id={getFieldDomId(`${prefix}.city`)}
            label="Residential City"
            autoComplete="address-level2"
            placeholder="Surulere"
            value={proprietor.city}
            onChange={(e) => onUpdate({ city: e.target.value }, ['city'])}
            error={fieldErrors[`${prefix}.city`]}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            id={getFieldDomId(`${prefix}.streetNumber`)}
            label="Home street number"
            placeholder="22"
            value={proprietor.streetNumber ?? ''}
            onChange={(e) =>
              onUpdate({ streetNumber: e.target.value }, ['streetNumber', 'address'])
            }
            error={fieldErrors[`${prefix}.streetNumber`]}
            required
          />
          <div className="sm:col-span-2">
            <Input
              id={getFieldDomId(`${prefix}.address`)}
              label="Home street address"
              autoComplete="street-address"
              value={proprietor.address}
              onChange={(e) => onUpdate({ address: e.target.value }, ['address', 'streetNumber'])}
              error={fieldErrors[`${prefix}.address`]}
              placeholder="Bode Thomas Street, Surulere"
              required
            />
          </div>
        </div>

        <Input
          id={getFieldDomId(`${prefix}.occupation`)}
          label="Occupation"
          value={proprietor.occupation}
          onChange={(e) => onUpdate({ occupation: e.target.value }, ['occupation'])}
          error={fieldErrors[`${prefix}.occupation`]}
          placeholder="Entrepreneur"
          required
        />
      </div>

      <div className="space-y-3 rounded-xl border border-hairline bg-canvas p-4">
        <p className="text-xs font-semibold text-ink">National Identity Number (NIN)</p>
        <div className="max-w-xs">
          <Input
            id={getFieldDomId(`${prefix}.idNumberLast4`)}
            label="NIN (11 digits)"
            inputMode="numeric"
            value={proprietor.idNumberLast4}
            maxLength={11}
            onChange={(e) =>
              onUpdate(
                { idNumberLast4: e.target.value.replace(/\D/g, '').slice(0, 11) },
                ['idNumberLast4'],
              )
            }
            error={fieldErrors[`${prefix}.idNumberLast4`]}
            placeholder="11 digits e.g. 12345678901"
            required
          />
        </div>
        <p className="flex items-center gap-1.5 text-[11.5px] text-ink-subtle">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Your full 11-digit NIN is saved securely alongside your encrypted NIN slip upload.
          </span>
        </p>
      </div>
    </div>
  );
}

/**
 * Renders 1 proprietor card (Sole Proprietorship) or 2-5 partner cards (Partnership).
 */
export function CacProprietorCardList({
  proprietors,
  isPartnership,
  todayYmd,
  fieldErrors,
  sameAsBusiness,
  showFormerNamesByIndex,
  onUpdateProprietor,
  onAddPartner,
  onRemovePartner,
  onToggleFormerNames,
  onCopyBusinessContact,
}: CacProprietorCardListProps) {
  return (
    <div className="space-y-5">
      {proprietors.map((prop, index) => (
        <SingleProprietorCard
          key={index}
          index={index}
          total={proprietors.length}
          isPartnership={isPartnership}
          proprietor={prop}
          todayYmd={todayYmd}
          fieldErrors={fieldErrors}
          sameAsBusiness={index === 0 ? sameAsBusiness : false}
          showFormerNames={Boolean(showFormerNamesByIndex[index] || prop.formerNames)}
          onUpdate={(patch, cleared) => onUpdateProprietor(index, patch, cleared)}
          onRemove={() => onRemovePartner(index)}
          onToggleFormerNames={(show) => onToggleFormerNames(index, show)}
          onCopyBusinessContact={onCopyBusinessContact}
        />
      ))}

      {isPartnership && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {proprietors.length < MAX_PROPRIETORS ? (
            <button
              type="button"
              data-testid="cac-add-partner-btn"
              onClick={onAddPartner}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary-300 bg-primary-50/70 px-4 text-xs font-semibold text-primary-800 transition-colors hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Add Partner ({proprietors.length}/{MAX_PROPRIETORS})
              </span>
            </button>
          ) : (
            <p className="text-xs text-ink-muted">
              Maximum of {MAX_PROPRIETORS} partners reached.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
