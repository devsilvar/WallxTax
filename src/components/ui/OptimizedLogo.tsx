interface OptimizedLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  alt?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export default function OptimizedLogo({
  className = 'h-8 w-auto',
  size = 'md',
  alt = 'WallXERP',
  loading = 'eager',
  fetchPriority = 'high',
}: OptimizedLogoProps) {
  const SIZE_MAP = { sm: 48, md: 64, lg: 96, xl: 128 };
  const pixelSize = SIZE_MAP[size];

  return (
    <img
      src="/logo.svg"
      alt={alt}
      width={pixelSize}
      height={pixelSize}
      className={className}
      loading={loading}
      fetchPriority={fetchPriority}
    />
  );
}
