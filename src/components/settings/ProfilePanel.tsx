import { useEffect, useState } from 'react';
import {
  User,
  Building2,
  Save,
  Mail,
  Shield,
  CheckCircle2,
  MapPin,
  FileText,
  ChevronRight,
  Briefcase,
  ShieldCheck,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import { useAuthStore } from '@/stores/auth.store.ts';
import api from '@/lib/axios.ts';
import toast from 'react-hot-toast';
import {
  businessTypeLabel,
  Card,
  DetailRow,
  Badge,
  CopyRow,
} from '@/components/settings/SettingsWidgets.tsx';

export default function ProfilePanel({
  user,
  biz,
  businesses = [],
  isOwner,
  onEditBusiness,
  onUpdateBvn,
}: {
  user: any;
  biz: any;
  businesses?: any[];
  isOwner: boolean;
  onEditBusiness: () => void;
  onUpdateBvn: () => void;
}) {
  const initial = (user?.fullName?.trim()?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase();
  const displayName = user?.fullName?.trim() || user?.email?.split('@')[0] || 'Account';
  const [editingName, setEditingName] = useState<string>(user?.fullName || '');
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    setEditingName(user?.fullName || '');
  }, [user?.fullName]);

  const [selectedPrimaryId, setSelectedPrimaryId] = useState<string>(
    user?.primaryBusinessId || '',
  );
  const [savingPrimary, setSavingPrimary] = useState(false);

  useEffect(() => {
    setSelectedPrimaryId(user?.primaryBusinessId || '');
  }, [user?.primaryBusinessId]);

  const handleSaveFullName = async () => {
    const trimmed = editingName.trim();
    if (trimmed.length < 2) {
      toast.error('Name must be at least 2 characters');
      return;
    }
    if (trimmed.length > 100) {
      toast.error('Name cannot exceed 100 characters');
      return;
    }
    setSavingName(true);
    try {
      await api.patch('/auth/me', { fullName: trimmed });
      toast.success('Full name updated successfully');
      await useAuthStore.getState().fetchMe();
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to update name');
    } finally {
      setSavingName(false);
    }
  };

  const isNameDirty = (user?.fullName || '').trim() !== editingName.trim();

  const handleSavePrimaryBusiness = async () => {
    setSavingPrimary(true);
    try {
      await api.patch('/auth/me/primary-business', {
        primaryBusinessId: selectedPrimaryId || null,
      });
      toast.success('Default receiving business updated');
      useAuthStore.getState().fetchMe();
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message ||
          'Failed to update default business',
      );
    } finally {
      setSavingPrimary(false);
    }
  };

  const isPrimaryDirty = (user?.primaryBusinessId || '') !== selectedPrimaryId;

  return (
    <div className='space-y-7'>
      {/* Identity — minimalist with offset layout */}
      <Card>
        <div className='flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-start'>
          <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gray-900 text-xl font-medium text-white ring-4 ring-gray-100'>
            {initial}
          </div>
          <div className='min-w-0 flex-1 pt-1'>
            <h2 className='text-[15px] font-semibold text-gray-900 leading-none'>
              {displayName}
            </h2>
            <p className='mt-1.5 text-[13px] text-gray-600'>{user?.email}</p>
            <div className='mt-3 flex flex-wrap items-center gap-1.5'>
              <Badge tone={user?.isActive ? 'emerald' : 'red'}>
                {user?.isActive ? 'Active' : 'Inactive'}
              </Badge>
              <Badge tone='slate' capitalize>
                {user?.role ?? 'user'}
              </Badge>
              {user?.isVerified && (
                <Badge tone='emerald'>
                  <CheckCircle2 className='h-2.5 w-2.5' /> Verified
                </Badge>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Profile editor — Full Name */}
      <Card
        title='Profile details'
        subtitle='Your name as the account owner'
      >
        <div className='p-5 space-y-4'>
          <div className='flex flex-col sm:flex-row items-stretch sm:items-end gap-3'>
            <div className='flex-1'>
              <Input
                label='Full name'
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                placeholder='e.g. Amaka Obi'
                maxLength={100}
              />
            </div>
            <Button
              onClick={handleSaveFullName}
              isLoading={savingName}
              disabled={!isNameDirty || editingName.trim().length < 2}
              className='shrink-0'
            >
              <Save className='h-4 w-4 mr-1.5' /> Save
            </Button>
          </div>
          <p className='text-xs text-gray-500'>
            Updating your full name automatically synchronizes your owner name across the businesses you own.
          </p>
        </div>
      </Card>

      {/* Account info — no nested borders */}
      <Card
        title='Account information'
        subtitle='Core identity and contact details'
      >
        <div className='grid grid-cols-1 gap-px bg-gray-100 sm:grid-cols-2'>
          <DetailRow icon={Mail} label='Email' value={user?.email || '—'} />
          <DetailRow
            icon={Shield}
            label='Role'
            value={user?.role || 'user'}
            capitalize
          />
        </div>
      </Card>

      {/* BVN — owners only */}
      {isOwner && (
        <Card
          title='Identity verification'
          subtitle='Bank Verification Number for NRS compliance'
          action={
            <button
              onClick={onUpdateBvn}
              className='text-[13px] font-medium text-gray-900 hover:text-gray-700 underline decoration-gray-300 underline-offset-2 hover:decoration-gray-500 transition-colors'
            >
              {user?.bvnLast4 ? 'Update' : 'Link BVN'}
            </button>
          }
        >
          <div className='grid grid-cols-1 gap-px bg-gray-100 sm:grid-cols-2'>
            <DetailRow
              icon={ShieldCheck}
              label='Status'
              value={user?.bvnVerifiedAt ? 'Tier 2 Verified' : 'Pending'}
            />
            <DetailRow
              icon={Shield}
              label='Linked BVN'
              value={user?.bvnLast4 ? `•••••${user.bvnLast4}` : 'Not linked'}
            />
          </div>
        </Card>
      )}

      {/* Business summary — editorial feel */}
      {biz && (
        <Card
          title='Current workspace'
          subtitle="The business context you're operating in"
          action={
            <button
              onClick={onEditBusiness}
              className='text-[13px] font-medium text-gray-900 hover:text-gray-700 transition-colors flex items-center gap-1'
            >
              Edit <ChevronRight className='h-3.5 w-3.5' />
            </button>
          }
        >
          <div className='px-5 pt-2 pb-4 flex items-start gap-4 border-b border-gray-100'>
            <div className='h-11 w-11 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center shrink-0'>
              {biz.logoUrl ? (
                <img
                  src={biz.logoUrl}
                  alt={biz.businessName}
                  className='h-full w-full object-cover'
                />
              ) : (
                <Building2 className='h-5 w-5 text-gray-400' />
              )}
            </div>
            <div className='min-w-0 flex-1 pt-0.5'>
              <h3 className='text-[15px] font-semibold text-gray-900 truncate leading-tight'>
                {biz.businessName}
              </h3>
              <p className='text-xs text-gray-500 mt-1'>
                {businessTypeLabel(biz.businessType)}
              </p>
            </div>
          </div>

          <div className='grid grid-cols-1 gap-px bg-gray-100 sm:grid-cols-2 mt-5'>
            <DetailRow icon={User} label='Owner' value={biz.ownerName} />
            <DetailRow
              icon={Briefcase}
              label='Type'
              value={businessTypeLabel(biz.businessType)}
            />
            {biz.taxId && (
              <DetailRow icon={FileText} label='Tax ID' value={biz.taxId} />
            )}
            {biz.city && (
              <DetailRow
                icon={MapPin}
                label='Location'
                value={`${biz.city}${biz.state ? ', ' + biz.state : ''}`}
              />
            )}
          </div>

          {biz.virtualAccountNumber && (
            <div className='mx-5 mb-5 mt-4 flex items-start gap-3 rounded-lg bg-blue-50 border border-blue-200 px-4 py-3'>
              <CheckCircle2 className='h-4 w-4 text-blue-600 mt-0.5 shrink-0' />
              <div className='min-w-0 flex-1'>
                <p className='text-[11px] font-semibold text-blue-900 tracking-wide leading-none'>
                  VIRTUAL ACCOUNT
                </p>
                <CopyRow text={biz.virtualAccountNumber} />
                {biz.virtualAccountBank && (
                  <p className='mt-1 text-[11px] text-blue-700'>
                    {biz.virtualAccountBank}
                  </p>
                )}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Primary Receiving Business — multiple businesses only */}
      {businesses.length > 1 && (
        <Card
          title='Default Inflow Business'
          subtitle='Choose which business automatically receives incoming DVA bank transfers when not specified'
        >
          <div className='p-5 space-y-4'>
            <div className='max-w-md'>
              <label
                htmlFor='primary-business-select'
                className='block text-xs font-medium text-gray-700 mb-1.5'
              >
                Primary Business
              </label>
              <select
                id='primary-business-select'
                value={selectedPrimaryId}
                onChange={(e) => setSelectedPrimaryId(e.target.value)}
                className='w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 shadow-xs focus:border-gray-900 focus:outline-hidden focus:ring-1 focus:ring-gray-900'
              >
                <option value=''>
                  No preference (auto-assign to first business)
                </option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.businessName} {b.merchantId ? `(${b.merchantId})` : ''}
                  </option>
                ))}
              </select>
              <p className='mt-1.5 text-[11px] text-gray-500'>
                Incoming bank transfers to your dedicated virtual account will
                be routed to this business by default.
              </p>
            </div>
            {isPrimaryDirty && (
              <div className='flex items-center gap-2 pt-2'>
                <Button
                  size='sm'
                  onClick={handleSavePrimaryBusiness}
                  isLoading={savingPrimary}
                >
                  Save Preference
                </Button>
                <Button
                  size='sm'
                  variant='secondary'
                  disabled={savingPrimary}
                  onClick={() =>
                    setSelectedPrimaryId(user?.primaryBusinessId || '')
                  }
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
