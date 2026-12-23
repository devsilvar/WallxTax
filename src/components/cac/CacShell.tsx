import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useCacStore } from '@/stores/cac.store.ts';
import CacChat from './CacChat.tsx';

export default function CacShell() {
  const fetchConfig = useCacStore((s) => s.fetchConfig);
  const simulationActive = useCacStore((s) => s.simulationActive);

  useEffect(() => {
    void fetchConfig();
  }, [fetchConfig]);

  return (
    <div className="cac-workbench space-y-6 pb-8">
      {simulationActive && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-xs text-warning-900 print:hidden"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning-700" aria-hidden="true" />
          <p>
            <span className="font-semibold">Local preview mode active:</span> changes in this browser session stay on this device until connected to the live server.
          </p>
        </div>
      )}

      <Outlet />

      <CacChat />
    </div>
  );
}
