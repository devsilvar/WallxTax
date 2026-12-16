import { Trash2 } from 'lucide-react';

import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import {
  getCategoryBySlug,
  getCategoryLabel,
} from '@/stores/marketplace-categories.store.ts';
import type {
  AttributeDefinition,
  MarketplaceCategory,
  MarketplaceCategoryItem,
} from '@/types/index.ts';

const SELECT_OPTION_LABELS: Record<string, Record<string, string>> = {
  gender: {
    men: 'Men',
    women: 'Women',
    unisex: 'Unisex',
    kids: 'Kids',
  },
  deliveryFormat: {
    remote: 'Online / Remote Delivery',
    in_person: 'In-Person / On-Site Visit',
    hybrid: 'Hybrid',
  },
};

function getSelectOptionLabel(fieldKey: string, optionValue: string): string {
  return SELECT_OPTION_LABELS[fieldKey]?.[optionValue] ?? optionValue;
}

type DefinitionFieldInputProps = {
  definition: AttributeDefinition;
  value: unknown;
  onChange: (nextVal: string | number | boolean | undefined) => void;
};

function DefinitionFieldInput({
  definition,
  value,
  onChange,
}: DefinitionFieldInputProps) {
  const inputId = `product-attr-${definition.key}`;
  const labelNode = (
    <label
      htmlFor={inputId}
      className='block text-xs font-medium text-gray-700 mb-1'
    >
      {definition.label}{' '}
      {definition.required && <span className='text-red-500'>*</span>}
    </label>
  );

  if (definition.type === 'select') {
    const options = definition.options ?? [];
    const fallbackValue =
      definition.defaultValue !== undefined
        ? String(definition.defaultValue)
        : '';
    const currentValue =
      value !== undefined && value !== null && String(value) !== ''
        ? String(value)
        : fallbackValue;
    const hasCustomSavedValue =
      currentValue !== '' && !options.includes(currentValue);

    return (
      <div>
        {labelNode}
        <select
          id={inputId}
          value={currentValue}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next === '' ? undefined : next);
          }}
          className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500'
        >
          {definition.defaultValue === undefined && (
            <option value=''>Select {definition.label}...</option>
          )}
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {getSelectOptionLabel(definition.key, opt)}
            </option>
          ))}
          {hasCustomSavedValue && (
            <option value={currentValue}>{currentValue}</option>
          )}
        </select>
      </div>
    );
  }

  if (definition.type === 'boolean') {
    const checked = Boolean(value);
    return (
      <div className='flex flex-col justify-end'>
        <span className='block text-xs font-medium text-gray-700 mb-1'>
          {definition.label}
        </span>
        <label
          htmlFor={inputId}
          className='flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 cursor-pointer bg-white'
        >
          <input
            id={inputId}
            type='checkbox'
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className='w-4 h-4 text-purple-600 rounded focus:ring-purple-500'
          />
          <span>{checked ? 'Yes' : 'No'}</span>
        </label>
      </div>
    );
  }

  if (definition.type === 'number') {
    const disallowNegative = definition.min === undefined || definition.min >= 0;
    return (
      <div>
        {labelNode}
        <Input
          id={inputId}
          type='number'
          min={definition.min}
          max={definition.max}
          step={definition.integer ? '1' : 'any'}
          placeholder={definition.placeholder}
          value={
            value === undefined || value === null ? '' : String(value)
          }
          onKeyDown={(e) => {
            if (e.key === 'e' || e.key === 'E' || e.key === '+') {
              e.preventDefault();
            }
            if (disallowNegative && e.key === '-') {
              e.preventDefault();
            }
            if (definition.integer && e.key === '.') {
              e.preventDefault();
            }
          }}
          onChange={(e) => {
            const raw = e.target.value.trim();
            if (raw === '') {
              // Deleting optional numeric attributes preserves unset semantics
              onChange(undefined);
              return;
            }
            const parsed = Number(raw);
            if (!Number.isFinite(parsed)) {
              return;
            }
            if (disallowNegative && parsed < 0) {
              return;
            }
            onChange(definition.integer ? Math.trunc(parsed) : parsed);
          }}
        />
      </div>
    );
  }

  return (
    <div>
      {labelNode}
      <Input
        id={inputId}
        placeholder={definition.placeholder}
        maxLength={definition.maxLength}
        value={value === undefined || value === null ? '' : String(value)}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

type ProductAttributesTabProps = {
  category: MarketplaceCategory;
  categoryDef?: MarketplaceCategoryItem;
  categories?: MarketplaceCategoryItem[];
  attributes: Record<string, unknown>;
  setAttributes: (attrs: Record<string, unknown>) => void;
  newAttributeKey: string;
  onNewAttributeKeyChange: (val: string) => void;
  newAttributeValue: string;
  onNewAttributeValueChange: (val: string) => void;
  onAddAttribute: () => void;
};

/**
 * Renders structured category specifications from category definitions while
 * preserving free-form custom attribute rows across all categories.
 */
export function ProductAttributesTab({
  category,
  categoryDef,
  categories,
  attributes,
  setAttributes,
  newAttributeKey,
  onNewAttributeKeyChange,
  newAttributeValue,
  onNewAttributeValueChange,
  onAddAttribute,
}: ProductAttributesTabProps) {
  const resolvedDef =
    categoryDef ?? getCategoryBySlug(category, categories);
  const definitions = [...(resolvedDef?.attributeDefinitions ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  const definedKeys = new Set(definitions.map((d) => d.key));
  const extraEntries = Object.entries(attributes).filter(
    ([key]) => !definedKeys.has(key),
  );
  const categoryDisplay = resolvedDef?.label ?? getCategoryLabel(category, categories);

  const handleDefinitionChange = (
    key: string,
    nextVal: string | number | boolean | undefined,
  ) => {
    const next = { ...attributes };
    if (nextVal === undefined) {
      delete next[key];
    } else {
      next[key] = nextVal;
    }
    setAttributes(next);
  };

  return (
    <div className='space-y-4'>
      <div className='p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-800'>
        Category specifications for{' '}
        <strong>{categoryDisplay}</strong> items help
        customers discover and filter your product.
      </div>

      {definitions.length > 0 && (
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
          {definitions.map((def) => (
            <DefinitionFieldInput
              key={def.key}
              definition={def}
              value={attributes[def.key]}
              onChange={(nextVal) => handleDefinitionChange(def.key, nextVal)}
            />
          ))}
        </div>
      )}

      <div className='space-y-3 pt-1'>
        {definitions.length === 0 && (
          <div className='p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600'>
            Add the specifications buyers filter on for this category.
            At least one specification is required for a 100/100
            listing strength score.
          </div>
        )}

        {extraEntries.map(([attrKey, attrValue]) => {
          const extraInputId = `custom-spec-${attrKey}`;
          return (
            <div key={attrKey} className='flex items-center gap-2'>
              <label
                htmlFor={extraInputId}
                className='w-32 shrink-0 truncate text-xs font-medium capitalize text-gray-700'
              >
                {attrKey}
              </label>
              {typeof attrValue === 'boolean' ? (
                <label className='flex-1 flex items-center gap-2 text-sm text-gray-700 cursor-pointer py-1.5'>
                  <input
                    id={extraInputId}
                    type='checkbox'
                    checked={attrValue}
                    onChange={(e) =>
                      setAttributes({
                        ...attributes,
                        [attrKey]: e.target.checked,
                      })
                    }
                    className='w-4 h-4 text-purple-600 rounded focus:ring-purple-500'
                  />
                  <span>{attrValue ? 'Yes' : 'No'}</span>
                </label>
              ) : (
                <input
                  id={extraInputId}
                  type='text'
                  value={
                    attrValue === null || attrValue === undefined
                      ? ''
                      : String(attrValue)
                  }
                  onChange={(e) =>
                    setAttributes({
                      ...attributes,
                      [attrKey]: e.target.value,
                    })
                  }
                  className='flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500'
                  placeholder={`Enter ${attrKey}`}
                />
              )}
              <button
                type='button'
                onClick={() => {
                  const next = { ...attributes };
                  delete next[attrKey];
                  setAttributes(next);
                }}
                className='p-2 text-gray-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors'
                aria-label={`Remove ${attrKey}`}
              >
                <Trash2 className='h-4 w-4' />
              </button>
            </div>
          );
        })}

        <div className='flex items-end gap-2'>
          <div className='w-32 flex-shrink-0'>
            <label
              htmlFor='new-attribute-key-input'
              className='mb-1 block text-[11px] font-medium text-gray-500'
            >
              Spec name
            </label>
            <input
              id='new-attribute-key-input'
              type='text'
              value={newAttributeKey}
              onChange={(e) => onNewAttributeKeyChange(e.target.value)}
              className='w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500'
              placeholder='e.g. Material'
            />
          </div>
          <div className='flex-1'>
            <label
              htmlFor='new-attribute-value-input'
              className='mb-1 block text-[11px] font-medium text-gray-500'
            >
              Spec value
            </label>
            <input
              id='new-attribute-value-input'
              type='text'
              value={newAttributeValue}
              onChange={(e) => onNewAttributeValueChange(e.target.value)}
              className='w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500'
              placeholder='e.g. Leather'
            />
          </div>
          <Button
            subscriptionExempt
            type='button'
            variant='secondary'
            onClick={onAddAttribute}
            disabled={!newAttributeKey.trim()}
          >
            Add
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ProductAttributesTab;
