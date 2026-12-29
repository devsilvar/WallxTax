export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const COMPRESS_THRESHOLD_BYTES = 3.5 * 1024 * 1024;

export const HEIC_REJECT_MESSAGE =
  'iPhone photos must be saved as JPEG — in Photos, share/export as JPEG, or set Camera → Format → Most Compatible.';

export const UNSUPPORTED_FORMAT_MESSAGE =
  'Unsupported file format. Upload JPG, PNG, WebP, or PDF.';

const ALLOWED_MIME_SET = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
  'application/pdf',
  'application/x-pdf',
]);

/** Formats raw byte counts into compact B / KB / MB display labels. */
export function formatUploadBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Detects Apple HEIC/HEIF photos via MIME type or filename extension. */
export function isHeicFile(file: Pick<File, 'name' | 'type'>): boolean {
  const mime = file.type.trim().toLowerCase();
  if (
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    mime === 'image/heic-sequence' ||
    mime === 'image/heif-sequence'
  ) {
    return true;
  }
  return /\.(heic|heif)$/i.test(file.name.trim());
}

/** Checks pre-compression file format, HEIC guidance, and empty-file constraints. */
export function validateCacUploadCandidate(
  file: Pick<File, 'name' | 'type' | 'size'>,
): { ok: true; isImage: boolean } | { ok: false; message: string } {
  if (isHeicFile(file)) {
    return { ok: false, message: HEIC_REJECT_MESSAGE };
  }

  if (file.size <= 0) {
    return {
      ok: false,
      message: 'Selected file is empty. Please choose a valid image or PDF.',
    };
  }

  const mime = file.type.trim().toLowerCase();
  const hasSupportedExt = /\.(jpe?g|png|webp|pdf)$/i.test(file.name.trim());

  if (mime && mime !== 'application/octet-stream') {
    if (!ALLOWED_MIME_SET.has(mime)) {
      return { ok: false, message: UNSUPPORTED_FORMAT_MESSAGE };
    }
  } else if (!hasSupportedExt) {
    return { ok: false, message: UNSUPPORTED_FORMAT_MESSAGE };
  }

  const isImage =
    mime.startsWith('image/') ||
    (/\.(jpe?g|png|webp)$/i.test(file.name.trim()) && mime !== 'application/pdf');

  return { ok: true, isImage };
}

/** Shrinks oversized JPEG/PNG/WebP images client-side using HTML canvas before upload. */
export async function compressImageIfLarge(file: File): Promise<File> {
  const check = validateCacUploadCandidate(file);
  if (!check.ok || !check.isImage || file.size <= COMPRESS_THRESHOLD_BYTES) {
    return file;
  }
  if (typeof URL.createObjectURL !== 'function' || typeof Image === 'undefined') {
    return file;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const testCtx = testCanvas.getContext?.('2d');
    if (!testCtx) return file;

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        const timeout = window.setTimeout(() => reject(new Error('Image decode timeout')), 1500);
        el.onload = () => {
          window.clearTimeout(timeout);
          resolve(el);
        };
        el.onerror = (err) => {
          window.clearTimeout(timeout);
          reject(err);
        };
        el.src = objectUrl;
      });
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.84),
      );
      if (!blob || blob.size >= file.size) return file;
      const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
      return new File([blob], cleanName, { type: 'image/jpeg' });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}
