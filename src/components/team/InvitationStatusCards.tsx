import { Link } from 'react-router-dom';
import {
  CheckCircle,
  ArrowRight,
  Clock,
  AlertTriangle,
  Mail,
  LogIn,
  LogOut,
} from 'lucide-react';
import OptimizedLogo from '@/components/ui/OptimizedLogo.tsx';

export function InvitationSuccessCard({
  businessName,
  onEnterDashboard,
}: {
  businessName: string;
  onEnterDashboard: () => void;
}) {
  return (
    <div className='min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8'>
      <div className='sm:mx-auto sm:w-full sm:max-w-md'>
        <div className='bg-white rounded-2xl p-8 border border-emerald-100 shadow-xl text-center space-y-4 animate-fade-in'>
          <div className='h-16 w-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-500/10'>
            <CheckCircle className='h-10 w-10' />
          </div>
          <h2 className='text-2xl font-extrabold text-gray-900 tracking-tight'>
            Welcome to {businessName}!
          </h2>
          <p className='text-sm text-gray-600'>
            Your workspace access is configured. Directing you to your team
            workspace...
          </p>
          <div className='h-2 w-48 bg-emerald-100 rounded-full mx-auto overflow-hidden mt-2'>
            <div className='h-full bg-emerald-600 rounded-full animate-progress' />
          </div>
          <div className='pt-2'>
            <button
              type='button'
              onClick={onEnterDashboard}
              className='inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 active:scale-[0.98] transition-all shadow-sm cursor-pointer'
            >
              <span>Enter Dashboard Now</span>
              <ArrowRight className='h-3.5 w-3.5' />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InvitationLoadingCard({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className='min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8'>
      <div className='sm:mx-auto sm:w-full sm:max-w-md text-center space-y-4'>
        <OptimizedLogo size='md' className='mx-auto h-10 animate-pulse' />
        <h2 className='text-xl font-bold text-gray-900'>{title}</h2>
        <p className='text-xs text-gray-500'>{subtitle}</p>
        <div className='h-2 w-48 bg-gray-200 rounded-full mx-auto overflow-hidden'>
          <div className='h-full bg-primary-600 rounded-full animate-progress' />
        </div>
      </div>
    </div>
  );
}

export function InvitationInvalidCard({
  title,
  description,
  isAuthenticated,
}: {
  title: string;
  description: string;
  isAuthenticated: boolean;
}) {
  return (
    <div className='min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8'>
      <div className='sm:mx-auto sm:w-full sm:max-w-md text-center'>
        <OptimizedLogo size='md' className='mx-auto h-9' />
      </div>

      <div className='mt-8 sm:mx-auto sm:w-full sm:max-w-md'>
        <div className='bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-2xl sm:px-10 text-center space-y-5'>
          <div className='h-14 w-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto ring-8 ring-rose-500/10'>
            <AlertTriangle className='h-7 w-7' />
          </div>
          <h2 className='text-xl font-bold text-gray-900'>{title}</h2>
          <p className='text-sm text-gray-600 leading-relaxed'>{description}</p>

          <div className='pt-2'>
            {isAuthenticated ? (
              <Link
                to='/dashboard'
                className='w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-transparent rounded-xl text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 transition-colors shadow-sm'
              >
                Go to Dashboard
              </Link>
            ) : (
              <Link
                to='/login'
                className='w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-transparent rounded-xl text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 transition-colors shadow-sm'
              >
                Go to Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function InvitationAccountMismatchCard({
  signedInEmail,
  inviteEmail,
  onSignOut,
}: {
  signedInEmail?: string;
  inviteEmail?: string;
  onSignOut: () => void;
}) {
  return (
    <div className='min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8'>
      <div className='sm:mx-auto sm:w-full sm:max-w-md text-center'>
        <OptimizedLogo size='md' className='mx-auto h-9' />
      </div>

      <div className='mt-8 sm:mx-auto sm:w-full sm:max-w-md'>
        <div className='bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-2xl sm:px-10 text-center space-y-5'>
          <div className='h-14 w-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto ring-8 ring-amber-500/10'>
            <AlertTriangle className='h-7 w-7' />
          </div>
          <h2 className='text-xl font-bold text-gray-900'>Account Mismatch</h2>
          <p className='text-sm text-gray-600 leading-relaxed'>
            You are currently signed in as{' '}
            <strong className='text-gray-900'>{signedInEmail}</strong>, but this
            invitation was sent to{' '}
            <strong className='text-primary-700'>{inviteEmail}</strong>.
          </p>

          <div className='pt-2 space-y-2'>
            <button
              type='button'
              onClick={onSignOut}
              className='w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-transparent rounded-full text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 transition-colors shadow-sm cursor-pointer'
            >
              <LogOut className='h-4 w-4' />
              <span>Sign Out & Switch Account</span>
            </button>
            <Link
              to='/dashboard'
              className='w-full flex items-center justify-center py-2 text-xs font-semibold text-gray-500 hover:text-gray-700'
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InvitationUnauthenticatedCard() {
  return (
    <div className='min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8'>
      <div className='sm:mx-auto sm:w-full sm:max-w-md text-center'>
        <OptimizedLogo size='md' className='mx-auto h-10' />
        <h2 className='mt-6 text-2xl font-extrabold text-gray-900 tracking-tight'>
          Team Invitations
        </h2>
        <p className='mt-2 text-sm text-gray-600'>
          Please sign in to your account to review and accept your pending team
          invitations.
        </p>
      </div>

      <div className='mt-8 sm:mx-auto sm:w-full sm:max-w-md'>
        <div className='bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-2xl sm:px-10 text-center space-y-4'>
          <div className='h-12 w-12 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center mx-auto'>
            <Mail className='h-6 w-6' />
          </div>
          <p className='text-xs text-gray-500'>
            Have an existing account? Sign in below to access your workspace
            invitations.
          </p>
          <Link
            to='/login?redirect=/invite'
            className='w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-transparent rounded-xl text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 transition-colors shadow-sm'
          >
            <LogIn className='h-4 w-4' />
            <span>Sign In to Review</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function InvitationEmptyInboxCard() {
  return (
    <div className='min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8'>
      <div className='sm:mx-auto sm:w-full sm:max-w-md text-center'>
        <OptimizedLogo size='md' className='mx-auto h-9' />
        <div className='mt-8 bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-2xl sm:px-10 text-center space-y-4'>
          <div className='h-12 w-12 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center mx-auto'>
            <Clock className='h-6 w-6' />
          </div>
          <h2 className='text-lg font-bold text-gray-900'>
            No Pending Invitations
          </h2>
          <p className='text-xs text-gray-500'>
            You don't have any pending team invitations at this time. When a
            business invites you to collaborate, it will appear here.
          </p>
          <div className='pt-2'>
            <Link
              to='/dashboard'
              className='inline-flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors'
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
