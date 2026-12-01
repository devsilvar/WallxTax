import type { FormEvent } from 'react';
import {
  Shield,
  ArrowRight,
  Lock,
  Eye,
  EyeOff,
  Check,
  X,
  Building2,
} from 'lucide-react';
import OptimizedLogo from '@/components/ui/OptimizedLogo.tsx';
import type { RoleInfo } from './invitationRoles.ts';

function PasswordRuleChip({ met, label }: { met: boolean; label: string }) {
  return (
    <div className='flex items-center gap-1.5'>
      {met ? (
        <Check
          className='h-3.5 w-3.5 text-emerald-500 shrink-0'
          strokeWidth={2.5}
        />
      ) : (
        <X className='h-3.5 w-3.5 text-gray-300 shrink-0' strokeWidth={2.5} />
      )}
      <span
        className={`text-xs ${met ? 'text-emerald-700 font-medium' : 'text-gray-400'}`}
      >
        {label}
      </span>
    </div>
  );
}

export interface PasswordRulesState {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
}

export function InvitationOnboardingCard({
  businessName,
  inviteEmail,
  fullName,
  roleInfo,
  password,
  confirmPassword,
  showPassword,
  showConfirm,
  rules,
  allRulesMet,
  isSubmitting,
  onPasswordChange,
  onConfirmPasswordChange,
  onToggleShowPassword,
  onToggleShowConfirm,
  onSubmit,
}: {
  businessName?: string;
  inviteEmail?: string;
  fullName: string;
  roleInfo: RoleInfo;
  password: string;
  confirmPassword: string;
  showPassword: boolean;
  showConfirm: boolean;
  rules: PasswordRulesState;
  allRulesMet: boolean;
  isSubmitting: boolean;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onToggleShowPassword: () => void;
  onToggleShowConfirm: () => void;
  onSubmit: (e: FormEvent) => void;
}) {
  return (
    <div className='min-h-screen bg-linear-to-b from-gray-50 to-primary-50/20 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8'>
      <div className='sm:mx-auto sm:w-full sm:max-w-md text-center'>
        <OptimizedLogo size='md' className='mx-auto h-9' />
        <div className='mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-100'>
          <Building2 className='h-3.5 w-3.5' />
          <span>Invited by {businessName}</span>
        </div>
        <h2 className='mt-2 text-2xl font-extrabold text-gray-900 tracking-tight'>
          Join as {roleInfo.label}
        </h2>
        <p className='mt-1 text-xs text-gray-500'>
          Set up your password below to immediately access your company
          workspace.
        </p>
      </div>

      <div className='mt-6 sm:mx-auto sm:w-full sm:max-w-md'>
        <div className='bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-2xl sm:px-10 space-y-6'>
          {/* Role Capabilities Preview */}
          <div
            className={`p-4 rounded-xl border ${roleInfo.bg} ${roleInfo.border} space-y-1`}
          >
            <div className='flex items-center gap-2'>
              <Shield className={`h-4 w-4 ${roleInfo.color}`} />
              <span className={`text-xs font-bold ${roleInfo.color}`}>
                {roleInfo.label} Role
              </span>
            </div>
            <p className='text-xs text-gray-600 leading-relaxed'>
              {roleInfo.desc}
            </p>
          </div>

          <form onSubmit={onSubmit} className='space-y-4'>
            {/* Read-Only Email Field */}
            <div>
              <label className='block text-xs font-semibold text-gray-700 mb-1'>
                Email Address
              </label>
              <div className='relative'>
                <input
                  type='email'
                  value={inviteEmail || ''}
                  disabled
                  readOnly
                  className='w-full pl-9 pr-4 py-2.5 bg-gray-100/80 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 cursor-not-allowed select-none'
                />
                <Lock className='h-4 w-4 text-gray-400 absolute left-3 top-3' />
              </div>
              <p className='mt-1 text-[11px] text-gray-400'>
                This invitation is strictly linked to this email address.
              </p>
            </div>

            {/* Full Name Field (Pre-filled from invitation) */}
            <div>
              <label className='block text-xs font-semibold text-gray-700 mb-1'>
                Full Name
              </label>
              <div className='relative'>
                <input
                  type='text'
                  value={fullName}
                  disabled
                  readOnly
                  placeholder='Not provided'
                  className='w-full pl-9 pr-4 py-2.5 bg-gray-100/80 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 cursor-not-allowed select-none'
                />
                <Lock className='h-4 w-4 text-gray-400 absolute left-3 top-3' />
              </div>
              <p className='mt-1 text-[11px] text-gray-400'>
                Your name was set by the person who invited you. If it's wrong,
                ask them to send a new invite.
              </p>
            </div>

            {/* Password Field */}
            <div>
              <label className='block text-xs font-semibold text-gray-700 mb-1'>
                Create Password
              </label>
              <div className='relative'>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  placeholder='Enter a secure password'
                  required
                  className='w-full pl-4 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all outline-hidden'
                />
                <button
                  type='button'
                  onClick={onToggleShowPassword}
                  className='absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors'
                >
                  {showPassword ? (
                    <EyeOff className='h-4 w-4' />
                  ) : (
                    <Eye className='h-4 w-4' />
                  )}
                </button>
              </div>

              {/* Password Rule Chips */}
              {password.length > 0 && (
                <div className='mt-2.5 p-3 bg-gray-50 rounded-xl border border-gray-100 grid grid-cols-2 gap-2 animate-fade-in'>
                  <PasswordRuleChip met={rules.length} label='8+ Characters' />
                  <PasswordRuleChip
                    met={rules.uppercase}
                    label='Uppercase letter'
                  />
                  <PasswordRuleChip
                    met={rules.lowercase}
                    label='Lowercase letter'
                  />
                  <PasswordRuleChip met={rules.number} label='Number' />
                </div>
              )}
            </div>

            {/* Confirm Password Field */}
            <div>
              <label className='block text-xs font-semibold text-gray-700 mb-1'>
                Confirm Password
              </label>
              <div className='relative'>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => onConfirmPasswordChange(e.target.value)}
                  placeholder='Repeat your password'
                  required
                  className='w-full pl-4 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all outline-hidden'
                />
                <button
                  type='button'
                  onClick={onToggleShowConfirm}
                  className='absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors'
                >
                  {showConfirm ? (
                    <EyeOff className='h-4 w-4' />
                  ) : (
                    <Eye className='h-4 w-4' />
                  )}
                </button>
              </div>
            </div>

            {/* Submit CTA */}
            <div className='pt-2'>
              <button
                type='submit'
                disabled={
                  isSubmitting || !allRulesMet || password !== confirmPassword
                }
                className='w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-full text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-sm cursor-pointer'
              >
                {isSubmitting ? (
                  <>
                    <div className='h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin' />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account & Join Team</span>
                    <ArrowRight className='h-4 w-4' />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className='text-center pt-1 border-t border-gray-100'>
            <p className='text-[11px] text-gray-400'>
              By joining, your account is immediately verified with secure
              single-session access.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
