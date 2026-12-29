import { useEffect, useState } from 'react';

import { hasPerm } from '@/components/auth/PermissionGate.tsx';
import { getErrorMessage } from '@/lib/axios.ts';
import {
  fetchSalesTarget,
  saveSalesTarget,
} from '@/services/salesTargetService.ts';
import { useDashboardEvents } from '@/stores/dashboard.store.ts';
import type { Business, SalesTargetData } from '@/types/index.ts';

type FetchState = {
  businessId: string | null;
  data: SalesTargetData | null;
  failed: boolean;
  resolved: boolean;
};

type ScopedSaveError = {
  businessId: string;
  message: string;
};

export type UseSalesTargetResult = {
  data: SalesTargetData | null;
  isLoading: boolean;
  hasFailed: boolean;
  canReadSales: boolean;
  canUpdateSales: boolean;
  isSaving: boolean;
  saveError: string | null;
  clearSaveError: () => void;
  saveTarget: (amount: number) => Promise<boolean>;
};

/**
 * Loads and updates the active business's monthly sales target, reacting to
 * business switches and dashboard invalidation events.
 */
export function useSalesTarget(
  business: Business | null
): UseSalesTargetResult {
  const businessId = business?.id ?? null;
  const canReadSales = hasPerm('sales.read', business);
  const canUpdateSales = hasPerm('sales.update', business);
  const invalidationCounter = useDashboardEvents((s) => s.invalidationCounter);

  const [state, setState] = useState<FetchState>({
    businessId,
    data: null,
    failed: false,
    resolved: false,
  });
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [scopedSaveError, setScopedSaveError] =
    useState<ScopedSaveError | null>(null);

  useEffect(() => {
    if (!businessId || !canReadSales) return;
    let cancelled = false;

    fetchSalesTarget(businessId)
      .then((result) => {
        if (cancelled) return;
        setState({
          businessId,
          data: result,
          failed: false,
          resolved: true,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          businessId,
          data: null,
          failed: true,
          resolved: true,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [businessId, canReadSales, invalidationCounter]);

  const isCurrentBusiness = state.businessId === businessId;
  const isLoading = Boolean(
    businessId && canReadSales && (!isCurrentBusiness || !state.resolved)
  );
  const data = isCurrentBusiness ? state.data : null;
  const hasFailed = isCurrentBusiness ? state.failed : false;
  const saveError =
    scopedSaveError && scopedSaveError.businessId === businessId
      ? scopedSaveError.message
      : null;

  function clearSaveError(): void {
    setScopedSaveError(null);
  }

  async function saveTarget(amount: number): Promise<boolean> {
    if (!businessId || !canUpdateSales) return false;
    setIsSaving(true);
    setScopedSaveError(null);

    try {
      await saveSalesTarget(businessId, amount);
      const refreshed = await fetchSalesTarget(businessId);
      setState({
        businessId,
        data: refreshed,
        failed: false,
        resolved: true,
      });
      return true;
    } catch (err: unknown) {
      setScopedSaveError({
        businessId,
        message: getErrorMessage(
          err,
          'Could not save sales target. Please try again.'
        ),
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  return {
    data,
    isLoading,
    hasFailed,
    canReadSales,
    canUpdateSales,
    isSaving,
    saveError,
    clearSaveError,
    saveTarget,
  };
}
