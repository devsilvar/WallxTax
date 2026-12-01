import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useTeamStore } from '@/stores/team.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate';
import type {
  BusinessRole,
  BusinessMember,
  TeamInvitation,
} from '@/types/index.ts';
import { OVERRIDABLE_PERMS } from './teamRolesData.ts';
import {
  TeamSeatSummaryCard,
  TeamMembersRoster,
  TeamPendingInvitationsList,
} from './TeamRosterSections.tsx';
import {
  TeamInviteMemberModal,
  TeamEditMemberModal,
  TeamLeaveBusinessModal,
} from './TeamActionModals.tsx';

export default function TeamSettingsTab() {
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);
  const fetchBusinesses = useBusinessStore((s) => s.fetchBusinesses);
  const user = useAuthStore((s) => s.user);
  const { blockIfNeeded, writesBlocked } = useSubscriptionWriteGate();

  const {
    members,
    pendingInvitations,
    cap,
    fetchTeam,
    fetchRoleDefaults,
    roleDefaults,
    inviteMember,
    updateMember,
    removeMember,
    revokeInvitation,
    resendInvitation,
  } = useTeamStore();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<BusinessMember | null>(
    null,
  );
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);

  // Invite form state
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] =
    useState<Exclude<BusinessRole, 'owner'>>('sales_staff');
  const [showCustomPerms, setShowCustomPerms] = useState(false);
  const [customPerms, setCustomPerms] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit member modal state
  const [editFullName, setEditFullName] = useState('');
  const [editRole, setEditRole] = useState<BusinessRole>('sales_staff');
  const [editPerms, setEditPerms] = useState<Record<string, boolean>>({});

  const myRole =
    activeBusiness?.myRole ||
    (activeBusiness?.userId === user?.id ? 'owner' : 'viewer');
  const isOwner = myRole === 'owner';
  const canManageTeam = isOwner || myRole === 'manager';

  const getRoleDefaultsFor = useCallback(
    (role: string): Record<string, boolean> => {
      if (role === 'owner') return {};
      return roleDefaults?.[role] || {};
    },
    [roleDefaults]
  );

  useEffect(() => {
    if (activeBusiness?.id) {
      fetchTeam(activeBusiness.id);
      fetchRoleDefaults(activeBusiness.id);
    }
  }, [activeBusiness?.id, fetchTeam, fetchRoleDefaults]);

  const handleOpenInvite = () => {
    if (blockIfNeeded()) return;
    setInviteName('');
    setInviteEmail('');
    setInviteRole('sales_staff');
    setShowCustomPerms(false);
    setCustomPerms({ ...getRoleDefaultsFor('sales_staff') });
    setShowInviteModal(true);
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blockIfNeeded()) return;
    if (!activeBusiness?.id || !inviteEmail.trim() || !inviteName.trim()) return;

    setIsSubmitting(true);
    try {
      const overrides: Record<string, boolean> = {};
      const defaults = getRoleDefaultsFor(inviteRole);
      for (const { key } of OVERRIDABLE_PERMS) {
        if (
          typeof customPerms[key] === 'boolean' &&
          customPerms[key] !== defaults[key]
        ) {
          overrides[key] = customPerms[key];
        }
      }

      const payload: any = {
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        fullName: inviteName.trim(),
      };
      if (Object.keys(overrides).length > 0) {
        payload.permissions = overrides;
      }
      await inviteMember(activeBusiness.id, payload);
      toast.success(`Invitation sent to ${inviteEmail}`);
      setShowInviteModal(false);
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to send invitation',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (member: BusinessMember) => {
    if (blockIfNeeded()) return;
    setSelectedMember(member);
    const resolvedName =
      member.user.fullName ||
      (member.role === 'owner' ? activeBusiness?.ownerName : null) ||
      (member.permissions as any)?.memberName ||
      '';
    setEditFullName(resolvedName);
    setEditRole(member.role);
    const defaults = getRoleDefaultsFor(member.role);
    const memberPerms = (member.permissions as Record<string, any>) || {};
    const resolved: Record<string, boolean> = { ...defaults };
    for (const { key } of OVERRIDABLE_PERMS) {
      if (typeof memberPerms[key] === 'boolean') {
        resolved[key] = memberPerms[key];
      }
    }
    setEditPerms(resolved);
  };

  const handleSaveMember = async () => {
    if (blockIfNeeded()) return;
    if (!activeBusiness?.id || !selectedMember) return;
    const trimmedName = editFullName.trim();
    if (trimmedName.length > 0 && trimmedName.length < 2) {
      toast.error('Full name must be at least 2 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: {
        fullName?: string;
        role?: BusinessRole;
        permissions?: Record<string, boolean>;
      } = {};

      const currentResolvedName =
        selectedMember.user.fullName ||
        (selectedMember.role === 'owner' ? activeBusiness?.ownerName : null) ||
        (selectedMember.permissions as any)?.memberName ||
        '';

      if (trimmedName !== currentResolvedName) {
        payload.fullName = trimmedName;
      }

      const isSelf = selectedMember.userId === user?.id;
      const isTargetOwner = selectedMember.role === 'owner';
      const canChangeRoleAndPerms =
        canManageTeam &&
        !isTargetOwner &&
        !isSelf &&
        (isOwner || selectedMember.role !== 'manager');

      if (canChangeRoleAndPerms) {
        payload.role = editRole;
        const overrides: Record<string, boolean> = {};
        const defaults =
          editRole !== 'owner'
            ? getRoleDefaultsFor(editRole)
            : {};
        for (const { key } of OVERRIDABLE_PERMS) {
          if (
            typeof editPerms[key] === 'boolean' &&
            editPerms[key] !== defaults[key]
          ) {
            overrides[key] = editPerms[key];
          }
        }
        payload.permissions = overrides;
      }

      if (Object.keys(payload).length === 0) {
        setSelectedMember(null);
        return;
      }

      await updateMember(activeBusiness.id, selectedMember.id, payload);
      toast.success('Team member updated successfully');
      setSelectedMember(null);
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to update member',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveMember = async (member: BusinessMember) => {
    if (blockIfNeeded()) return;
    if (!activeBusiness?.id) return;
    if (
      !confirm(
        `Are you sure you want to remove ${member.user.email} from the team?`,
      )
    )
      return;

    try {
      await removeMember(activeBusiness.id, member.id);
      toast.success('Team member removed');
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to remove member',
      );
    }
  };

  const handleResendInvite = async (inv: TeamInvitation) => {
    if (blockIfNeeded()) return;
    if (!activeBusiness?.id) return;
    setResendingId(inv.id);
    try {
      await resendInvitation(activeBusiness.id, inv.id);
      toast.success(`Invitation resent to ${inv.email}`);
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to resend invitation',
      );
    } finally {
      setResendingId(null);
    }
  };

  const handleRevokeInvite = async (inv: TeamInvitation) => {
    if (blockIfNeeded()) return;
    if (!activeBusiness?.id) return;
    if (!confirm(`Revoke invitation for ${inv.email}?`)) return;

    try {
      await revokeInvitation(activeBusiness.id, inv.id);
      toast.success('Invitation revoked');
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to revoke invitation',
      );
    }
  };

  const handleSelfLeave = async () => {
    if (!activeBusiness?.id) return;
    const myMembership = members.find((m) => m.userId === user?.id);
    if (!myMembership) return;

    try {
      await removeMember(activeBusiness.id, myMembership.id);
      toast.success('You have left the business team');
      setShowLeaveModal(false);
      await fetchBusinesses(true);
      window.location.href = '/dashboard';
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to leave business',
      );
    }
  };

  const activeInvitedCount =
    cap?.activeInvitedCount ?? members.filter((m) => m.role !== 'owner').length;
  const pendingCount = cap?.pendingCount ?? pendingInvitations.length;
  const maxSeats = cap?.maxInvitedMembers ?? 3;
  const isUnlimited = maxSeats === -1 || maxSeats >= 999999;
  const displayMax = isUnlimited ? 'Unlimited' : String(maxSeats);
  const remainingSlots =
    cap?.remainingSlots ??
    (isUnlimited ? 999999 : Math.max(0, maxSeats - activeInvitedCount - pendingCount));

  return (
    <div className='space-y-6'>
      <TeamSeatSummaryCard
        businessName={activeBusiness?.businessName}
        activeInvitedCount={activeInvitedCount}
        pendingCount={pendingCount}
        maxSeats={maxSeats}
        isUnlimited={isUnlimited}
        displayMax={displayMax}
        remainingSlots={remainingSlots}
        isOwner={isOwner}
        canManageTeam={canManageTeam}
        writesBlocked={writesBlocked}
        onOpenLeaveModal={() => setShowLeaveModal(true)}
        onOpenInvite={handleOpenInvite}
      />

      <TeamMembersRoster
        members={members}
        currentUserId={user?.id}
        ownerName={activeBusiness?.ownerName}
        isOwner={isOwner}
        canManageTeam={canManageTeam}
        onOpenEdit={handleOpenEdit}
        onRemoveMember={handleRemoveMember}
      />

      <TeamPendingInvitationsList
        pendingInvitations={pendingInvitations}
        canManageTeam={canManageTeam}
        resendingId={resendingId}
        onResendInvite={handleResendInvite}
        onRevokeInvite={handleRevokeInvite}
      />

      {showInviteModal && (
        <TeamInviteMemberModal
          inviteName={inviteName}
          inviteEmail={inviteEmail}
          inviteRole={inviteRole}
          showCustomPerms={showCustomPerms}
          customPerms={customPerms}
          isSubmitting={isSubmitting}
          getRoleDefaultsFor={getRoleDefaultsFor}
          onInviteNameChange={setInviteName}
          onInviteEmailChange={setInviteEmail}
          onSelectRole={(role, defaults) => {
            setInviteRole(role);
            setCustomPerms(defaults);
          }}
          onToggleCustomPerms={() => setShowCustomPerms(!showCustomPerms)}
          onCustomPermsChange={setCustomPerms}
          onClose={() => setShowInviteModal(false)}
          onSubmit={handleSendInvite}
        />
      )}

      {selectedMember && (
        <TeamEditMemberModal
          selectedMember={selectedMember}
          currentUserId={user?.id}
          isOwner={isOwner}
          editFullName={editFullName}
          editRole={editRole}
          editPerms={editPerms}
          isSubmitting={isSubmitting}
          getRoleDefaultsFor={getRoleDefaultsFor}
          onEditFullNameChange={setEditFullName}
          onRoleChange={(role, defaults) => {
            setEditRole(role);
            if (defaults) {
              setEditPerms(defaults);
            }
          }}
          onEditPermsChange={setEditPerms}
          onClose={() => setSelectedMember(null)}
          onSave={handleSaveMember}
        />
      )}

      {showLeaveModal && (
        <TeamLeaveBusinessModal
          businessName={activeBusiness?.businessName}
          onClose={() => setShowLeaveModal(false)}
          onConfirmLeave={handleSelfLeave}
        />
      )}
    </div>
  );
}
