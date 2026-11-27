import { Share2 } from 'lucide-react';
import {
  SOCIAL_PLATFORMS,
  type SocialLinksErrors,
  type SocialLinksValue,
  type SocialPlatformKey,
} from '@/lib/socialUrls.ts';

export type ProductSocialInputsProps = {
  values: SocialLinksValue;
  errors: SocialLinksErrors;
  onChange: (key: SocialPlatformKey, value: string) => void;
  disabled?: boolean;
};

/**
 * Optional per-platform seller social media URL fields displayed inside Tab 4
 * of `ProductModal`. Empty values map to `null`; non-empty values validate hosts.
 */
export function ProductSocialInputs({
  values,
  errors,
  onChange,
  disabled = false,
}: ProductSocialInputsProps) {
  return (
    <div className='border-t border-gray-200 pt-4 space-y-3'>
      <div className='flex items-start justify-between gap-2'>
        <div>
          <h4 className='text-sm font-medium text-gray-800 flex items-center gap-1.5'>
            <Share2 className='w-4 h-4 text-gray-500' />
            Social Media Links <span className='text-xs font-normal text-gray-500'>(optional)</span>
          </h4>
          <p className='text-xs text-gray-500 mt-0.5'>
            Add product or brand profiles. Only filled links are shown on your public product page.
          </p>
        </div>
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
        {SOCIAL_PLATFORMS.map((platform) => {
          const inputId = `product-${platform.key}`;
          const errorMessage = errors[platform.key];
          return (
            <div key={platform.key}>
              <label
                htmlFor={inputId}
                className='block text-xs font-medium text-gray-700 mb-1'
              >
                {platform.label}
              </label>
              <input
                id={inputId}
                type='url'
                value={values[platform.key]}
                onChange={(event) => onChange(platform.key, event.target.value)}
                placeholder={platform.placeholder}
                disabled={disabled}
                aria-invalid={Boolean(errorMessage)}
                aria-describedby={errorMessage ? `${inputId}-error` : undefined}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors ${
                  errorMessage
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                    : 'border-gray-300 focus:border-blue-500 focus:ring-blue-100'
                }`}
              />
              {errorMessage && (
                <p id={`${inputId}-error`} className='mt-1 text-xs text-red-600'>
                  {errorMessage}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
