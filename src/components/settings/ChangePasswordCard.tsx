import type { FormEvent } from 'react';
import { Check, KeyRound } from 'lucide-react';

import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import { Card, PasswordField } from '@/components/settings/SettingsWidgets.tsx';

export interface ChangePasswordCardProps {
  currentPassword: string;
  setCurrentPassword: (v: string) => void;
  newPassword: string;
  setNewPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  showCurrent: boolean;
  setShowCurrent: (v: boolean) => void;
  showNew: boolean;
  setShowNew: (v: boolean) => void;
  savingPw: boolean;
  onSubmit: (e: FormEvent) => void;
}

export default function ChangePasswordCard({
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  showCurrent,
  setShowCurrent,
  showNew,
  setShowNew,
  savingPw,
  onSubmit,
}: ChangePasswordCardProps) {
  const checks = [
    { label: 'At least 8 characters', pass: newPassword.length >= 8 },
    { label: 'One uppercase letter', pass: /[A-Z]/.test(newPassword) },
    { label: 'One lowercase letter', pass: /[a-z]/.test(newPassword) },
    { label: 'One number', pass: /\d/.test(newPassword) },
    {
      label: 'Passwords match',
      pass: newPassword.length > 0 && newPassword === confirmPassword,
    },
  ];

  return (
    <Card
      title='Change Password'
      subtitle="Choose a strong password you don't use anywhere else."
    >
      <form
        onSubmit={onSubmit}
        className='grid gap-5 px-6 pb-6 lg:grid-cols-[1fr_280px]'
      >
        <div className='space-y-3.5'>
          <PasswordField
            label='Current password'
            value={currentPassword}
            onChange={setCurrentPassword}
            show={showCurrent}
            onToggle={() => setShowCurrent(!showCurrent)}
            placeholder='Enter your current password'
          />
          <PasswordField
            label='New password'
            value={newPassword}
            onChange={setNewPassword}
            show={showNew}
            onToggle={() => setShowNew(!showNew)}
            placeholder='At least 8 characters'
          />
          <Input
            label='Confirm new password'
            type={showNew ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            placeholder='Re-enter the new password'
          />
          <div className='pt-1'>
            <Button type='submit' size='sm' isLoading={savingPw}>
              <KeyRound className='h-3.5 w-3.5' /> Update password
            </Button>
          </div>
        </div>

        {/* Live requirements */}
        <aside className='rounded-xl border border-gray-100 bg-gray-50/60 p-4'>
          <p className='text-[11px] font-semibold uppercase tracking-wider text-gray-500'>
            Password requirements
          </p>
          <ul className='mt-2.5 space-y-1.5'>
            {checks.map((c) => (
              <li
                key={c.label}
                className='flex items-center gap-2 text-[13px]'
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                    c.pass
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-gray-200 text-gray-400'
                  }`}
                >
                  {c.pass ? (
                    <Check className='h-2.5 w-2.5' strokeWidth={3} />
                  ) : null}
                </span>
                <span className={c.pass ? 'text-gray-700' : 'text-gray-500'}>
                  {c.label}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </form>
    </Card>
  );
}
