import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowRight, Clock, Check, Building2, Info } from 'lucide-react';
import OptimizedLogo from '@/components/ui/OptimizedLogo.tsx';
import type { TeamInvitation } from '@/types/index.ts';
import { getRoleInfo } from './invitationRoles.ts';

export function InvitationInboxView({
  invitations,
  userEmail,
  isFreeAgent,
  submittingInviteId,
  actionType,
  isSubmitting,
  onAcceptInvitation,
  onDeclineInvitation,
}: {
  invitations: TeamInvitation[];
  userEmail?: string;
  isFreeAgent: boolean;
  submittingInviteId: string | null;
  actionType: 'accept' | 'decline' | null;
  isSubmitting: boolean;
  onAcceptInvitation: (inv: TeamInvitation) => void;
  onDeclineInvitation: (invitationId: string) => void;
}) {
  const [nowMs] = useState(() => Date.now());

  return (
    <div className='min-h-screen bg-linear-to-b from-gray-50 to-primary-50/20 py-12 px-4 sm:px-6 lg:px-8'>
      <div className='max-w-xl mx-auto space-y-6'>
        <div className='text-center'>
          <OptimizedLogo size='md' className='mx-auto h-9' />
          <div className='mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-100'>
            <Clock className='h-3.5 w-3.5' />
            <span>
              Pending Team Invitation{invitations.length > 1 ? 's' : ''} (
              {invitations.length})
            </span>
          </div>
          <h1 className='mt-2 text-2xl font-extrabold text-gray-900 tracking-tight'>
            Review & Accept Invitations
          </h1>
          <p className='mt-1 text-xs text-gray-500'>
            You have been invited to join the following business workspace
            {invitations.length > 1 ? 's' : ''}.
          </p>
        </div>

        <div className='space-y-6'>
          {invitations.map((inv) => {
            const roleInfo = getRoleInfo(inv.role);
            const daysRemaining = Math.max(
              0,
              Math.ceil(
                (new Date(inv.expiresAt).getTime() - nowMs) /
                  (1000 * 60 * 60 * 24),
              ),
            );
            const isProcessingThis = submittingInviteId === inv.id;
            const isAccepting = isProcessingThis && actionType === 'accept';
            const isDeclining = isProcessingThis && actionType === 'decline';

            return (
              <div
                key={inv.id}
                className='bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-2xl sm:px-10 space-y-6 animate-fade-in'
              >
                {/* Business Header & Invited By */}
                <div className='flex items-center gap-3.5 pb-4 border-b border-gray-100'>
                  {inv.business?.logoUrl ? (
                    <img
                      src={inv.business.logoUrl}
                      alt={inv.business.businessName}
                      className='h-12 w-12 rounded-xl object-cover border border-gray-100'
                    />
                  ) : (
                    <div className='h-12 w-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center font-bold text-lg border border-primary-100'>
                      <Building2 className='h-6 w-6' />
                    </div>
                  )}
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h3 className='text-base font-bold text-gray-900 truncate'>
                        {inv.business?.businessName || 'Business Workspace'}
                      </h3>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${roleInfo.bg} ${roleInfo.color} ${roleInfo.border}`}
                      >
                        {roleInfo.label}
                      </span>
                    </div>
                    {inv.business?.ownerName && (
                      <p className='text-xs text-gray-500 mt-0.5'>
                        Invited by{' '}
                        <strong className='text-gray-700 font-medium'>
                          {inv.business.ownerName}
                        </strong>
                      </p>
                    )}
                  </div>
                </div>

                {/* Role Capabilities Preview */}
                <div
                  className={`p-4 rounded-xl border ${roleInfo.bg} ${roleInfo.border} space-y-1`}
                >
                  <div className='flex items-center gap-2'>
                    <Shield className={`h-4 w-4 ${roleInfo.color}`} />
                    <span className={`text-xs font-bold ${roleInfo.color}`}>
                      {roleInfo.label} Role Permissions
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
                      Joining makes this a team-member account. You won't be
                      able to register your own businesses with this email.
                    </p>
                  </div>
                )}

                {/* Active Account Identity Card */}
                <div className='p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between text-xs'>
                  <div className='min-w-0'>
                    <p className='text-[11px] font-medium text-gray-400'>
                      Signed in as
                    </p>
                    <p className='text-xs font-semibold text-gray-800 truncate'>
                      {userEmail}
                    </p>
                  </div>
                  <div className='flex items-center gap-2'>
                    <span className='inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100'>
                      <Check className='h-3 w-3' /> Verified
                    </span>
                    <span className='text-[11px] text-gray-400'>
                      Expires in {daysRemaining}d
                    </span>
                  </div>
                </div>

                {/* Action CTA Buttons */}
                <div className='space-y-2.5 pt-1'>
                  <button
                    type='button'
                    onClick={() => onAcceptInvitation(inv)}
                    disabled={isSubmitting || submittingInviteId !== null}
                    className='w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-full text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-sm cursor-pointer'
                  >
                    {isAccepting ? (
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
                    onClick={() => onDeclineInvitation(inv.id)}
                    disabled={isSubmitting || submittingInviteId !== null}
                    className='w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors disabled:opacity-50 cursor-pointer'
                  >
                    {isDeclining ? (
                      <>
                        <div className='h-3.5 w-3.5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin' />
                        <span>Declining...</span>
                      </>
                    ) : (
                      <span>Decline Invitation</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className='text-center pt-2'>
          <Link
            to='/dashboard'
            className='text-xs font-semibold text-gray-500 hover:text-gray-700'
          >
            ← Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
