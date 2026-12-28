import { useEffect, useRef, useState } from 'react';
import { Building2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { Card } from '@/components/settings/SettingsWidgets.tsx';

export default function LogoUploadCard({
  logoUrl,
  uploading,
  onUpload,
  onRemove,
}: {
  logoUrl?: string | null;
  uploading: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [logoUrl]);

  const handleFile = (f: File) => {
    // SVG is rejected server-side (scripts in SVG); match that policy client-side.
    const validExtensions = ['jpg', 'jpeg', 'png', 'webp', 'jfif'];
    const validMimes = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif', 'image/png', 'image/x-png', 'image/webp'];
    const ext = f.name.split('.').pop()?.toLowerCase() || '';
    const isMimeValid = validMimes.includes(f.type.toLowerCase());
    const isExtValid = validExtensions.includes(ext);

    if (!isMimeValid && !isExtValid) {
      toast.error('Only JPEG, PNG or WebP images accepted');
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5 MB or smaller');
      return;
    }
    onUpload(f);
  };

  return (
    <Card
      title='Company logo'
      subtitle='Appears on invoices, statements, and dashboard'
    >
      <div className='flex flex-col sm:flex-row items-start gap-6 px-5 pb-6'>
        {/* Preview */}
        <div className='relative shrink-0 h-16 w-16 rounded-lg border border-gray-200 flex items-center justify-center overflow-hidden bg-gray-50'>
          {logoUrl && !imgErr ? (
            <img
              src={logoUrl}
              alt='Company logo'
              className='h-full w-full object-contain p-2'
              onError={() => setImgErr(true)}
            />
          ) : (
            <Building2 className='h-6 w-6 text-gray-300' strokeWidth={1.5} />
          )}
        </div>

        {/* Upload area */}
        <div className='flex-1 w-full space-y-2.5'>
          <div
            className={`flex flex-col items-center justify-center rounded-lg border p-5 cursor-pointer transition-all ${
              dragActive
                ? 'border-gray-900 bg-gray-50'
                : 'border-gray-200 hover:border-gray-400 bg-white'
            }`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
          >
            <Upload className='h-5 w-5 text-gray-400 mb-2' strokeWidth={1.5} />
            <p className='text-xs font-medium text-gray-700'>
              {uploading ? 'Uploading…' : 'Click or drag to upload'}
            </p>
            <p className='text-[11px] text-gray-500 mt-1'>
              PNG, JPEG, WebP, SVG • Max 5 MB
            </p>
          </div>
          <input
            ref={inputRef}
            type='file'
            accept='image/jpeg,image/png,image/webp,.png,.jpg,.jpeg,.webp'
            className='hidden'
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />
          {logoUrl && (
            <button
              type='button'
              onClick={onRemove}
              disabled={uploading}
              className='text-[12px] font-medium text-gray-500 hover:text-gray-900 transition-colors underline underline-offset-2 decoration-gray-300 hover:decoration-gray-500'
            >
              Remove logo
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}
