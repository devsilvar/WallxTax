import type { RefObject } from 'react';
import {
  AlertCircle,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import { ProductSocialInputs } from '@/components/marketplace/ProductSocialInputs.tsx';
import type {
  SocialLinksErrors,
  SocialLinksValue,
  SocialPlatformKey,
} from '@/lib/socialUrls.ts';

interface ProductMediaTabProps {
  images: string[];
  uploadError: string | null;
  isUploadingImage: boolean;
  effectiveSubmitting: boolean;
  isSubmitting: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  showUrlFallback: boolean;
  onToggleUrlFallback: () => void;
  newImageUrl: string;
  onNewImageUrlChange: (val: string) => void;
  onRemoveImage: (index: number) => void;
  onFilesChosen: (files: FileList | File[]) => void;
  onAddManualImageUrl: () => void;
  contactPhone: string;
  onContactPhoneChange: (val: string) => void;
  contactWhatsapp: string;
  onContactWhatsappChange: (val: string) => void;
  purchaseUrl: string;
  onPurchaseUrlChange: (val: string) => void;
  socialLinks: SocialLinksValue;
  socialErrors: SocialLinksErrors;
  onSocialChange: (key: SocialPlatformKey, value: string) => void;
}

export default function ProductMediaTab({
  images,
  uploadError,
  isUploadingImage,
  effectiveSubmitting,
  isSubmitting,
  fileInputRef,
  showUrlFallback,
  onToggleUrlFallback,
  newImageUrl,
  onNewImageUrlChange,
  onRemoveImage,
  onFilesChosen,
  onAddManualImageUrl,
  contactPhone,
  onContactPhoneChange,
  contactWhatsapp,
  onContactWhatsappChange,
  purchaseUrl,
  onPurchaseUrlChange,
  socialLinks,
  socialErrors,
  onSocialChange,
}: ProductMediaTabProps) {
  return (
    <div className='space-y-5'>
      <div>
        <div className='flex items-center justify-between mb-2'>
          <label className='block text-sm font-medium text-gray-900'>
            Product Images (Max 3) <span className='text-red-500'>*</span>
          </label>
          <span
            className={`text-xs font-medium ${
              images.length >= 2 ? 'text-emerald-600' : 'text-purple-700'
            }`}
          >
            {images.length} of 3 images uploaded
            {images.length < 2 && ' — 2 required for full strength'}
          </span>
        </div>

        {/* Upload Error Banner */}
        {uploadError && (
          <div className='mb-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-700'>
            <AlertCircle className='w-4 h-4 text-red-500 mt-0.5 flex-shrink-0' />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Image Previews Grid */}
        <div className='grid grid-cols-3 gap-3 mb-4'>
          {images.map((url, idx) => (
            <div
              key={idx}
              className='relative aspect-square border border-gray-200 rounded-xl overflow-hidden bg-gray-50 shadow-xs group'
            >
              <img
                src={url}
                alt={`Product preview ${idx + 1}`}
                className='w-full h-full object-cover'
              />
              <button
                type='button'
                onClick={() => onRemoveImage(idx)}
                disabled={isUploadingImage || effectiveSubmitting}
                title='Remove image'
                className='absolute top-1.5 right-1.5 p-1.5 bg-red-600 text-white rounded-full shadow hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition'
              >
                <Trash2 className='w-3.5 h-3.5' />
              </button>
              {idx === 0 && (
                <span className='absolute bottom-1.5 left-1.5 px-2 py-0.5 bg-purple-900 bg-opacity-80 text-white text-[10px] rounded-md font-semibold tracking-wide'>
                  Cover Photo
                </span>
              )}
            </div>
          ))}

          {/* Empty Slot Indicators */}
          {Array.from({ length: Math.max(0, 3 - images.length) }).map(
            (_, i) => (
              <div
                key={i}
                onClick={() => {
                  if (images.length < 3 && fileInputRef.current) {
                    fileInputRef.current.click();
                  }
                }}
                className='aspect-square border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center p-2 text-center text-xs text-gray-400 hover:border-purple-300 hover:bg-purple-50/30 cursor-pointer transition'
              >
                <ImageIcon className='w-6 h-6 mb-1 text-gray-300' />
                <span>Slot {images.length + i + 1} of 3</span>
              </div>
            ),
          )}
        </div>

        {/* Cloudinary Drag & Drop Upload Zone */}
        {images.length < 3 && (
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (
                e.dataTransfer.files &&
                e.dataTransfer.files.length > 0
              ) {
                onFilesChosen(e.dataTransfer.files);
              }
            }}
            className={`border-2 border-dashed rounded-xl p-5 text-center transition cursor-pointer flex flex-col items-center justify-center gap-2 ${
              isUploadingImage
                ? 'border-purple-300 bg-purple-50'
                : 'border-purple-200 bg-purple-50/40 hover:bg-purple-50/80 hover:border-purple-400'
            }`}
          >
            <input
              type='file'
              ref={fileInputRef}
              onChange={(e) => {
                if (e.target.files) onFilesChosen(e.target.files);
              }}
              accept='image/jpeg,image/png,image/webp'
              multiple
              className='hidden'
            />
            {isUploadingImage ? (
              <div className='flex flex-col items-center gap-1.5 py-2'>
                <Loader2 className='w-7 h-7 text-purple-600 animate-spin' />
                <p className='text-sm font-semibold text-purple-900'>
                  Uploading to Cloudinary...
                </p>
                <p className='text-xs text-purple-600'>
                  Optimizing and storing your product image
                </p>
              </div>
            ) : (
              <>
                <div className='w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600'>
                  <UploadCloud className='w-5 h-5' />
                </div>
                <div>
                  <p className='text-sm font-semibold text-gray-800'>
                    Click to browse or drag &amp; drop product photos
                  </p>
                  <p className='text-xs text-gray-500 mt-0.5'>
                    JPEG, PNG, or WebP up to 5MB (Max 3 images total)
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Secondary URL Input Option */}
        <div className='mt-2 text-right'>
          <button
            type='button'
            onClick={onToggleUrlFallback}
            className='text-xs text-purple-600 hover:text-purple-800 hover:underline'
          >
            {showUrlFallback
              ? 'Hide URL input'
              : 'Or paste direct image URL'}
          </button>
        </div>

        {showUrlFallback && images.length < 3 && (
          <div className='flex gap-2 mt-2'>
            <Input
              placeholder='https://res.cloudinary.com/... or image link'
              value={newImageUrl}
              onChange={(e) => onNewImageUrlChange(e.target.value)}
              className='flex-1 text-xs'
            />
            <Button
              subscriptionExempt
              type='button'
              variant='outline'
              onClick={onAddManualImageUrl}
              className='flex-shrink-0 text-xs'
            >
              <Plus className='w-3.5 h-3.5 mr-1' /> Add URL
            </Button>
          </div>
        )}
      </div>

      <hr className='border-gray-200' />

      {/* Direct Contact & Inquiry Channels */}
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1'>
            Customer Inquiry Phone
          </label>
          <Input
            placeholder='+234 800 000 0000'
            value={contactPhone}
            onChange={(e) => onContactPhoneChange(e.target.value)}
          />
        </div>

        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1'>
            WhatsApp Direct Number
          </label>
          <Input
            placeholder='+234 800 000 0000'
            value={contactWhatsapp}
            onChange={(e) => onContactWhatsappChange(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>
          Direct Checkout / Store Link{' '}
          <span className='text-gray-400 font-normal'>(Optional)</span>
        </label>
        <Input
          placeholder='https://yourstore.com/checkout/item-1'
          value={purchaseUrl}
          onChange={(e) => onPurchaseUrlChange(e.target.value)}
        />
        <p className='text-xs text-gray-400 mt-1'>
          If provided, buyers on WallX Marketplace will see a direct
          checkout button pointing to your website.
        </p>
      </div>

      <ProductSocialInputs
        values={socialLinks}
        errors={socialErrors}
        onChange={onSocialChange}
        disabled={isSubmitting}
      />
    </div>
  );
}
