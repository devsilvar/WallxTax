import { Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import type { MarketplaceCategory } from '@/types/index.ts';

interface ProductAttributesTabProps {
  category: MarketplaceCategory;
  attributes: Record<string, unknown>;
  setAttributes: (attrs: Record<string, unknown>) => void;
  newAttributeKey: string;
  onNewAttributeKeyChange: (val: string) => void;
  newAttributeValue: string;
  onNewAttributeValueChange: (val: string) => void;
  onAddAttribute: () => void;
}

export default function ProductAttributesTab({
  category,
  attributes,
  setAttributes,
  newAttributeKey,
  onNewAttributeKeyChange,
  newAttributeValue,
  onNewAttributeValueChange,
  onAddAttribute,
}: ProductAttributesTabProps) {
  return (
    <div className='space-y-4'>
      <div className='p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-800'>
        Category specifications for{' '}
        <strong className='capitalize'>{category}</strong> items help
        customers discover and filter your product.
      </div>

      {category === 'fashion' && (
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Size <span className='text-red-500'>*</span>
            </label>
            <Input
              placeholder='e.g. S, M, L, XL, 42'
              value={String(attributes.size || '')}
              onChange={(e) =>
                setAttributes({ ...attributes, size: e.target.value })
              }
            />
          </div>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Color <span className='text-red-500'>*</span>
            </label>
            <Input
              placeholder='e.g. Black, Navy, Brown'
              value={String(attributes.color || '')}
              onChange={(e) =>
                setAttributes({ ...attributes, color: e.target.value })
              }
            />
          </div>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Gender
            </label>
            <select
              value={String(attributes.gender || 'unisex')}
              onChange={(e) =>
                setAttributes({ ...attributes, gender: e.target.value })
              }
              className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white'
            >
              <option value='men'>Men</option>
              <option value='women'>Women</option>
              <option value='unisex'>Unisex</option>
              <option value='kids'>Kids</option>
            </select>
          </div>
        </div>
      )}

      {category === 'bags' && (
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Bag Type
            </label>
            <Input
              placeholder='e.g. Backpack, Tote, Duffle'
              value={String(attributes.bagType || '')}
              onChange={(e) =>
                setAttributes({ ...attributes, bagType: e.target.value })
              }
            />
          </div>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Material <span className='text-red-500'>*</span>
            </label>
            <Input
              placeholder='e.g. Leather, Canvas, Nylon'
              value={String(attributes.material || '')}
              onChange={(e) =>
                setAttributes({ ...attributes, material: e.target.value })
              }
            />
          </div>
        </div>
      )}

      {category === 'electronics' && (
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Brand <span className='text-red-500'>*</span>
            </label>
            <Input
              placeholder='e.g. Sony, Apple, Samsung'
              value={String(attributes.brand || '')}
              onChange={(e) =>
                setAttributes({ ...attributes, brand: e.target.value })
              }
            />
          </div>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Model / Reference
            </label>
            <Input
              placeholder='e.g. WH-1000XM5'
              value={String(attributes.model || '')}
              onChange={(e) =>
                setAttributes({ ...attributes, model: e.target.value })
              }
            />
          </div>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Warranty (Months)
            </label>
            <Input
              type='number'
              min='0'
              step='1'
              placeholder='e.g. 12'
              value={
                attributes.warrantyMonths === undefined ||
                attributes.warrantyMonths === null
                  ? ''
                  : String(attributes.warrantyMonths)
              }
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
              }}
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (raw === '') {
                  const next = { ...attributes };
                  delete next.warrantyMonths;
                  setAttributes(next);
                  return;
                }
                const parsed = Number(raw);
                if (Number.isFinite(parsed) && parsed >= 0) {
                  setAttributes({
                    ...attributes,
                    warrantyMonths: Math.floor(parsed),
                  });
                }
              }}
            />
          </div>
        </div>
      )}

      {category === 'services' && (
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Service Type <span className='text-red-500'>*</span>
            </label>
            <Input
              placeholder='e.g. Tax Consulting, Design'
              value={String(attributes.serviceType || '')}
              onChange={(e) =>
                setAttributes({
                  ...attributes,
                  serviceType: e.target.value,
                })
              }
            />
          </div>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Delivery Format
            </label>
            <select
              value={String(attributes.deliveryFormat || 'remote')}
              onChange={(e) =>
                setAttributes({
                  ...attributes,
                  deliveryFormat: e.target.value,
                })
              }
              className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white'
            >
              <option value='remote'>Online / Remote Delivery</option>
              <option value='in_person'>In-Person / On-Site Visit</option>
              <option value='hybrid'>Hybrid</option>
            </select>
          </div>
          <div>
            <label className='block text-xs font-medium text-gray-700 mb-1'>
              Estimated Duration
            </label>
            <Input
              placeholder='e.g. 60 mins, 2 days'
              value={String(attributes.estimatedDuration ?? '')}
              onChange={(e) =>
                setAttributes({
                  ...attributes,
                  estimatedDuration: e.target.value,
                })
              }
            />
          </div>
        </div>
      )}

      {category !== 'fashion' &&
        category !== 'bags' &&
        category !== 'electronics' &&
        category !== 'services' && (
          <div className='space-y-3'>
            <div className='p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600'>
              Add the specifications buyers filter on for this category.
              At least one specification is required for a 100/100
              listing strength score.
            </div>

            {Object.entries(attributes).map(([attrKey, attrValue]) => (
              <div key={attrKey} className='flex items-center gap-2'>
                <span className='w-32 shrink-0 truncate text-xs font-medium capitalize text-gray-700'>
                  {attrKey}
                </span>
                {typeof attrValue === 'boolean' ? (
                  <label className='flex-1 flex items-center gap-2 text-sm text-gray-700 cursor-pointer py-1.5'>
                    <input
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
            ))}

            <div className='flex items-end gap-2'>
              <div className='w-32 flex-shrink-0'>
                <label className='mb-1 block text-[11px] font-medium text-gray-500'>
                  Spec name
                </label>
                <input
                  type='text'
                  value={newAttributeKey}
                  onChange={(e) => onNewAttributeKeyChange(e.target.value)}
                  className='w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500'
                  placeholder='e.g. Material'
                />
              </div>
              <div className='flex-1'>
                <label className='mb-1 block text-[11px] font-medium text-gray-500'>
                  Spec value
                </label>
                <input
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
        )}
    </div>
  );
}
