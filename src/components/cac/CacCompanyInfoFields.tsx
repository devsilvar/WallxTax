import Input from '@/components/ui/Input.tsx';

import { NIGERIAN_STATES } from './cacData.ts';
import { MAX_COMMENCEMENT_AGE_DAYS } from './cacValidation.ts';
import type {
  CompanyInfoFieldErrors,
  CompanyInfoFieldKey,
  CompanyInfoFormValues,
} from './companyInfoHelpers.ts';

type CacCompanyInfoFieldsProps = {
  proposedName: string;
  values: CompanyInfoFormValues;
  errors: CompanyInfoFieldErrors;
  categories: string[];
  specificOptions: ReadonlyArray<{ id: number; name: string }>;
  minDateYmd: string;
  maxDateYmd: string;
  onCategoryChange: (nextCategory: string) => void;
  onFieldChange: (field: CompanyInfoFieldKey, value: string) => void;
};

/**
 * Pure form-field grid for Stage 2 Company Information.
 */
export function CacCompanyInfoFields({
  proposedName,
  values,
  errors,
  categories,
  specificOptions,
  minDateYmd,
  maxDateYmd,
  onCategoryChange,
  onFieldChange,
}: CacCompanyInfoFieldsProps) {
  const hasCategory = Boolean(values.natureCategory.trim());
  const specificPlaceholder = hasCategory
    ? 'Select specific business activity'
    : 'Choose a category first';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-hairline bg-canvas/60 px-4 py-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
          Registered business name (read-only)
        </p>
        <p
          data-testid="cac-info-proposed-name"
          className="mt-1 font-heading text-sm font-semibold text-ink"
        >
          {proposedName}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="cac-nature-category"
            className="block text-sm font-medium text-gray-700"
          >
            Nature of business category
          </label>
          <select
            id="cac-nature-category"
            data-testid="cac-nature-category"
            value={values.natureCategory}
            aria-invalid={errors.natureCategory ? true : undefined}
            aria-describedby={errors.natureCategory ? 'cac-err-natureCategory' : undefined}
            onChange={(e) => onCategoryChange(e.target.value)}
            className={`min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
              errors.natureCategory ? 'border-danger-500' : 'border-gray-300'
            }`}
          >
            <option value="">Select a category</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.natureCategory && (
            <p id="cac-err-natureCategory" role="alert" className="text-sm text-danger-600">
              {errors.natureCategory}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label
            htmlFor="cac-specific-nature"
            className="block text-sm font-medium text-gray-700"
          >
            Specific nature of business
          </label>
          <select
            id="cac-specific-nature"
            data-testid="cac-specific-nature"
            disabled={!hasCategory}
            value={values.specificNature}
            aria-invalid={errors.specificNature ? true : undefined}
            aria-describedby={errors.specificNature ? 'cac-err-specificNature' : undefined}
            onChange={(e) => onFieldChange('specificNature', e.target.value)}
            className={`min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-ink-subtle ${
              errors.specificNature ? 'border-danger-500' : 'border-gray-300'
            }`}
          >
            <option value="">{specificPlaceholder}</option>
            {specificOptions.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
          {errors.specificNature && (
            <p id="cac-err-specificNature" role="alert" className="text-sm text-danger-600">
              {errors.specificNature}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="cac-company-email"
          label="Company Email"
          type="email"
          autoComplete="email"
          placeholder="hello@yourbusiness.ng"
          value={values.email}
          onChange={(e) => onFieldChange('email', e.target.value)}
          error={errors.email}
          required
        />
        <Input
          id="cac-company-phone"
          label="Company Phone"
          type="tel"
          autoComplete="tel"
          placeholder="08031234567"
          value={values.phone}
          onChange={(e) => onFieldChange('phone', e.target.value)}
          error={errors.phone}
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="cac-company-state"
            className="block text-sm font-medium text-gray-700"
          >
            Company State of Resident
          </label>
          <select
            id="cac-company-state"
            value={values.state}
            aria-invalid={errors.state ? true : undefined}
            aria-describedby={errors.state ? 'cac-err-state' : undefined}
            onChange={(e) => onFieldChange('state', e.target.value)}
            className={`min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
              errors.state ? 'border-danger-500' : 'border-gray-300'
            }`}
          >
            {NIGERIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {errors.state && (
            <p id="cac-err-state" role="alert" className="text-sm text-danger-600">
              {errors.state}
            </p>
          )}
        </div>

        <Input
          id="cac-company-city"
          label="Company City"
          autoComplete="address-level2"
          placeholder="Ikeja"
          value={values.city}
          onChange={(e) => onFieldChange('city', e.target.value)}
          error={errors.city}
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          id="cac-company-street-number"
          label="Company Street Number"
          placeholder="14"
          value={values.streetNumber}
          onChange={(e) => onFieldChange('streetNumber', e.target.value)}
          error={errors.streetNumber}
        />
        <div className="sm:col-span-2">
          <Input
            id="cac-company-street-address"
            label="Company Street Address"
            autoComplete="street-address"
            placeholder="Allen Avenue, Ikeja"
            value={values.address}
            onChange={(e) => onFieldChange('address', e.target.value)}
            error={errors.address}
            required
          />
        </div>
      </div>

      <div className="max-w-xs space-y-1">
        <Input
          id="cac-company-commencement"
          label="Business Commencement Date"
          type="date"
          min={minDateYmd}
          max={maxDateYmd}
          value={values.commencementDate}
          onChange={(e) => onFieldChange('commencementDate', e.target.value)}
          error={errors.commencementDate}
          required
        />
        <p className="text-[11px] text-ink-subtle">
          Today or up to {MAX_COMMENCEMENT_AGE_DAYS} days ago
        </p>
      </div>
    </div>
  );
}
