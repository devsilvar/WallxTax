import { useState, type ComponentType, type ReactNode } from 'react';
import { ChevronDown, Eye, EyeOff, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';

// Must match CreateBusinessModal — backend stores the enum value (`sole_proprietorship` / `llc`).
export const BUSINESS_TYPES = [
  { value: 'sole_proprietorship', label: 'Sole Proprietorship (Individual)' },
  { value: 'llc', label: 'Registered Business (LLC)' },
];

export const businessTypeLabel = (value?: string | null) =>
  BUSINESS_TYPES.find((t) => t.value === value)?.label ?? value ?? '—';

export const fieldInputClass =
  'block w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-[14px] text-gray-900 transition-all placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/5 focus:border-gray-400';

export function Card({
  title,
  subtitle,
  action,
  children,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className='rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden'>
      {(title || action) && (
        <header className='flex items-start justify-between gap-4 border-l-[3px] border-l-gray-900 bg-gray-50/50 px-5 py-4'>
          <div className='min-w-0 max-w-md'>
            {title && (
              <h2 className='text-base font-semibold text-gray-900 tracking-tight leading-tight'>
                {title}
              </h2>
            )}
            {subtitle && (
              <p className='mt-1 text-[13px] text-gray-600 leading-relaxed'>
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className='shrink-0 mt-0.5'>{action}</div>}
        </header>
      )}
      <div className={title ? 'pt-2' : 'pt-5'}>{children}</div>
    </section>
  );
}

export function FieldShell({
  label,
  required,
  iconLeft,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  iconLeft?: ReactNode;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className='space-y-1.5'>
      <label className='flex items-center gap-1.5 text-sm font-medium text-gray-700'>
        {iconLeft}
        {label}
        {required && <span className='text-red-500'>*</span>}
      </label>
      {children}
      {hint && <p className='text-[11px] text-gray-500'>{hint}</p>}
    </div>
  );
}

export function Select({
  value,
  onChange,
  required,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className='relative'>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={fieldInputClass + ' appearance-none pr-10'}
      >
        {children}
      </select>
      <ChevronDown className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400' />
    </div>
  );
}

export function PasswordField({
  label,
  value,
  onChange,
  show,
  onToggle,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  placeholder?: string;
}) {
  return (
    <div className='space-y-1.5'>
      <label className='block text-sm font-medium text-gray-700'>{label}</label>
      <div className='relative'>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          placeholder={placeholder}
          className={fieldInputClass + ' pr-10'}
        />
        <button
          type='button'
          onClick={onToggle}
          aria-label={show ? 'Hide password' : 'Show password'}
          className='absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600'
        >
          {show ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
        </button>
      </div>
    </div>
  );
}

export function DetailRow({
  icon: Icon,
  label,
  value,
  capitalize,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  return (
    <div className='flex items-start gap-3 bg-white px-5 py-4'>
      <Icon className='h-[15px] w-[15px] text-gray-400 mt-[3px] shrink-0' />
      <div className='min-w-0 flex-1'>
        <dt className='text-[11px] font-medium text-gray-500 tracking-wide uppercase leading-none'>
          {label}
        </dt>
        <dd
          className={`mt-1.5 truncate text-[13.5px] font-medium text-gray-900 ${
            capitalize ? 'capitalize' : ''
          }`}
          title={value}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

export function Badge({
  tone,
  capitalize,
  children,
}: {
  tone: 'emerald' | 'red' | 'slate';
  capitalize?: boolean;
  children: ReactNode;
}) {
  const tones: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    slate: 'bg-slate-50 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${tones[tone]} ${capitalize ? 'capitalize' : ''}`}
    >
      {children}
    </span>
  );
}

export function CopyRow({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy');
    }
  };
  return (
    <div className='mt-0.5 flex items-center gap-2'>
      <span className='font-mono text-[13.5px] font-semibold tabular-nums text-blue-900'>
        {text}
      </span>
      <button
        type='button'
        onClick={onCopy}
        className='rounded p-1 text-blue-600 transition-colors hover:bg-blue-100'
        aria-label='Copy account number'
      >
        {copied ? (
          <Check className='h-3.5 w-3.5' />
        ) : (
          <Copy className='h-3.5 w-3.5' />
        )}
      </button>
    </div>
  );
}
