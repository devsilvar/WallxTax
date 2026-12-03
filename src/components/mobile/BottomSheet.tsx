import { useEffect, useId, useRef, type ReactNode, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

type BottomSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  ariaLabel?: string;
  maxHeightClass?: string;
  footer?: ReactNode;
  children: ReactNode;
};

export function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  ariaLabel,
  maxHeightClass = 'max-h-[85dvh]',
  footer,
  children,
}: BottomSheetProps) {
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const swipeStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const firstFocusable = sheetRef.current?.querySelector<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (firstFocusable) {
        firstFocusable.focus();
      } else {
        sheetRef.current?.focus();
      }
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    swipeStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startY = swipeStartYRef.current;
    swipeStartYRef.current = null;
    if (startY === null) return;
    const endY = event.changedTouches[0]?.clientY;
    if (typeof endY === 'number' && endY - startY > 64) {
      onClose();
    }
  };

  const sheetNode = (
    <div
      className='fixed inset-0 z-[9990] flex items-end justify-center bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150 sm:p-4'
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={sheetRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : ariaLabel || 'Bottom sheet'}
        tabIndex={-1}
        className={`flex w-full flex-col rounded-t-2xl border-t border-gray-200 bg-white shadow-2xl outline-none animate-in slide-in-from-bottom-4 duration-200 sm:max-w-lg sm:rounded-2xl sm:border ${maxHeightClass}`}
      >
        {/* Drag handle & header (swipe-down region) */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className='shrink-0 border-b border-gray-100 px-4 pt-2.5 pb-3'
        >
          <div
            aria-hidden='true'
            className='mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-gray-300'
          />
          <div className='flex items-start justify-between gap-3'>
            <div className='min-w-0 flex-1'>
              {title && (
                <h2
                  id={titleId}
                  className='text-base font-bold text-gray-900 leading-snug truncate'
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className='mt-0.5 text-xs text-gray-500 truncate'>
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type='button'
              onClick={onClose}
              aria-label='Close sheet'
              className='-mr-1.5 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 active:bg-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
            >
              <X className='h-5 w-5' />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain-y px-4 py-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]'>
          {children}
        </div>

        {/* Sticky footer if provided */}
        {footer && (
          <div className='shrink-0 border-t border-gray-100 bg-gray-50/90 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]'>
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(sheetNode, document.body);
}
