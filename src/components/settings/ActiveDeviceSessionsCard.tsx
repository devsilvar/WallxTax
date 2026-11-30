import { useEffect } from 'react';
import { Laptop, Smartphone, LogOut, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { usePinStore } from '@/stores/pin.store.ts';
import { Card } from '@/components/settings/SettingsWidgets.tsx';

export default function ActiveDeviceSessionsCard() {
  const sessions = usePinStore((s) => s.sessions);
  const loadingSessions = usePinStore((s) => s.loadingSessions);
  const fetchSessions = usePinStore((s) => s.fetchSessions);
  const revokeSession = usePinStore((s) => s.revokeSession);
  const revokeOtherSessions = usePinStore((s) => s.revokeOtherSessions);

  useEffect(() => {
    fetchSessions();
  }, []);

  return (
    <Card
      title='Active Device Sessions'
      subtitle='Manage active devices and remote logins for this account.'
      action={
        sessions.filter((s) => !s.isCurrent).length > 0 ? (
          <Button
            variant='secondary'
            size='sm'
            onClick={() => revokeOtherSessions()}
            className='text-xs text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50'
          >
            <LogOut className='h-3.5 w-3.5' /> Log Out All Other Devices
          </Button>
        ) : undefined
      }
    >
      <div className='divide-y divide-gray-100'>
        {loadingSessions ? (
          <div className='p-6 text-center text-xs text-gray-500'>
            Loading active sessions...
          </div>
        ) : sessions.length === 0 ? (
          <div className='p-6 text-center text-xs text-gray-500'>
            No other active sessions detected.
          </div>
        ) : (
          sessions.map((s) => {
            const isMobile =
              s.deviceInfo?.includes('iOS') ||
              s.deviceInfo?.includes('Android');
            return (
              <div
                key={s.id}
                className='p-4 flex items-center justify-between gap-3'
              >
                <div className='flex items-center gap-3'>
                  <div className='p-2 rounded-lg bg-gray-100 text-gray-600'>
                    {isMobile ? (
                      <Smartphone className='h-4 w-4' />
                    ) : (
                      <Laptop className='h-4 w-4' />
                    )}
                  </div>
                  <div>
                    <div className='flex items-center gap-2'>
                      <h4 className='text-xs font-bold text-gray-900'>
                        {s.deviceInfo || 'Browser Session'}
                      </h4>
                      {s.isCurrent && (
                        <span className='px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700'>
                          Current Device
                        </span>
                      )}
                    </div>
                    <p className='text-[11px] text-gray-500 mt-0.5'>
                      {s.ipAddress ? `IP: ${s.ipAddress} • ` : ''}
                      Last active:{' '}
                      {new Date(s.lastActiveAt).toLocaleString('en-GB')}
                    </p>
                  </div>
                </div>

                {!s.isCurrent && (
                  <Button
                    variant='ghost'
                    size='sm'
                    onClick={() => revokeSession(s.id)}
                    className='text-xs text-gray-500 hover:text-red-600'
                  >
                    <Trash2 className='h-3.5 w-3.5' /> Revoke
                  </Button>
                )}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
