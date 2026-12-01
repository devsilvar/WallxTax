import type { FormEvent } from 'react';
import {
  Shield,
  ArrowRight,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertTriangle,
  Building2,
  LogIn,
  Info,
} from 'lucide-react';
import OptimizedLogo from '@/components/ui/OptimizedLogo.tsx';
import type { RoleInfo } from './invitationRoles.ts';

export function InvitationAcceptExistingCard({
  businessName,
  roleInfo,
  isFreeAgent,
  userEmail,
  isSubmitting,
  onAccept,
  onDecline,
}: {
  businessName?: string;
  roleInfo: RoleInfo;
  isFreeAgent: boolean;
  userEmail?: string;
  isSubmitting: boolean;
  onAccept: () => void;
  onDecline: () => void;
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
          Accept this invitation to join with your existing account.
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

          {/* Free Agent Account Notice */}
          {isFreeAgent && (
            <div className='p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-amber-900 space-y-1 text-xs'>
              <div className='flex items-center gap-1.5 font-semibold text-amber-800'>
                <Info className='h-4 w-4 shrink-0 text-amber-600' />
                <span>Account Notice</span>
              </div>
              <p className='leading-relaxed'>
                Joining makes this a team-member account. You won't be able to
                register your own businesses with this email.
              </p>
            </div>
          )}

          {/* Active Account Identity Card */}
          <div className='p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between'>
            <div className='min-w-0'>
              <p className='text-[11px] font-medium text-gray-400'>
                Signed in as
              </p>
              <p className='text-xs font-semibold text-gray-800 truncate'>
                {userEmail}
              </p>
            </div>
            <span className='inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100'>
              <Check className='h-3 w-3' /> Verified
            </span>
          </div>

          {/* Action CTA Buttons */}
          <div className='space-y-2.5 pt-1'>
            <button
              type='button'
              onClick={onAccept}
              disabled={isSubmitting}
              className='w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-full text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-sm cursor-pointer'
            >
              {isSubmitting ? (
                <>
                  <div className='h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin' />
                  <span>Accepting...</span>
                </>
              ) : (
                <>
                  <span>Accept & Join Workspace</span>
                  <ArrowRight className='h-4 w-4' />
                </>
              )}
            </button>

            <button
              type='button'
              onClick={onDecline}
              disabled={isSubmitting}
              className='w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors disabled:opacity-50 cursor-pointer'
            >
              Decline Invitation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InvitationInlineLoginCard({
  businessName,
  inviteEmail,
  roleInfo,
  loginError,
  loginPassword,
  showLoginPassword,
  isLoggingIn,
  onLoginPasswordChange,
  onToggleShowLoginPassword,
  onSubmit,
}: {
  businessName?: string;
  inviteEmail?: string;
  roleInfo: RoleInfo;
  loginError: string | null;
  loginPassword: string;
  showLoginPassword: boolean;
  isLoggingIn: boolean;
  onLoginPasswordChange: (value: string) => void;
  onToggleShowLoginPassword: () => void;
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
          Sign In to Accept
        </h2>
        <p className='mt-1 text-xs text-gray-500'>
          An account already exists for {inviteEmail}. Sign in to join as{' '}
          {roleInfo.label}.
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

          {loginError && (
            <div className='p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2'>
              <AlertTriangle className='h-4 w-4 text-rose-600 shrink-0 mt-0.5' />
              <div className='leading-relaxed'>{loginError}</div>
            </div>
          )}

          <form onSubmit={onSubmit} className='space-y-4'>
            {/* Read-Only Email Field */}
            <div>
              <label className='block text-xs font-semibold text-gray-700 mb-1'>
                Account Email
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
            </div>

            {/* Password Field */}
            <div>
              <label className='block text-xs font-semibold text-gray-700 mb-1'>
                Password
              </label>
              <div className='relative'>
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => onLoginPasswordChange(e.target.value)}
                  placeholder='Enter your password'
                  required
                  className='w-full pl-4 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all outline-hidden'
                />
                <button
                  type='button'
                  onClick={onToggleShowLoginPassword}
                  className='absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors'
                >
                  {showLoginPassword ? (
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
                disabled={isLoggingIn || !loginPassword}
                className='w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-full text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-sm cursor-pointer'
              >
                {isLoggingIn ? (
                  <>
                    <div className='h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin' />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <LogIn className='h-4 w-4' />
                    <span>Sign In to Continue</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
