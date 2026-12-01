import { useState } from 'react';
import {
  Users,
  UserPlus,
  Mail,
  Shield,
  Trash2,
  Clock,
  LogOut,
  Edit2,
} from 'lucide-react';
import type {
  BusinessRole,
  BusinessMember,
  TeamInvitation,
} from '@/types/index.ts';
import { ROLE_INFO } from './teamRolesData.ts';

export function TeamSeatSummaryCard({
  businessName,
  activeInvitedCount,
  pendingCount,
  maxSeats,
  isUnlimited,
  displayMax,
  remainingSlots,
  isOwner,
  canManageTeam,
  writesBlocked,
  onOpenLeaveModal,
  onOpenInvite,
}: {
  businessName?: string;
  activeInvitedCount: number;
  pendingCount: number;
  maxSeats: number;
  isUnlimited: boolean;
  displayMax: string;
  remainingSlots: number;
  isOwner: boolean;
  canManageTeam: boolean;
  writesBlocked: boolean;
  onOpenLeaveModal: () => void;
  onOpenInvite: () => void;
}) {
  return (
    <div className='bg-white rounded-2xl border border-gray-100 p-6 shadow-sm'>
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <h2 className='text-lg font-bold text-gray-900'>Team & Roles</h2>
            <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-100'>
              {isUnlimited
                ? `${activeInvitedCount} Seats Used`
                : `${activeInvitedCount} of ${displayMax} Seats Used`}
            </span>
          </div>
          <p className='text-sm text-gray-500 mt-1'>
            {isUnlimited
              ? `Invite staff members, managers, or accountants to collaborate on ${businessName} — no cap on your plan.`
              : `Invite up to ${displayMax} staff members, managers, or accountants to collaborate on ${businessName}.`}
          </p>
        </div>

        <div className='flex items-center gap-2'>
          {!isOwner && (
            <button
              onClick={onOpenLeaveModal}
              className='inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors'
            >
              <LogOut className='h-3.5 w-3.5' />
              Leave Business
            </button>
          )}

          {canManageTeam && (
            <button
              onClick={onOpenInvite}
              disabled={remainingSlots <= 0 || writesBlocked}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl shadow-sm transition-all ${
                remainingSlots <= 0 || writesBlocked
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-primary-600 text-white hover:bg-primary-700 active:scale-[0.98]'
              }`}
            >
              <UserPlus className='h-4 w-4' />
              Invite Member
            </button>
          )}
        </div>
      </div>

      {/* Seat Usage Progress Bar */}
      <div className='mt-5 pt-4 border-t border-gray-50'>
        <div className='flex items-center justify-between text-xs text-gray-500 mb-1.5'>
          <span>Seat Capacity</span>
          <span>
            {remainingSlots > 0
              ? `${remainingSlots} seat${remainingSlots > 1 ? 's' : ''} available`
              : 'Team seat cap reached'}
          </span>
        </div>
        <div className='w-full bg-gray-100 rounded-full h-2 overflow-hidden flex'>
          <div
            className='bg-primary-600 h-full transition-all duration-300'
            style={{
              width: `${isUnlimited ? 100 : (activeInvitedCount / maxSeats) * 100}%`,
            }}
            title={`${activeInvitedCount} active member(s)`}
          />
          <div
            className='bg-amber-400 h-full transition-all duration-300'
            style={{
              width: `${isUnlimited ? 0 : (pendingCount / maxSeats) * 100}%`,
            }}
            title={`${pendingCount} pending invitation(s)`}
          />
        </div>
        <div className='flex items-center gap-4 text-[11px] text-gray-400 mt-2'>
          <div className='flex items-center gap-1.5'>
            <span className='h-2 w-2 rounded-full bg-primary-600 inline-block' />
            <span>Active Invited ({activeInvitedCount})</span>
          </div>
          <div className='flex items-center gap-1.5'>
            <span className='h-2 w-2 rounded-full bg-amber-400 inline-block' />
            <span>Pending Invites ({pendingCount})</span>
          </div>
          <span className='text-gray-300'>•</span>
          <span>
            Owner is exempt from the {displayMax.toLowerCase()}-seat cap
          </span>
        </div>
      </div>
    </div>
  );
}

export function TeamMembersRoster({
  members,
  currentUserId,
  ownerName,
  isOwner,
  canManageTeam,
  onOpenEdit,
  onRemoveMember,
}: {
  members: BusinessMember[];
  currentUserId?: string;
  ownerName?: string;
  isOwner: boolean;
  canManageTeam: boolean;
  onOpenEdit: (member: BusinessMember) => void;
  onRemoveMember: (member: BusinessMember) => void;
}) {
  return (
    <div className='bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm'>
      <div className='px-6 py-4 border-b border-gray-100 flex items-center justify-between'>
        <h3 className='text-sm font-bold text-gray-900 flex items-center gap-2'>
          <Users className='h-4 w-4 text-gray-400' />
          Active Team Members ({members.length})
        </h3>
      </div>

      <div className='divide-y divide-gray-50'>
        {members.map((member) => {
          const roleConfig =
            member.role === 'owner'
              ? {
                  label: 'Owner',
                  color: 'text-purple-700',
                  bg: 'bg-purple-50',
                  border: 'border-purple-200',
                }
              : ROLE_INFO[member.role as Exclude<BusinessRole, 'owner'>];

          const isCurrentCaller = member.userId === currentUserId;
          const isTargetOwner = member.role === 'owner';
          const memberName =
            member.user.fullName ||
            (isTargetOwner ? ownerName : null) ||
            (member.permissions as { memberName?: string } | undefined)
              ?.memberName ||
            '';

          const canModifyRoleOrPerms =
            canManageTeam &&
            !isTargetOwner &&
            !isCurrentCaller &&
            (isOwner || member.role !== 'manager');

          const canEditName =
            isCurrentCaller ||
            isOwner ||
            (canManageTeam && !isTargetOwner && member.role !== 'manager');

          const canEditMember = canEditName || canModifyRoleOrPerms;
          const canRemoveMember = canModifyRoleOrPerms;

          return (
            <div
              key={member.id}
              className='px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/50 transition-colors'
            >
              <div className='flex items-center gap-3.5'>
                <div className='h-10 w-10 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center font-bold text-sm text-gray-700 shrink-0'>
                  {(memberName || member.user.email).charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className='flex items-center gap-2'>
                    {memberName ? (
                      canEditName ? (
                        <button
                          type='button'
                          onClick={() => onOpenEdit(member)}
                          className='group flex items-center gap-1.5 text-left text-sm font-semibold text-gray-900 hover:text-primary-600 transition-colors cursor-pointer'
                          title='Click to edit name'
                        >
                          <span>{memberName}</span>
                          <Edit2 className='h-3.5 w-3.5 text-gray-400 group-hover:text-primary-600 transition-colors opacity-70 group-hover:opacity-100' />
                        </button>
                      ) : (
                        <span className='text-sm font-semibold text-gray-900'>
                          {memberName}
                        </span>
                      )
                    ) : canEditName ? (
                      <button
                        type='button'
                        onClick={() => onOpenEdit(member)}
                        className='group inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100/80 px-2 py-0.5 rounded-md transition-colors border border-primary-200/60 cursor-pointer'
                        title='Click to set full name'
                      >
                        <span>+ Add Full Name</span>
                        <Edit2 className='h-3 w-3 text-primary-500' />
                      </button>
                    ) : (
                      <span className='text-xs italic text-gray-400'>
                        (No name set)
                      </span>
                    )}
                    {isCurrentCaller && (
                      <span className='text-[11px] font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full'>
                        You
                      </span>
                    )}
                  </div>
                  <p className='text-xs text-gray-500 font-mono mt-0.5'>
                    {member.user.email}
                  </p>
                  <div className='flex items-center gap-3 text-xs text-gray-400 mt-0.5'>
                    <span>
                      Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </span>
                    {member.permissions &&
                      Object.keys(member.permissions).length > 0 && (
                        <span className='text-primary-600 font-medium'>
                          Custom permissions applied
                        </span>
                      )}
                  </div>
                </div>
              </div>

              <div className='flex items-center gap-3 self-end sm:self-center'>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${roleConfig.bg} ${roleConfig.color} ${roleConfig.border}`}
                >
                  <Shield className='h-3 w-3 mr-1' />
                  {roleConfig.label}
                </span>

                <div className='flex items-center gap-1'>
                  {canEditMember && (
                    <button
                      onClick={() => onOpenEdit(member)}
                      className='p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer'
                      title={
                        canModifyRoleOrPerms
                          ? 'Edit Member Name, Role & Permissions'
                          : 'Edit Full Name'
                      }
                    >
                      <Edit2 className='h-4 w-4' />
                    </button>
                  )}
                  {canRemoveMember && (
                    <button
                      onClick={() => onRemoveMember(member)}
                      className='p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer'
                      title='Remove Member'
                    >
                      <Trash2 className='h-4 w-4' />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TeamPendingInvitationsList({
  pendingInvitations,
  canManageTeam,
  resendingId,
  onResendInvite,
  onRevokeInvite,
}: {
  pendingInvitations: TeamInvitation[];
  canManageTeam: boolean;
  resendingId: string | null;
  onResendInvite: (inv: TeamInvitation) => void;
  onRevokeInvite: (inv: TeamInvitation) => void;
}) {
  const [nowMs] = useState(() => Date.now());

  if (pendingInvitations.length === 0) return null;

  return (
    <div className='bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm'>
      <div className='px-6 py-4 border-b border-gray-100 flex items-center justify-between'>
        <h3 className='text-sm font-bold text-gray-900 flex items-center gap-2'>
          <Clock className='h-4 w-4 text-amber-500' />
          Pending Invitations ({pendingInvitations.length})
        </h3>
      </div>

      <div className='divide-y divide-gray-50'>
        {pendingInvitations.map((inv) => {
          const roleConfig =
            ROLE_INFO[inv.role as Exclude<BusinessRole, 'owner'>];
          const daysLeft = Math.ceil(
            (new Date(inv.expiresAt).getTime() - nowMs) /
              (1000 * 60 * 60 * 24),
          );

          return (
            <div
              key={inv.id}
              className='px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/50 transition-colors'
            >
              <div className='flex items-center gap-3'>
                <div className='h-8 w-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0'>
                  <Mail className='h-4 w-4' />
                </div>
                <div>
                  <span className='text-sm font-medium text-gray-900'>
                    {inv.fullName || inv.email}
                  </span>
                  {inv.fullName && (
                    <p className='text-xs text-gray-500 font-mono'>
                      {inv.email}
                    </p>
                  )}
                  <p className='text-xs text-gray-400'>
                    Expires in {daysLeft} day{daysLeft === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              <div className='flex items-center gap-3 self-end sm:self-center'>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${roleConfig.bg} ${roleConfig.color} ${roleConfig.border}`}
                >
                  {roleConfig.label}
                </span>

                {canManageTeam && (
                  <div className='flex items-center gap-1.5'>
                    <button
                      onClick={() => onResendInvite(inv)}
                      disabled={resendingId === inv.id}
                      className='text-xs font-semibold text-primary-600 hover:text-primary-700 px-2.5 py-1 rounded-lg hover:bg-primary-50 transition-colors disabled:opacity-50'
                    >
                      {resendingId === inv.id ? 'Resending...' : 'Resend'}
                    </button>
                    <button
                      onClick={() => onRevokeInvite(inv)}
                      className='text-xs font-semibold text-rose-600 hover:text-rose-700 px-2.5 py-1 rounded-lg hover:bg-rose-50 transition-colors'
                    >
                      Revoke
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
