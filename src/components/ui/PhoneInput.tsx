import { useState, useEffect, type ChangeEvent } from 'react';
import { flagEmojiFor } from '@/lib/countries';

interface PhoneInputProps {
  label?: string;
  value: string;
  onChange: (fullNumber: string, localDigits: string) => void;
  error?: string | null;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
  id?: string;
  dialCode?: string;
  flagKey?: string;
  countryCode?: string;
  nsnLength?: number;
  countryName?: string;
}

export function extractLocalDigits(raw: string, dialCode = '+234', nsnLength = 10): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  const dialDigits = dialCode.replace(/\D/g, '');
  if (dialDigits && digits.startsWith(dialDigits)) digits = digits.slice(dialDigits.length);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, nsnLength);
}

// Legacy NG helpers kept for existing callers/tests.
export function extractLocalNigerianDigits(raw: string): string {
  return extractLocalDigits(raw, '+234', 10);
}

export function formatLocalPhoneGrouping(digits: string): string {
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export default function PhoneInput({
  label = 'Phone number',
  value,
  onChange,
  error,
  placeholder,
  required = false,
  disabled = false,
  helperText,
  id = 'phone-input',
  dialCode = '+234',
  flagKey,
  countryCode,
  nsnLength = 10,
  countryName = 'Nigeria',
}: PhoneInputProps) {
  const flag = flagKey || flagEmojiFor(countryCode ?? 'NG');
  const [displayValue, setDisplayValue] = useState(() => formatLocalPhoneGrouping(extractLocalDigits(value, dialCode, nsnLength)));

  useEffect(() => {
    setDisplayValue(formatLocalPhoneGrouping(extractLocalDigits(value, dialCode, nsnLength)));
  }, [value, dialCode, nsnLength]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const localDigits = extractLocalDigits(e.target.value, dialCode, nsnLength);
    setDisplayValue(formatLocalPhoneGrouping(localDigits));
    onChange(localDigits ? `${dialCode}${localDigits}` : '', localDigits);
  };

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700">
          {label} {!required && <span className="text-xs font-normal text-gray-400">(Optional)</span>}
        </label>
      )}
      <div className="relative flex rounded-lg shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-3.5 rounded-l-lg border border-r-0 border-gray-300 bg-gray-100/90 text-gray-700 select-none shrink-0 transition-colors">
          <span className="text-base leading-none" role="img" aria-label={countryName}>{flag}</span>
          <span className="font-semibold text-[14px] text-gray-800 tracking-tight">{dialCode}</span>
        </div>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          disabled={disabled}
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder ?? '803 123 4567'}
          maxLength={nsnLength + 2}
          className={`block w-full min-w-0 flex-1 rounded-none rounded-r-lg border bg-gray-50 px-3.5 py-2.5 text-[15px] text-gray-900 transition-all placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white disabled:opacity-50 disabled:cursor-not-allowed ${
            error ? 'border-danger-500 bg-red-50/10' : 'border-gray-300'
          }`}
        />
      </div>
      {error ? (
        <p className="text-xs text-danger-500 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-gray-400 font-body">{helperText}</p>
      ) : (
        <p className="text-[11px] text-gray-400 font-body">
          Enter {nsnLength} digits. Saved as {dialCode}... ({countryName})
        </p>
      )}
    </div>
  );
}
