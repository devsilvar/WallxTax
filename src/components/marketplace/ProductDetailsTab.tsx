import { Suspense, lazy } from 'react';
import { Info } from 'lucide-react';
import Input from '@/components/ui/Input.tsx';
import {
  CATEGORIES,
  MAX_HTML_DESCRIPTION_LENGTH,
  MAX_PLAIN_DESCRIPTION_LENGTH,
} from '@/components/marketplace/productModalValidation.ts';
import type { MarketplaceCategory } from '@/types/index.ts';

const LazyRichTextEditor = lazy(() =>
  import('@/components/marketplace/RichTextEditor.tsx').then((mod) => ({
    default: mod.RichTextEditor,
  }))
);

interface ProductDetailsTabProps {
  category: MarketplaceCategory;
  onCategoryChange: (nextCat: MarketplaceCategory) => void;
  name: string;
  onNameChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
}

export default function ProductDetailsTab({
  category,
  onCategoryChange,
  name,
  onNameChange,
  description,
  onDescriptionChange,
}: ProductDetailsTabProps) {
  return (
    <div className='space-y-4'>
      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>
          Category <span className='text-red-500'>*</span>
        </label>
        <select
          value={category}
          onChange={(e) => onCategoryChange(e.target.value as MarketplaceCategory)}
          className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500'
        >
          {CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>
          Product or Service Name <span className='text-red-500'>*</span>
        </label>
        <Input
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
