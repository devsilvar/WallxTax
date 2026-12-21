import type { LucideIcon } from 'lucide-react';
import Card from './Card.tsx';

/**
 * EmptyState — shown when a fetch succeeds but returns zero records.
 * Distinct from ErrorState: this means "no data yet", not "the request failed".
 *
 * Pass `title` for a short headline, `message` for the teaching sentence, and
 * `children` for the primary action. A dead end ("No sales found.") wastes the
 * one moment a user is looking for what to do next.
 */
export default function EmptyState({
  message,
  title,
  icon: Icon,
  className = '',
  children,
}: {
  message: string;
  title?: string;
  icon: LucideIcon;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className={`py-12 px-6 text-center ${className}`}>
      <div className='mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-gray-50'>
        <Icon className='h-5 w-5 text-gray-300' />
      </div>
      {title && (
        <h3 className='text-sm font-semibold text-gray-900'>{title}</h3>
      )}
      <p
        className={`mx-auto max-w-xs font-body text-sm leading-relaxed text-gray-500 ${
          title ? 'mt-1' : 'mt-3'
        }`}
      >
        {message}
      </p>
      {children && <div className='mt-4'>{children}</div>}
    </Card>
  );
}
