import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useCacStore } from '@/stores/cac.store.ts';
import CacChat from './CacChat.tsx';

export default function CacShell() {
  const fetchConfig = useCacStore((s) => s.fetchConfig);

  useEffect(() => {
    void fetchConfig();
  }, [fetchConfig]);

  return (
    <div className="cac-workbench pb-tabbar-safe">
      <Outlet />
      <CacChat />
    </div>
  );
}
