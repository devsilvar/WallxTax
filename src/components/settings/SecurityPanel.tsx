import type { FormEvent } from 'react';
import { Mail, Shield } from 'lucide-react';

import TransactionPinCard from '@/components/settings/TransactionPinCard.tsx';
import ActiveDeviceSessionsCard from '@/components/settings/ActiveDeviceSessionsCard.tsx';
import ChangePasswordCard from '@/components/settings/ChangePasswordCard.tsx';
import { Card, DetailRow } from '@/components/settings/SettingsWidgets.tsx';

export interface SecurityPanelProps {
  user: any;
  isOwner: boolean;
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

export default function SecurityPanel({
  user,
  isOwner,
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
}: SecurityPanelProps) {
  return (
    <div className='space-y-6'>
      <TransactionPinCard isOwner={isOwner} />

      <ActiveDeviceSessionsCard />

      <ChangePasswordCard
        currentPassword={currentPassword}
        setCurrentPassword={setCurrentPassword}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        confirmPassword={confirmPassword}
        setConfirmPassword={setConfirmPassword}
        showCurrent={showCurrent}
        setShowCurrent={setShowCurrent}
        showNew={showNew}
        setShowNew={setShowNew}
        savingPw={savingPw}
        onSubmit={onSubmit}
      />

      <Card
        title='Account Overview'
        subtitle='User registration & status metadata.'
      >
        <dl className='grid grid-cols-1 divide-y divide-gray-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0'>
          <DetailRow
            icon={Mail}
            label='Signed in as'
            value={user?.email || '—'}
          />
          <DetailRow
            icon={Shield}
            label='Account status'
            value={user?.isActive ? 'Active' : 'Inactive'}
          />
        </dl>
      </Card>
    </div>
  );
}
