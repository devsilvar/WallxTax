import Input from '@/components/ui/Input.tsx';

import {
  CacAiCategoryAssist,
  type CacAiAssistState,
} from './CacAiCategoryAssist.tsx';
import { NIGERIAN_STATES } from './cacData.ts';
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
  ownershipLocked?: boolean;
  aiAssist?: CacAiAssistState;
  onCategoryChange: (nextCategory: string) => void;
  onFieldChange: (field: CompanyInfoFieldKey, value: string) => void;
};

const OWNERSHIP_OPTIONS: ReadonlyArray<{
value: 'sole_proprietorship' | 'partnership';
label: string;
description: string;
testId: string;
}> = [
{
value: 'sole_proprietorship',
label: 'Sole Proprietorship',
description: 'One owner — fill personal details for 1 person.',
testId: 'cac-ownership-sole',
},
{
value: 'partnership',
label: 'Partnership',
description: 'Two or more owners — fill personal details for each partner.',
testId: 'cac-ownership-partnership',
},
];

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
  ownershipLocked = false,
  aiAssist,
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

<fieldset disabled={ownershipLocked} className="space-y-2">
<legend className="text-sm font-medium text-gray-700">
Type of ownership
</legend>
<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
{OWNERSHIP_OPTIONS.map((option) => {
const selected = values.entityType === option.value;
return (
<label
key={option.value}
className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors focus-within:ring-2 focus-within:ring-primary-500 ${
selected
? 'border-primary-600 bg-primary-50/60'
: 'border-gray-300 bg-white hover:border-gray-400'
} ${ownershipLocked ? 'cursor-not-allowed opacity-70' : ''}`}
>
<input
type="radio"
name="entityType"
value={option.value}
checked={selected}
data-testid={option.testId}
onChange={() => onFieldChange('entityType', option.value)}
className="mt-0.5 h-4 w-4 shrink-0 border-gray-300 text-primary-600 focus:ring-primary-500"
/>
<span className="min-w-0">
<span className="block text-sm font-medium text-ink">
{option.label}
</span>
<span className="mt-0.5 block text-xs text-ink-muted">
{option.description}
</span>
</span>
</label>
);
})}
</div>
{ownershipLocked && (
<p className="text-[11px] text-ink-subtle">
Ownership type is locked once payment is confirmed.
</p>
)}
{errors.entityType && (
<p role="alert" className="text-sm text-danger-600">
{errors.entityType}
</p>
)}
</fieldset>

<div className="space-y-3">
{aiAssist && <CacAiCategoryAssist assist={aiAssist} />}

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
<option key={item.id} value={item.name.trim()}>
{item.name.trim()}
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
</div>

<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
<Input
id="cac-company-email"
label="Company Email"
type="email"
autoComplete="email"
placeholder="hello@yourbusiness.ng"
value={values.email}
error={errors.email}
onChange={(e) => onFieldChange('email', e.target.value)}
/>
<Input
id="cac-company-phone"
label="Phone Number"
type="tel"
autoComplete="tel"
placeholder="08012345678"
value={values.phone}
error={errors.phone}
onChange={(e) => onFieldChange('phone', e.target.value)}
/>
</div>

<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
<div className="space-y-1">
<label htmlFor="cac-state" className="block text-sm font-medium text-gray-700">
State
</label>
<select
id="cac-state"
data-testid="cac-state"
value={values.state}
aria-invalid={errors.state ? true : undefined}
aria-describedby={errors.state ? 'cac-err-state' : undefined}
onChange={(e) => onFieldChange('state', e.target.value)}
className={`min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
errors.state ? 'border-danger-500' : 'border-gray-300'
}`}
>
<option value="">Select state</option>
{NIGERIAN_STATES.map((s) => (
<option key={s} value={s}>{s}</option>
))}
</select>
{errors.state && (
<p id="cac-err-state" role="alert" className="text-sm text-danger-600">{errors.state}</p>
)}
</div>
<Input
id="cac-city"
label="City / Town / LGA"
type="text"
placeholder="e.g. Ikeja"
value={values.city}
error={errors.city}
onChange={(e) => onFieldChange('city', e.target.value)}
/>
</div>

<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
<Input
id="cac-street-number"
label="Street Number"
type="text"
placeholder="e.g. 12"
value={values.streetNumber}
error={errors.streetNumber}
onChange={(e) => onFieldChange('streetNumber', e.target.value)}
/>
<div className="sm:col-span-2">
<Input
id="cac-address"
label="Street Address"
type="text"
placeholder="e.g. Marina Street"
value={values.address}
error={errors.address}
onChange={(e) => onFieldChange('address', e.target.value)}
/>
</div>
</div>

<Input
id="cac-commencement-date"
label="Commencement Date"
type="date"
min={minDateYmd}
max={maxDateYmd}
value={values.commencementDate}
error={errors.commencementDate}
onChange={(e) => onFieldChange('commencementDate', e.target.value)}
/>
</div>
);
}