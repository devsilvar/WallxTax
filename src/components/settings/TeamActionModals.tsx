import type { FormEvent } from 'react';
import {
  UserPlus,
  Shield,
  CheckCircle,
  AlertTriangle,
  X,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import type { BusinessRole, BusinessMember } from '@/types/index.ts';
import {
  ROLE_INFO,
  OVERRIDABLE_PERMS,
  isPermImplied,
  updatePermWithImplications,
} from './teamRolesData.ts';

export function TeamInviteMemberModal({
  inviteName,
  inviteEmail,
  inviteRole,
  showCustomPerms,
  customPerms,
  isSubmitting,
  getRoleDefaultsFor,
  onInviteNameChange,
  onInviteEmailChange,
  onSelectRole,
  onToggleCustomPerms,
  onCustomPermsChange,
  onClose,
  onSubmit,
}: {
  inviteName: string;
  inviteEmail: string;
  inviteRole: Exclude<BusinessRole, 'owner'>;
  showCustomPerms: boolean;
  customPerms: Record<string, boolean>;
  isSubmitting: boolean;
  getRoleDefaultsFor: (role: string) => Record<string, boolean>;
  onInviteNameChange: (value: string) => void;
  onInviteEmailChange: (value: string) => void;
  onSelectRole: (
    role: Exclude<BusinessRole, 'owner'>,
    defaults: Record<string, boolean>,
  ) => void;
  onToggleCustomPerms: () => void;
  onCustomPermsChange: (perms: Record<string, boolean>) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}) {
  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-xs'>
      <div className='bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-100 max-h-[90vh] overflow-y-auto'>
        <div className='flex items-center justify-between pb-4 border-b border-gray-100'>
          <div className='flex items-center gap-2'>
            <div className='h-9 w-9 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center'>
              <UserPlus className='h-5 w-5' />
            </div>
            <div>
              <h3 className='text-base font-bold text-gray-900'>
                Invite Team Member
              </h3>
              <p className='text-xs text-gray-500'>
                Send an invitation link via email
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className='text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        <form onSubmit={onSubmit} className='mt-5 space-y-4'>
          <div>
            <label className='block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5'>
              Full Name
            </label>
            <input
              type='text'
              required
              placeholder='e.g. Adeola Johnson'
              value={inviteName}
              onChange={(e) => onInviteNameChange(e.target.value)}
              className='w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500'
            />
          </div>

          <div>
            <label className='block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5'>
              Email Address
            </label>
            <input
              type='email'
              required
              placeholder='colleague@example.com'
              value={inviteEmail}
              onChange={(e) => onInviteEmailChange(e.target.value)}
              className='w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500'
            />
          </div>

          <div>
            <label className='block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2'>
              Select Role
            </label>
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
              {(
                ['sales_staff', 'accountant', 'manager', 'viewer'] as const
              ).map((r) => {
                const info = ROLE_INFO[r];
                const isSelected = inviteRole === r;
                return (
                  <div
                    key={r}
                    onClick={() => onSelectRole(r, { ...getRoleDefaultsFor(r) })}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-primary-600 bg-primary-50/30'
                        : 'border-gray-100 hover:border-gray-200 bg-white'
                    }`}
                  >
                    <div className='flex items-center justify-between mb-1'>
                      <span className='text-xs font-bold text-gray-900'>
                        {info.label}
                      </span>
                      <span
                        className={`h-3 w-3 rounded-full border flex items-center justify-center ${
                          isSelected
                            ? 'border-primary-600 bg-primary-600'
                            : 'border-gray-300'
                        }`}
                      >
                        {isSelected && (
                          <span className='h-1.5 w-1.5 rounded-full bg-white' />
                        )}
                      </span>
                    </div>
                    <p className='text-[11px] text-gray-500 leading-tight'>
                      {info.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Role Capability Preview */}
          <div className='p-3.5 bg-gray-50 rounded-xl border border-gray-100'>
            <p className='text-xs font-semibold text-gray-700 mb-1.5'>
              Included capabilities for {ROLE_INFO[inviteRole].label}:
            </p>
            <ul className='text-xs text-gray-600 space-y-1'>
              {ROLE_INFO[inviteRole].capabilities.map((c, i) => (
                <li key={i} className='flex items-center gap-1.5'>
                  <CheckCircle className='h-3 w-3 text-emerald-600 shrink-0' />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Collapsible Granular Permission Overrides */}
          <div className='border border-gray-100 rounded-xl overflow-hidden'>
            <button
              type='button'
              onClick={onToggleCustomPerms}
              className='w-full px-4 py-2.5 bg-gray-50/50 flex items-center justify-between text-xs font-semibold text-gray-700 hover:bg-gray-100/50 transition-colors'
            >
              <span className='flex items-center gap-1.5'>
                <Shield className='h-3.5 w-3.5 text-gray-400' />
                Customize Additional Permissions (Optional)
              </span>
              {showCustomPerms ? (
                <ChevronDown className='h-4 w-4' />
              ) : (
                <ChevronRight className='h-4 w-4' />
              )}
            </button>

            {showCustomPerms && (
              <div className='p-4 bg-white border-t border-gray-100 max-h-48 overflow-y-auto divide-y divide-gray-50'>
                {OVERRIDABLE_PERMS.map(({ key, label }) => {
                  const implied = isPermImplied(customPerms, key);
                  const isChecked = implied || (customPerms[key] ?? false);
                  return (
                    <label
                      key={key}
                      className={`flex items-center justify-between py-2 text-xs ${
                        implied ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                      }`}
                      title={
                        implied
                          ? 'Implied by enabled action permission'
                          : undefined
                      }
                    >
                      <span className='text-gray-700'>
                        {label}
                        {implied && (
                          <span className='ml-2 text-[10px] text-primary-600 font-medium'>
                            (implied)
                          </span>
                        )}
                      </span>
                      <input
                        type='checkbox'
                        checked={isChecked}
                        disabled={implied}
                        onChange={(e) =>
                          onCustomPermsChange(
                            updatePermWithImplications(
                              customPerms,
                              key,
                              e.target.checked,
                            ),
                          )
                        }
                        className='rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 disabled:opacity-60'
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className='flex items-center justify-end gap-2 pt-3 border-t border-gray-100'>
            <button
              type='button'
              onClick={onClose}
              className='px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={isSubmitting}
              className='px-5 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-colors disabled:opacity-50'
            >
              {isSubmitting ? 'Sending...' : 'Send Invitation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TeamEditMemberModal({
  selectedMember,
  currentUserId,
  isOwner,
  editFullName,
  editRole,
  editPerms,
  isSubmitting,
  getRoleDefaultsFor,
  onEditFullNameChange,
  onRoleChange,
  onEditPermsChange,
  onClose,
  onSave,
}: {
  selectedMember: BusinessMember;
  currentUserId?: string;
  isOwner: boolean;
  editFullName: string;
  editRole: BusinessRole;
  editPerms: Record<string, boolean>;
  isSubmitting: boolean;
  getRoleDefaultsFor: (role: string) => Record<string, boolean>;
  onEditFullNameChange: (value: string) => void;
  onRoleChange: (
    role: BusinessRole,
    defaults?: Record<string, boolean>,
  ) => void;
  onEditPermsChange: (perms: Record<string, boolean>) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-xs'>
      <div className='bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100 max-h-[90vh] overflow-y-auto'>
        <div className='flex items-center justify-between pb-3 border-b border-gray-100'>
          <div>
            <h3 className='text-base font-bold text-gray-900'>
              {selectedMember.userId === currentUserId
                ? selectedMember.role === 'owner'
                  ? 'Edit Owner Name'
                  : 'Edit Your Profile Name'
                : 'Edit Team Member'}
            </h3>
            <p className='text-xs text-gray-500 font-mono'>
              {selectedMember.user.email}
            </p>
          </div>
          <button
            onClick={onClose}
            className='text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        <div className='mt-4 space-y-4'>
          <div>
            <label className='block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5'>
              Full Name
            </label>
            <input
              type='text'
              value={editFullName}
              onChange={(e) => onEditFullNameChange(e.target.value)}
              placeholder='e.g. Adebayo Ogunlesi'
              maxLength={100}
              className='w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500'
              autoFocus
            />
            <p className='text-[11px] text-gray-400 mt-1'>
              This name is displayed across the team roster, dashboard
              greetings, and activity logs.
            </p>
          </div>

          {selectedMember.role === 'owner' ? (
            <div className='p-3 bg-purple-50 border border-purple-200 rounded-xl text-xs text-purple-800 flex items-center gap-2.5'>
              <Shield className='h-4 w-4 text-purple-600 shrink-0' />
              <span>
                The business owner holds permanent, full permissions. Role and
                permissions cannot be changed.
              </span>
            </div>
          ) : selectedMember.userId === currentUserId ? (
            <div className='p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-center gap-2.5'>
              <Shield className='h-4 w-4 text-blue-600 shrink-0' />
              <span>
                You cannot modify your own role or permissions. Contact the
                business owner to request permission changes.
              </span>
            </div>
          ) : (
            <>
              <div>
                <label className='block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5'>
                  Business Role
                </label>
                <select
                  value={editRole}
                  onChange={(e) => {
                    const newRole = e.target.value as BusinessRole;
                    onRoleChange(
                      newRole,
                      newRole !== 'owner'
                        ? { ...getRoleDefaultsFor(newRole) }
                        : undefined,
                    );
                  }}
                  className='w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20'
                >
                  <option value='sales_staff'>Sales Staff</option>
                  <option value='accountant'>Accountant</option>
                  {isOwner && <option value='manager'>Manager</option>}
                  <option value='viewer'>Viewer</option>
                </select>
              </div>

              <div>
                <label className='block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2'>
                  Permission Overrides
                </label>
                <div className='max-h-48 overflow-y-auto divide-y divide-gray-100 border border-gray-100 rounded-xl p-3 bg-gray-50/50'>
                  {OVERRIDABLE_PERMS.map(({ key, label }) => {
                    const implied = isPermImplied(editPerms, key);
                    const isChecked = implied || (editPerms[key] ?? false);
                    return (
                      <label
                        key={key}
                        className={`flex items-center justify-between py-2 text-xs ${
                          implied
                            ? 'cursor-not-allowed opacity-75'
                            : 'cursor-pointer'
                        }`}
                        title={
                          implied
                            ? 'Implied by enabled action permission'
                            : undefined
                        }
                      >
                        <span className='text-gray-700'>
                          {label}
                          {implied && (
                            <span className='ml-2 text-[10px] text-primary-600 font-medium'>
                              (implied)
                            </span>
                          )}
                        </span>
                        <input
                          type='checkbox'
                          checked={isChecked}
                          disabled={implied}
                          onChange={(e) =>
                            onEditPermsChange(
                              updatePermWithImplications(
                                editPerms,
                                key,
                                e.target.checked,
                              ),
                            )
                          }
                          className='rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 disabled:opacity-60'
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div className='flex items-center justify-end gap-2 pt-3 border-t border-gray-100'>
            <button
              type='button'
              onClick={onClose}
              className='px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer'
            >
              Cancel
            </button>
            <button
              type='button'
              onClick={onSave}
              disabled={isSubmitting}
              className='px-5 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-colors disabled:opacity-50 cursor-pointer'
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeamLeaveBusinessModal({
  businessName,
  onClose,
  onConfirmLeave,
}: {
  businessName?: string;
  onClose: () => void;
  onConfirmLeave: () => void;
}) {
  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-xs'>
      <div className='bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-100'>
        <div className='flex items-center gap-3 text-amber-600 mb-3'>
          <AlertTriangle className='h-6 w-6' />
          <h3 className='text-base font-bold text-gray-900'>
            Leave Business Team
          </h3>
        </div>
        <p className='text-xs text-gray-600 leading-relaxed'>
          Are you sure you want to leave <strong>{businessName}</strong>? You
          will immediately lose access to all transactions, reports, and
          invoices for this business.
        </p>
        <div className='flex items-center justify-end gap-2 mt-5'>
          <button
            type='button'
            onClick={onClose}
            className='px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl'
          >
            Cancel
          </button>
          <button
            type='button'
            onClick={onConfirmLeave}
            className='px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl'
          >
            Yes, Leave Business
          </button>
        </div>
      </div>
    </div>
  );
}
