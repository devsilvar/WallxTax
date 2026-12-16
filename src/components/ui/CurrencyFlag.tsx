import type { ReactNode } from 'react';
import type { DisplayCurrency } from '@/lib/currency';

interface CurrencyFlagProps {
  code: DisplayCurrency;
  size?: 'sm' | 'md';
  className?: string;
}

const EU_STAR_POSITIONS: ReadonlyArray<readonly [number, number]> = Array.from(
  { length: 12 },
  (_, index) => {
    const angle = (index * Math.PI) / 6 - Math.PI / 2;
    return [
      Number((12 + 7.2 * Math.cos(angle)).toFixed(2)),
      Number((12 + 7.2 * Math.sin(angle)).toFixed(2)),
    ];
  },
);

const FLAG_ART: Record<DisplayCurrency, ReactNode> = {
  NGN: (
    <>
      <rect x="0" y="0" width="8" height="24" fill="#008751" />
      <rect x="8" y="0" width="8" height="24" fill="#FFFFFF" />
      <rect x="16" y="0" width="8" height="24" fill="#008751" />
    </>
  ),
  GHS: (
    <>
      <rect x="0" y="0" width="24" height="8" fill="#CF0921" />
      <rect x="0" y="8" width="24" height="8" fill="#FCD20F" />
      <rect x="0" y="16" width="24" height="8" fill="#006B3F" />
      <polygon
        points="12,8.6 12.9,11.1 15.6,11.1 13.4,12.7 14.2,15.3 12,13.7 9.8,15.3 10.6,12.7 8.4,11.1 11.1,11.1"
        fill="#000000"
      />
    </>
  ),
  KES: (
    <>
      <rect x="0" y="0" width="24" height="7" fill="#000000" />
      <rect x="0" y="7" width="24" height="1.3" fill="#FFFFFF" />
      <rect x="0" y="8.3" width="24" height="7.4" fill="#BB0000" />
      <rect x="0" y="15.7" width="24" height="1.3" fill="#FFFFFF" />
      <rect x="0" y="17" width="24" height="7" fill="#006600" />
      <line x1="8" y1="18" x2="16" y2="6" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
      <line x1="16" y1="18" x2="8" y2="6" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
      <ellipse cx="12" cy="12" rx="3.1" ry="5.5" fill="#BB0000" stroke="#FFFFFF" strokeWidth="0.6" />
      <path d="M12,6.8 C10.4,9.2 10.4,14.8 12,17.2 C13.6,14.8 13.6,9.2 12,6.8 Z" fill="#000000" />
      <rect x="11.5" y="10.2" width="1" height="3.6" rx="0.5" fill="#FFFFFF" />
    </>
  ),
  ZAR: (
    <>
      <rect x="0" y="0" width="24" height="12" fill="#E03C31" />
      <rect x="0" y="12" width="24" height="12" fill="#001489" />
      <polygon points="0,0 4,0 13,9.5 24,9.5 24,14.5 13,14.5 4,24 0,24" fill="#FFFFFF" />
      <polygon points="0,1 2.8,1 12.2,10.5 24,10.5 24,13.5 12.2,13.5 2.8,23 0,23" fill="#007749" />
      <polygon points="0,3.2 8.8,12 0,20.8" fill="#FFB81C" />
      <polygon points="0,5 7,12 0,19" fill="#000000" />
    </>
  ),
  EGP: (
    <>
      <rect x="0" y="0" width="24" height="8" fill="#CE1126" />
      <rect x="0" y="8" width="24" height="8" fill="#FFFFFF" />
      <rect x="0" y="16" width="24" height="8" fill="#000000" />
      <path
        d="M12,9.2 L12.9,10.4 L14.8,10.4 L14,12 L14.5,14.2 L12,13.4 L9.5,14.2 L10,12 L9.2,10.4 L11.1,10.4 Z"
        fill="#C09300"
      />
    </>
  ),
  TZS: (
    <>
      <polygon points="0,0 24,0 0,24" fill="#1EB53A" />
      <polygon points="24,0 24,24 0,24" fill="#00A3DD" />
      <line x1="0" y1="24" x2="24" y2="0" stroke="#FCD116" strokeWidth="7.5" />
      <line x1="0" y1="24" x2="24" y2="0" stroke="#000000" strokeWidth="4.5" />
    </>
  ),
  USD: (
    <>
      <rect x="0" y="0" width="24" height="24" fill="#FFFFFF" />
      <rect x="0" y="0" width="24" height="2.4" fill="#B22234" />
      <rect x="0" y="4.8" width="24" height="2.4" fill="#B22234" />
      <rect x="0" y="9.6" width="24" height="2.4" fill="#B22234" />
      <rect x="0" y="14.4" width="24" height="2.4" fill="#B22234" />
      <rect x="0" y="19.2" width="24" height="2.4" fill="#B22234" />
      <rect x="0" y="0" width="12.5" height="12" fill="#3C3B6E" />
      <circle cx="3" cy="3" r="0.8" fill="#FFFFFF" />
      <circle cx="6.2" cy="3" r="0.8" fill="#FFFFFF" />
      <circle cx="9.4" cy="3" r="0.8" fill="#FFFFFF" />
      <circle cx="4.6" cy="6" r="0.8" fill="#FFFFFF" />
      <circle cx="7.8" cy="6" r="0.8" fill="#FFFFFF" />
      <circle cx="3" cy="9" r="0.8" fill="#FFFFFF" />
      <circle cx="6.2" cy="9" r="0.8" fill="#FFFFFF" />
      <circle cx="9.4" cy="9" r="0.8" fill="#FFFFFF" />
    </>
  ),
  GBP: (
    <>
      <rect x="0" y="0" width="24" height="24" fill="#012169" />
      <line x1="0" y1="0" x2="24" y2="24" stroke="#FFFFFF" strokeWidth="4.5" />
      <line x1="24" y1="0" x2="0" y2="24" stroke="#FFFFFF" strokeWidth="4.5" />
      <line x1="0" y1="0" x2="24" y2="24" stroke="#C8102E" strokeWidth="2.1" />
      <line x1="24" y1="0" x2="0" y2="24" stroke="#C8102E" strokeWidth="2.1" />
      <rect x="9.3" y="0" width="5.4" height="24" fill="#FFFFFF" />
      <rect x="0" y="9.3" width="24" height="5.4" fill="#FFFFFF" />
      <rect x="10.4" y="0" width="3.2" height="24" fill="#C8102E" />
      <rect x="0" y="10.4" width="24" height="3.2" fill="#C8102E" />
    </>
  ),
  EUR: (
    <>
      <rect x="0" y="0" width="24" height="24" fill="#003399" />
      {EU_STAR_POSITIONS.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="1.15" fill="#FFCC00" />
      ))}
    </>
  ),
  CAD: (
    <>
      <rect x="0" y="0" width="6" height="24" fill="#D80621" />
      <rect x="6" y="0" width="12" height="24" fill="#FFFFFF" />
      <rect x="18" y="0" width="6" height="24" fill="#D80621" />
      <path
        d="M12,6.2 L12.9,8.4 L14.5,7.9 L13.8,10.3 L15.6,9.9 L15,11.2 L16.2,12 L13.6,13.6 L13.9,14.8 L12.4,14.5 L12.4,17.8 L11.6,17.8 L11.6,14.5 L10.1,14.8 L10.4,13.6 L7.8,12 L9,11.2 L8.4,9.9 L10.2,10.3 L9.5,7.9 L11.1,8.4 Z"
        fill="#D80621"
      />
    </>
  ),
};

export default function CurrencyFlag({ code, size = 'sm', className = '' }: CurrencyFlagProps) {
  const sizeClass = size === 'md' ? 'h-8 w-8' : 'h-6 w-6';
  const art = FLAG_ART[code] ?? FLAG_ART.NGN;

  return (
    <span
      data-flag={code}
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-inset ring-black/10 ${sizeClass} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-full w-full block"
        preserveAspectRatio="xMidYMid slice"
      >
        {art}
      </svg>
    </span>
  );
}
