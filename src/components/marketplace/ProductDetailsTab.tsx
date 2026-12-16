import { Suspense, lazy } from 'react';
import { Info } from 'lucide-react';

import Input from '@/components/ui/Input.tsx';
import {
  MAX_HTML_DESCRIPTION_LENGTH,
  MAX_PLAIN_DESCRIPTION_LENGTH,
} from '@/components/marketplace/productModalValidation.ts';
import {
  DEFAULT_MARKETPLACE_CATEGORIES,
  getCategoryLabel,
} from '@/stores/marketplace-categories.store.ts';
import type {
  MarketplaceCategory,
  MarketplaceCategoryItem,
} from '@/types/index.ts';

const LazyRichTextEditor = lazy(() =>
  import('@/components/marketplace/RichTextEditor.tsx').then((mod) => ({
    default: mod.RichTextEditor,
  })),
);

type ProductDetailsTabProps = {
  category: MarketplaceCategory;
  categoryDef?: MarketplaceCategoryItem;
  onCategoryChange: (nextCat: MarketplaceCategory) => void;
  name: string;
  onNameChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  categories?: MarketplaceCategoryItem[];
};

export default function ProductDetailsTab({
  category,
  categoryDef,
  onCategoryChange,
  name,
  onNameChange,
  description,
  onDescriptionChange,
  categories,
}: ProductDetailsTabProps) {
  const activeCategories =
    categories && categories.length > 0
      ? categories
      : DEFAULT_MARKETPLACE_CATEGORIES;
  const hasCurrentCategory = activeCategories.some((c) => c.slug === category);
  const inactiveOptionLabel =
    categoryDef?.slug === category
      ? categoryDef.label
      : getCategoryLabel(category, activeCategories);

  return (
    <div className='space-y-4'>
      <div>
        <label
          htmlFor='product-category-select'
          className='block text-sm font-medium text-gray-700 mb-1'
        >
          Category <span className='text-red-500'>*</span>
        </label>
        <select
          id='product-category-select'
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500'
        >
          {activeCategories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.label}
            </option>
          ))}
          {!hasCurrentCategory && category && (
            <option value={category}>
              {inactiveOptionLabel} (inactive)
            </option>
          )}
        </select>
      </div>

      <div>
        <label
          htmlFor='product-name-input'
          className='block text-sm font-medium text-gray-700 mb-1'
        >
          Product or Service Name <span className='text-red-500'>*</span>
        </label>
        <Input
          id='product-name-input'
          placeholder='e.g. Handmade Leather Travel Bag'
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          required
        />
        <p className='text-xs text-gray-400 mt-1'>
          Must be at least 3 characters. A unique URL slug will be
          automatically created.
        </p>
      </div>

      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>
          Description <span className='text-red-500'>*</span>
        </label>
        <Suspense
          fallback={
            <div
              aria-label='Loading rich text editor'
              className='h-48 rounded-lg border border-gray-200 bg-gray-50 animate-pulse'
            />
          }
        >
          <LazyRichTextEditor
            value={description}
            onChange={onDescriptionChange}
            placeholder='Describe your item, key highlights, materials, warranty, or delivery details...'
            minLength={120}
            maxPlainLength={MAX_PLAIN_DESCRIPTION_LENGTH}
            maxLength={MAX_HTML_DESCRIPTION_LENGTH}
            rows={6}
          />
        </Suspense>
        <p className='text-xs text-purple-600 mt-1 flex items-center gap-1'>
          <Info className='w-3 h-3' />
          Minimum 10 readable characters required to save; 120+ earns full quality score.
        </p>
      </div>
    </div>
  );
}
